'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const deck = $('#deck'), slides = $$('.slide'), LAST = slides.length;
let cur = 0; // 1부터. 0은 아직 열기 전

function fit() {
  const k = Math.min(innerWidth / 1280, innerHeight / 720);
  deck.style.transform = `translate(${(innerWidth - 1280 * k) / 2}px,${(innerHeight - 720 * k) / 2}px) scale(${k})`;
}
addEventListener('resize', fit); fit();

// ── 넘기기: 한 번 누르면 한 장. 장 안의 .s 요소는 저절로 차례차례 나온다
slides.forEach(s => s.querySelectorAll('.s').forEach((p, i) => p.style.setProperty('--i', i)));
const JOIN = slides.findIndex(s => s.querySelector('.join9')) + 1; // 이 장 다음부터 짧은 주소를 왼쪽 아래에 계속 띄운다
function go(n) {
  n = Math.max(1, Math.min(LAST, n)); typeReset(n, n < cur);
  deck.style.setProperty('--from', n < cur ? '-46px' : '46px');
  cur = n;
  slides.forEach((s, i) => { const on = i === n - 1; s.classList.toggle('cur', on); s.inert = !on; });
  $('#bar i').style.width = n / LAST * 100 + '%';
  $('#no').textContent = `${n} / ${LAST}`; $('#prev').disabled = n === 1; $('#next').disabled = n === LAST;
  $('#join').hidden = n <= JOIN;
  const d = slides[n - 1].dataset;
  $('#nt').textContent = `${+d.min ? d.min + '분' : '앞 미션 시간에 포함'} · 여기까지 ${d.sum}분`;
  $('#nm').textContent = slides[n - 1].querySelector('template').content.textContent;
  try { history.replaceState(null, '', '#p' + n); } catch {}
  paint();
}
// 한 줄씩 타자 치듯 나오는 장: 누를 때마다 다음 줄, 치는 중에 누르면 그 줄을 바로 다 보여 준다
let typing = null;
const typeLines = n => [...(slides[n - 1]?.querySelectorAll('[data-type] p') || [])];
slides.forEach((s, i) => typeLines(i + 1).forEach(p => {
  const walk = [...p.childNodes].flatMap(c => c.nodeType === 3 ? [...c.data].map(ch => { const e = document.createElement('i'); e.textContent = ch; return e; }) : [c]);
  p.setAttribute('aria-label', p.textContent); p.replaceChildren(...walk);
}));
function typeEnd() { if (!typing) return; clearInterval(typing.t); typing.p.classList.remove('now'); typing.p.classList.add('all'); typing = null; }
function typeReset(n, back) { typeEnd(); typeLines(n).forEach(p => { p.classList.toggle('all', back); p.querySelectorAll('.k').forEach(e => e.classList.remove('k')); }); }
function typeNext() {
  if (typing) return typeEnd(), true;
  const p = typeLines(cur).find(v => !v.classList.contains('all')); if (!p) return false;
  const l = [...p.querySelectorAll('i')]; let i = 0;
  typing = {p, t: 0};
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return typeEnd(), true;
  p.classList.add('now');
  typing.t = setInterval(() => { l[i - 1]?.classList.remove('at'); if (i >= l.length) return typeEnd(); l[i++].classList.add('k', 'at'); }, 55);
  return true;
}
function next() { if (typeNext()) return; if (cur < LAST) go(cur + 1); }
function prev() { if (cur > 1) go(cur - 1); }

// ── 인트로 영상
const intro = $('#intro'), vid = $('video');
// 영상 위에 잠깐 나왔다 사라지는 글자: [나올 때, 사라질 때, 가운데 x, y, 크기, 색, 글]
const WORDS = [
  [.1, 1.88, 640, 488, 84, 'teal', '바이브 코딩 기반'], [.32, 1.9, 640, 604, 104, 'navy', 'AI 업무혁신 연수'],
  [2, 3.4, 640, 488, 100, 'navy', '매년 하는 일,'], [2.22, 3.4, 640, 604, 100, 'red', '또 찾고 있나요?'],
  [3.5, 4.9, 226, 150, 104, 'red', '말로 툭,'], [3.72, 4.9, 320, 282, 56, 'navy', '클로드에게 부탁하면'],
  [5, 6.4, 226, 150, 104, 'teal', '뚝딱!'], [5.22, 6.4, 320, 282, 56, 'navy', 'AI가 만들어 줘요'],
  [6.5, 7.9, 226, 150, 104, 'teal', '완성!'], [6.72, 7.9, 320, 282, 56, 'navy', '세상에 하나뿐인 도구'],
  [8, 9.85, 226, 150, 104, 'red', '오늘,'], [8.22, 9.85, 320, 282, 56, 'navy', '우리 같이 만들어요!']
].map(([a, b, x, y, size, c, t]) => {
  const el = document.createElement('p'); el.className = c + (a > 3 ? ' on' : ''); el.style.cssText = `left:${x}px;top:${y}px;font-size:${Math.round(size * 1.6)}px`;
  // 테두리 층을 뒤에, 글자 층을 앞에 둔다. 한 층이면 테두리가 옆 글자를 덮는다
  for (const layer of ['edge', 'ink']) {
    const row = document.createElement('b'); row.className = layer;
    [...t].forEach((ch, i) => { const s = document.createElement('span'); s.textContent = ch === ' ' ? '\u00a0' : ch; s.style.setProperty('--i', i); row.append(s); });
    el.append(row);
  }
  $('#words').append(el); return {a, b, el};
});
(function words() {
  if (!intro.hidden) { const t = vid.currentTime; $('#team').classList.toggle('in', t >= 2.05); WORDS.forEach(w => { w.el.classList.toggle('in', t >= w.a && t < w.b); w.el.classList.toggle('out', t >= w.b); }); }
  requestAnimationFrame(words);
})();
let closing;
async function playIntro() {
  clearTimeout(closing); intro.classList.remove('bye'); intro.hidden = false; vid.currentTime = 0; vid.muted = false;
  $('#iPlay').hidden = $('#iSound').hidden = true; $('#iPause').hidden = false; $('#iPause').textContent = '멈춤';
  try { await vid.play(); } catch (e) {
    if (intro.hidden || e.name === 'AbortError') return;
    vid.muted = true;
    try { await vid.play(); $('#iSound').hidden = false; } catch { if (!intro.hidden) { $('#iPlay').hidden = false; $('#iPause').hidden = true; } }
  }
}
function endIntro() { if (intro.classList.contains('bye')) return; vid.pause(); go(cur || 1); intro.classList.add('bye'); closing = setTimeout(() => intro.hidden = true, 350); }
function pauseIntro() { if (vid.paused) { vid.play().catch(() => {}); $('#iPause').textContent = '멈춤'; } else { vid.pause(); $('#iPause').textContent = '이어 보기'; } }
vid.addEventListener('ended', endIntro);
vid.addEventListener('error', () => { if (!intro.hidden) { endIntro(); toast('영상을 불러오지 못해 표지로 넘어왔어요'); } });
$('#iPlay').onclick = $('#again').onclick = playIntro;
$('#iSound').onclick = () => { vid.muted = false; vid.currentTime = 0; vid.play(); $('#iSound').hidden = true; };
$('#iPause').onclick = pauseIntro;
$('#iSkip').onclick = endIntro;

// ── 미션 타이머: 다른 장으로 넘어가도 계속 간다
const timers = $$('[data-timer]').map(el => ({el, page: slides.indexOf(el.closest('.slide')) + 1, full: el.dataset.timer * 60, left: el.dataset.timer * 60, end: 0}));
const leftOf = t => t.end ? Math.max(0, Math.ceil((t.end - Date.now()) / 1000)) : t.left;
const mmss = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
let sound = null, last = null; // last: 마지막으로 움직인 타이머
function toggle(t) {
  if (t.end) { t.left = leftOf(t); t.end = 0; }
  else {
    timers.forEach(o => { if (o !== t && o.end) { o.left = leftOf(o); o.end = 0; } });
    if (!t.left) t.left = t.full;
    t.end = Date.now() + t.left * 1000;
    try { sound ||= new AudioContext(); sound.resume(); } catch {}
  }
  last = t; paint();
}
function ring() {
  if (!sound) return;
  [523, 659, 784].forEach((f, i) => { const o = sound.createOscillator(), g = sound.createGain(), at = sound.currentTime + i * .22; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.06, at); g.gain.linearRampToValueAtTime(0, at + .2); o.connect(g).connect(sound.destination); o.start(at); o.stop(at + .2); });
}
function paint() {
  timers.forEach(t => {
    const s = leftOf(t);
    if (t.end && !s) { t.end = 0; t.left = 0; ring(); toast('시간이 다 됐어요. 손을 멈추고 화면을 봐 주세요', 6000); }
    t.el.querySelector('output').textContent = mmss(s);
    t.el.querySelector('.band i').style.width = Math.min(100, s / t.full * 100) + '%';
    t.el.classList.toggle('low', s <= 60);
    t.el.querySelector('[data-t=go]').textContent = t.end ? '멈춤' : s && s < t.full ? '이어서' : '시작';
    const img = s ? 'img/work.webp' : 'img/done.webp', i = t.el.querySelector('img');
    if (i.getAttribute('src') !== img) i.src = img;
  });
  const run = timers.find(t => t.end), chip = $('#chip');
  chip.hidden = !run || run.page === cur;
  if (run) { const s = leftOf(run); chip.textContent = mmss(s); chip.classList.toggle('low', s <= 60); }
}
setInterval(paint, 250);
$('#chip').onclick = () => go(timers.find(t => t.end).page);

// ── 제출 받기 사례: 단톡방 글 → 선생님 화면 → 내 구글 시트
const formOf = (cols, v = []) => ['소속교', '이름', ...cols].map((c, i) => {
  const m = c.match(/^(.*?)\((.*)\)$/), t = v[i] || '';
  return `<div class="ff"><b>${m ? m[1] : c}</b>${!m ? `<i>${t}</i>` : m[2] === '파일' ? `<i class="up">${t || '파일 고르기'}</i>` : '<span>' + m[2].split('/').map(o => `<em class="${o === t ? 'on' : ''}">${o}</em>`).join('') + '</span>'}</div>`;
}).join('');
const cell = v => `<td>${/\.\w+$/.test(v) ? `<u>${v}</u>` : v}</td>`, nameOf = c => c.replace(/\(.*/, '');
function drawCase(k) {
  const [title, msg, cols, rows, mine] = CASES[k];
  $$('[data-case]').forEach(b => b.setAttribute('aria-pressed', b.dataset.case === k));
  $('#case').innerHTML = `<div><h3>단톡방</h3><div class="talk"><small>장학사</small><p>안녕하세요, 선생님.<br>${msg}</p><p class="lk"><b>${title}</b>script.google.com</p></div></div><span class="arr">→</span><div><h3>선생님 화면</h3><div class="px form"><h4>${title}</h4>${formOf(cols, mine)}<button type="button" data-send="${k}">제출하기</button></div></div><span class="arr">→</span><div><h3>내 구글 시트</h3><table class="px gs"><tr>${['소속교', '이름', ...cols.map(nameOf)].map(c => `<th>${c}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(cell).join('')}</tr>`).join('')}<tr class="wait">${mine.map(() => '<td>&nbsp;</td>').join('')}</tr></table></div>`;
}
function sendCase(b) { const r = $('#case .wait'); if (!r) return; r.className = 'new'; r.innerHTML = CASES[b.dataset.send][4].map(cell).join(''); b.textContent = '제출했어요'; b.disabled = true; }
function drawCols() {
  const on = COLS.filter((c, i) => $(`[data-col="${i}"]`).getAttribute('aria-pressed') === 'true');
  $('#colHead').innerHTML = ['소속교', '이름', ...on].map(c => `<th>${c.replace('(', '<br>(')}</th>`).join('');
  $('#colRow').innerHTML = ['소속교', '이름', ...on].map(() => '<td>&nbsp;</td>').join('');
  $('#colForm').innerHTML = `<div class="px form">${formOf(on)}<button type="button" tabindex="-1" aria-hidden="true">제출하기</button></div>`;
}
drawCase('work'); drawCols();

// ── 복사, 알림
let toastT;
function toast(t, ms = 2600) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, ms); }
async function copy(k) {
  const text = TEXTS[k];
  let ok = true;
  try { await navigator.clipboard.writeText(text); } catch {
    const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove();
  }
  toast(ok ? '복사했어요. 클로드에 붙여넣으세요' : '복사가 막혔어요. 글을 직접 선택해 복사해 주세요');
}

// ── 조작: 이전 연수 슬라이드와 같다
const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else (document.documentElement.requestFullscreen?.() || Promise.reject()).catch(() => toast('이 화면에서는 전체 화면을 열 수 없어요. 새 탭에서 열어 주세요')); };
let num = '', numT;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (e.target.matches('input')) { if (k === 'Escape') e.target.blur(); return; }
  if (!intro.hidden && !intro.classList.contains('bye')) {
    if (e.target.matches('button') && (k === ' ' || k === 'Enter')) return;
    if (k === ' ') { e.preventDefault(); $('#iPlay').hidden ? pauseIntro() : playIntro(); }
    else if (['ArrowRight', 'PageDown', 'Enter', 'Escape'].includes(k)) { e.preventDefault(); endIntro(); }
    else if (k.toLowerCase() === 'f' || k === 'ㄹ') full();
    return;
  }
  if (/^\d$/.test(k)) { num += k; clearTimeout(numT); numT = setTimeout(() => num = '', 2500); toast(num + '번으로 가려면 Enter'); return; }
  if (k === 'Enter' && num) { e.preventDefault(); const n = +num; num = ''; $('#toast').hidden = true; if (n >= 1 && n <= LAST) go(n); else toast(`1부터 ${LAST}까지 있어요`); return; }
  if ((k === ' ' || k === 'Enter') && e.target.matches('button,a')) return;
  const f = {ArrowRight: next, ArrowDown: next, PageDown: next, ' ': next, Enter: next, ArrowLeft: prev, ArrowUp: prev, PageUp: prev, Backspace: prev, Home: () => go(1), End: () => go(LAST),
    f: full, 'ㄹ': full, n: notes, 'ㅜ': notes, v: playIntro, 'ㅍ': playIntro, t: missionKey, 'ㅅ': missionKey}[k.length === 1 ? k.toLowerCase() : k];
  if (f) { e.preventDefault(); f(); }
});
$('#prev').onclick = prev; $('#next').onclick = next;
function notes() { $('#notes').hidden = !$('#notes').hidden; }
function missionKey() { const t = timers.find(t => t.page === cur) || timers.find(t => t.end) || last; if (t) toggle(t); }
deck.addEventListener('click', e => {
  const b = e.target.closest('button'), t = e.target.closest('[data-timer]');
  if (b?.dataset.copy) copy(b.dataset.copy);
  else if (b?.dataset.site) { $$('[data-site]').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('[data-adds]').forEach(x => x.hidden = x.dataset.adds !== b.dataset.site); }
  else if (b?.dataset.case) drawCase(b.dataset.case);
  else if (b?.dataset.send) sendCase(b);
  else if (b?.dataset.col) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); drawCols(); }
  else if (b?.dataset.t) {
    const x = timers.find(o => o.el === t);
    if (b.dataset.t === 'go') toggle(x);
    else if (b.dataset.t === 'plus') { if (x.end) x.end += 60000; else x.left += 60; paint(); }
    else { x.end = 0; x.left = x.full; paint(); }
  }
  if (b) { if (e.detail) b.blur(); return; } // 마우스로 누른 뒤에도 스페이스로 넘길 수 있게
  if (!intro.hidden || t || e.target.closest('a,input,label,pre,#notes,.ring-stage') || String(getSelection())) return;
  if (document.activeElement.matches('input')) return document.activeElement.blur();
  next();
});
addEventListener('contextmenu', e => { if (e.target.closest('a,input,pre')) return; e.preventDefault(); if (intro.hidden) prev(); });
// 터치로 밀기
let tx = null;
addEventListener('touchstart', e => tx = e.touches.length === 1 && !e.target.closest('.ring-stage') ? e.touches[0].clientX : null, {passive: true});
addEventListener('touchend', e => { if (tx === null || !intro.hidden) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 60) d < 0 ? next() : prev(); });
addEventListener('hashchange', () => { const n = +location.hash.replace(/^#p?/, ''); if (n >= 1 && n <= LAST && n !== cur) { if (!intro.hidden) endIntro(); go(n); } });

const start = +location.hash.replace(/^#p?/, '');
if (start > 1 && start <= LAST) go(start); else playIntro(); // 표지에서 새로고침하면 영상부터
