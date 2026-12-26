/* 업무 Q&A 모음: 검색하면 답과 책자의 그 쪽이 함께 나온다.
   책장 움직임 참고: 3D Book Carousel, Cue Foundations (21st.dev). 코드는 새로 썼다. */
const QKIND = ['qnas', 'books'], COVER = 256, GAP7 = 74, ease7 = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const mix = (a, b, k) => a + (b - a) * k, books = () => items('books'), bookOf = id => books().find(b => b.id === id);
const coverOf = b => b.cover ? `<img src="${esc(b.cover)}" alt="" draggable="false">` : `<div class="cv" style="background:${esc(b.color)};color:${esc(b.ink || '#fff')}"><b>${esc(b.title)}</b>${b.sub ? `<small>${esc(b.sub)}</small>` : ''}<em>외국어교육팀</em></div>`;

// ── 책장. 가운데 가까운 책일수록 표지로 돌아서고, 열면 떠오른 뒤 표지가 젖혀진다
const shelf = {to: 0, at: 0, open: -1, last: -1, lift: 0, hover: -1, raf: 0, key: ''};
function buildShelf() {
  const l = books(), key = l.map(b => b.id + b.title).join('|'); if (shelf.key === key) return;
  const first = !shelf.key; shelf.key = key;
  $('#track').innerHTML = l.map((b, i) => { const w = +b.w || 40, h = +b.h || 330; return `<button class="bw" data-book="${i}" tabindex="-1" aria-label="${esc(b.title)}${b.soon ? ', 업로드 예정' : ''}"><span class="bk" style="height:${h}px;--c:${esc(b.color)};--w:${w}px"><span class="f bc"></span><span class="f pp">${b.img ? `<img src="${esc(b.img.replace('{n}', 1))}" alt="" draggable="false">` : `<span>${esc(b.title)}</span>`}</span><span class="f sp" style="color:${esc(b.ink || '#fff')}"><b>${esc(b.title)}</b></span><span class="f pr"></span><span class="f pt"></span><span class="f pb"></span><span class="hinge fly"><span class="f in"></span><span class="f bl"></span></span><span class="hinge"><span class="f fr">${coverOf(b)}</span><span class="f in"></span></span></span></button>`; }).join('');
  shelf.at = Math.min(shelf.at, l.length - 1); shelf.to = Math.min(shelf.to, l.length - 1);
  if (first) { shelf.to = Math.max(l.length > 2 && !l[1].soon ? 1 : 0, l.findIndex(b => !b.soon)); shelf.at = calm ? shelf.to : Math.max(0, shelf.to - 2.4); }
  fitShelf();
  spin();
}
// 책장은 화면 높이에 맞춰 커지고, 이름은 가운데 책 바로 위에 놓인다
function fitShelf() {
  const s = $('#stage7'), k = Math.max(.62, Math.min(.92, (s.clientHeight - 156) / 412 * .86, innerWidth * .52 / COVER));
  s.parentNode.style.setProperty('--k7', k.toFixed(3));
}
function spin() { if (!shelf.raf) shelf.raf = requestAnimationFrame(step7); }
function step7(t) {
  shelf.raf = 0; const dt = Math.min(60, t - (shelf.time || t - 16)); shelf.time = t; const l = books(), els = $('#track')?.children; if (!els?.length || !document.body.classList.contains('qon')) return;
  shelf.at = calm ? shelf.to : mix(shelf.at, shelf.to, 1 - Math.exp(-dt / 160)); if (Math.abs(shelf.at - shelf.to) < .001) shelf.at = shelf.to;
  // 가운데로 다 돌아선 다음에 떠오르기 시작한다. 여는 데 1.9초, 덮는 데 1.2초
  const goal = shelf.open >= 0 ? 1 : 0, sp = dt / (goal ? 1900 : 1200), wait = goal && Math.abs(shelf.at - shelf.to) > .04; shelf.lift = calm ? goal : wait ? shelf.lift : Math.abs(goal - shelf.lift) <= sp ? goal : shelf.lift + Math.sign(goal - shelf.lift) * sp;
  const part = (a, b) => { const k = Math.max(0, Math.min(1, (shelf.lift - a) / (b - a))); return k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; }, away = part(0, .4);
  const near = i => ease7(Math.max(0, 1 - Math.abs(i - shelf.at))), W = i => mix(+l[i].w || 40, COVER, near(i));
  let x = 0; const mid = l.map((_, i) => { const m = x + W(i) / 2; x += W(i) + GAP7; return m; }), a = Math.floor(shelf.at), cam = mix(mid[a], mid[Math.min(a + 1, l.length - 1)], shelf.at - a);
  let still = shelf.at === shelf.to && shelf.lift === goal;
  l.forEach((b, i) => {
    const e = near(i), w = +b.w || 40, el = els[i], mine = i === shelf.last, up = mine ? shelf.lift : 0, rise = mine ? away : 0, swing = mine ? part(.26, .9) : 0, fly = mine ? part(.4, 1) : 0;
    const h = el._h = mix(el._h || 0, i === shelf.hover && up === 0 ? 1 : 0, 1 - Math.exp(-dt / 90)); if (h > .01 && h < .99) still = false;
    const left = mid[i] - W(i) / 2 - cam + (1 - e) * w / 2 + swing * COVER / 2 + (mine ? 0 : Math.sign(i - shelf.last) * away * 70);
    el.style.zIndex = Math.round(100 - Math.abs(i - shelf.at) * 5);
    el.style.transform = `translate3d(${left}px,${-rise * 26 - h * 8}px,${e * 60 + rise * 210}px) scale(${1 + e * .05}) rotateZ(${(+b.tilt || 0) * (1 - e)}deg)`;
    el.style.opacity = mine ? 1 : 1 - away;
    el.firstChild.style.transform = `rotateY(${(1 - e) * 90}deg)`;
    el.querySelector('.hinge:not(.fly)').style.transform = `translateZ(${w / 2}px) rotateY(${-166 * swing}deg)`;
    const leaf = el.querySelector('.fly'); leaf.style.visibility = swing > .01 ? 'visible' : 'hidden'; leaf.style.transform = `translateZ(${w / 2 - .6}px) rotateY(${-162 * fly}deg)`;
    el.querySelector('.sp').style.filter = `brightness(${.86 + e * .14})`;
  });
  const now = Math.max(0, Math.min(l.length - 1, Math.round(shelf.at)));
  if (shelf.now !== l[now].id) { shelf.now = l[now].id; $('#bkName').textContent = l[now].title; $('#bkName').parentNode.classList.toggle('soon', !!l[now].soon); $('[data-openbook]').hidden = !!l[now].soon; $('#bkSoon').hidden = !l[now].soon; $('#bkName').parentNode.style.setProperty('--h', l[now].h || 340); }
  $('#bkBar').style.transform = `scaleX(${(shelf.at + 1) / l.length})`;
  $('#stage7').parentNode.style.setProperty('--up', away.toFixed(3));
  if (shelf.then && shelf.lift === 1) { const go = shelf.then; shelf.then = null; go(); }
  if (still) shelf.time = 0; else spin();
}
function turnShelf(i) { shelf.open = -1; shelf.then = null; shelf.to = Math.max(0, Math.min(books().length - 1, i)); spin(); }
const els7 = i => $('#track').children[i]?.querySelector('.pp');
function openBook(id, page = 1) {
  const i = books().findIndex(b => b.id === id); if (i < 0) return;
  turnShelf(i); clearTimeout(shelf.t); if (books()[i].soon) { shelf.open = -1; spin(); return; } // 업로드 예정인 책은 펴지지 않는다
  shelf.open = shelf.last = i; if (calm) shelf.lift = 1; spin();
  const inView = $('#stage7').getBoundingClientRect(), quick = calm || document.hidden || inView.bottom < 60 || inView.top > innerHeight - 200;
  if (quick) shelf.t = setTimeout(() => openReader(books()[i], page), 0); else { shelf.then = () => openReader(books()[i], page, els7(i)); shelf.t = setTimeout(() => { if (shelf.then) { shelf.then = null; openReader(books()[i], page); } }, 5000); } // 화면이 느려 움직임이 멈춰도 책은 열린다
}

// ── 읽기 창: 넓으면 양쪽 펼침, 좁으면 한 쪽
const reader = document.getElementById('reader'), rd = {b: null, at: 1, big: false, busy: false, el: new Map()};
const pagesOf = b => b.pages ? b.pages.length + 2 : +b.n || 1, two = () => !rd.big && innerWidth > 820;
const textOf = b => b.pages ? [`${b.title} ${b.sub}`, '차례 ' + b.pages.map(p => p[0]).join(' '), ...b.pages.map(([t, p, l, m]) => [t, ...p, ...l, m].join(' '))] : b.text || [];
function pageEl(n) {
  const b = rd.b, N = pagesOf(b); if (n < 1 || n > N) { const d = document.createElement('div'); d.className = 'pg off'; return d; }
  if (rd.el.has(n)) return rd.el.get(n);
  const d = document.createElement('div'); d.className = 'pg'; d.dataset.n = n; rd.el.set(n, d);
  if (b.pages) {
    if (n === 1) d.innerHTML = coverOf(b);
    else if (n === 2) d.innerHTML = `<div class="tx7"><h3>차례</h3><ol>${b.pages.map((p, i) => `<li><button data-page="${i + 3}">${esc(p[0])}<span>${i + 3}</span></button></li>`).join('')}</ol><small>연수용으로 지어낸 예시 책자예요</small></div>`;
    else { const [t, p, l, m] = b.pages[n - 3]; d.innerHTML = `<div class="tx7"><h3>${esc(t)}</h3>${p.map(x => `<p>${esc(x)}</p>`).join('')}<ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul><aside style="--c:${esc(b.color)}">${esc(m)}</aside><small>${esc(b.title)}<span>${n}</span></small></div>`; }
  } else if (b.img) d.innerHTML = `<img src="${esc(b.img.replace('{n}', n))}" alt="${esc((b.text?.[n - 1] || `${b.title} ${n}쪽`).slice(0, 600))}" draggable="false">`;
  else { d.innerHTML = '<span class="wait7">불러오는 중</span>'; drawPdf(b, n).then(c => d.replaceChildren(c), () => { d.innerHTML = '<span class="wait7">이 쪽을 열지 못했어요</span>'; rd.el.delete(n); }); }
  if (rd.el.size > 14) for (const k of rd.el.keys()) { if (rd.el.size <= 14) break; if (Math.abs(k - n) > 5) rd.el.delete(k); }
  return d;
}
const leftPage = n => two() ? n - n % 2 : n; // 펼침의 왼쪽은 늘 짝수 쪽
function sizeReader() {
  const r = +rd.b.ratio || 1 / 1.38, W = innerWidth - (innerWidth > 820 ? 150 : 24), H = innerHeight - 142; let w = rd.big ? Math.min(innerWidth - 24, 1060) : Math.min(W / (two() ? 2 : 1), H * r);
  reader.style.setProperty('--pw', Math.floor(w) + 'px'); reader.style.setProperty('--ph', Math.floor(w / r) + 'px'); reader.style.setProperty('--tint', rd.b.color); reader.classList.toggle('big', rd.big); reader.classList.toggle('one', !two());
}
function layReader() {
  sizeReader(); const n = leftPage(rd.at), sp = $('#spread'), N = pagesOf(rd.b);
  sp.replaceChildren(...(two() ? [pageEl(n), pageEl(n + 1)] : [pageEl(n)]));
  const shown = (two() ? [n, n + 1] : [n]).filter(x => x > 0 && x <= N); $('#rdNo').textContent = `${shown.join('-')} / ${N}쪽`;
  $('[data-turn="-1"]').disabled = shown[0] <= 1; $('[data-turn="1"]').disabled = shown.at(-1) >= N; $('#rdBig').textContent = rd.big ? '작게 보기' : '크게 보기';
  if (!rd.b.pages) [n + 2, n + 3].forEach(k => k <= N && pageEl(k));
}
function openReader(b, page, from) {
  if (!document.body.classList.contains('qon')) return;
  if (rd.b?.id !== b.id) rd.el.clear();
  rd.b = b; rd.at = Math.max(1, Math.min(pagesOf(b), page)); rd.big = false; rd.busy = false;
  $('#rdName').textContent = b.title; $('#rdDel').hidden = !b.pdf; setDown(); if (!reader.open) reader.showModal(); layReader();
  // 책장에 펴진 쪽이 그대로 다가와 읽기 창의 쪽이 된다
  const p = from && [...$('#spread').children].find(x => !x.classList.contains('off')); if (!p) return;
  const a = from.getBoundingClientRect(), z = p.getBoundingClientRect(), s = $('#spread'), o = s.getBoundingClientRect();
  s.style.transformOrigin = `${z.left - o.left}px ${z.top - o.top}px`; s.animate({transform: [`translate(${a.left - z.left}px,${a.top - z.top}px) scale(${a.width / z.width})`, 'none']}, {duration: 950, easing: 'cubic-bezier(.3,.05,.15,1)'});
}
function turnPage(d) {
  if (rd.busy) return; const N = pagesOf(rd.b), n = leftPage(rd.at), wide = two(), to = n + d * (wide ? 2 : 1); if (to > N || (wide ? to < 0 : to < 1)) return;
  const done = () => { rd.busy = false; rd.at = Math.max(1, to); layReader(); $('.big #spread') && (reader.querySelector('.desk7').scrollTop = 0); };
  if (calm || document.hidden) return done();
  const sp = $('#spread'); rd.busy = true;
  if (!wide) { const p = pageEl(to), old = sp.firstChild; sp.append(p); p.style.cssText = 'position:absolute;inset:0'; const o = {duration: 320, easing: 'cubic-bezier(.22,1,.36,1)'}; old.animate({transform: ['none', `translateX(${-d * 30}%)`], opacity: [1, 0]}, o); p.animate({transform: [`translateX(${d * 100}%)`, 'none']}, o); return void setTimeout(() => { p.style.cssText = ''; done(); }, 310); }
  // 앞면은 넘기는 쪽, 뒷면은 다음에 나올 쪽인 종이 한 장을 돌린다
  const leaf = document.createElement('div'); leaf.className = 'leaf7 ' + (d > 0 ? 'fwd' : 'rev7'); const [L, R] = sp.children;
  const f = document.createElement('div'), k = document.createElement('div'); f.className = 'ff'; k.className = 'kk';
  if (d > 0) { R.replaceWith(pageEl(to + 1)); f.append(R); k.append(pageEl(to)); } else { L.replaceWith(pageEl(to)); f.append(L); k.append(pageEl(to + 1)); }
  leaf.append(f, k); sp.append(leaf);
  leaf.animate({transform: ['rotateY(0deg)', `rotateY(${-180 * d}deg)`]}, {duration: 950, easing: 'cubic-bezier(.5,.05,.2,1)', fill: 'forwards'}); setTimeout(done, 960);
}
reader.addEventListener('close', () => { clearTimeout(shelf.t); shelf.open = -1; shelf.then = null; spin(); });
reader.addEventListener('click', e => { if (e.target === reader || e.target.classList.contains('desk7')) reader.close(); });

// ── 원본 PDF 내려받기. 저장 기능이 없는 화면에서는 BE-Hub로 보낸다
let downs = null; const BESPEAK = 'https://home.pen.go.kr/busanenglish/na/ntt/selectNttList.do?mi=18531&bbsId=6534';
if (window.claude?.use) claude.use('downloads').then(d => { downs = d; if (rd.b) setDown(); }, () => {});
function setDown() {
  const a = $('#rdDown'), b = rd.b, own = !window.claude?.use, can = own || downs; a.hidden = !b.file && !(b.pdf && downs);
  a.href = b.file ? own ? b.file : BESPEAK : '#'; a.target = b.file && !own ? '_blank' : ''; if (own && b.file) a.download = b.name; else a.removeAttribute('download');
  a.querySelector('span').textContent = can ? '내려받기' : 'BE-Hub에서 받기'; a.setAttribute('aria-label', a.querySelector('span').textContent);
}
document.getElementById('rdDown').addEventListener('click', async e => {
  if (!downs) return; e.preventDefault(); const a = $('#rdDown'), b = rd.b; if (a.classList.contains('busy')) return; a.classList.add('busy');
  try {
    const r = b.pdf === 'local' ? null : await fetch(b.file || '/_blob/' + encodeURIComponent(b.pdf)); if (r && !r.ok) throw {code: 'file'};
    await downs.save({filename: b.name || b.title + '.pdf', data: r ? await r.blob() : await box7('readonly', s => s.get(b.id))}); toast('PDF를 내려받았어요');
  } catch (x) { if (x?.code !== 'declined') toast(x?.code === 'rate_limited' ? '이미 저장 창이 열려 있어요' : '내려받지 못했어요. BE-Hub에서 받아 주세요'); }
  a.classList.remove('busy');
});

// ── PDF: 글자를 읽어 검색에 쓰고, 쪽마다 그림으로 그린다
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/', pdfs = new Map(); let assets = null;
if (window.claude?.use) claude.use('assets').then(a => { assets = a; }, () => {});
async function readPdf(data) { await loadJs(PDFJS + 'pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; return pdfjsLib.getDocument({data, isEvalSupported: false}).promise; }
async function toCanvas(doc, n, width) { const p = await doc.getPage(n), v = p.getViewport({scale: width / p.getViewport({scale: 1}).width}), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; await p.render({canvasContext: c.getContext('2d'), viewport: v}).promise; return c; }
const box7 = (mode, fn) => new Promise((ok, no) => { const r = indexedDB.open('archive-pdf', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction('f', mode), q = fn(t.objectStore('f')); t.oncomplete = () => { ok(q.result); r.result.close(); }; t.onerror = () => no(t.error); }; });
function pdfDoc(b) {
  if (!pdfs.has(b.id)) { const p = (async () => { const blob = b.pdf === 'local' ? await box7('readonly', s => s.get(b.id)) : await fetch('/_blob/' + encodeURIComponent(b.pdf)).then(r => { if (!r.ok) throw 0; return r.blob(); }); return readPdf(await blob.arrayBuffer()); })(); pdfs.set(b.id, p); p.catch(() => pdfs.delete(b.id)); }
  return pdfs.get(b.id);
}
const drawPdf = async (b, n) => toCanvas(await pdfDoc(b), n, 1500);
const SKIN = [['#2b5fb8', '#fff'], ['#dd4b3a', '#fff'], ['#2c8a4b', '#fff'], ['#f5b92e', '#1b1b1b'], ['#6a4bb0', '#fff'], ['#149a8c', '#fff']];
let took = null;
async function takePdf(file) {
  const say = $('#pdfSay'); took = null; if (!file) return; if (file.size > 32 * 2 ** 20) return say.textContent = '32MB보다 작은 파일만 넣을 수 있어요';
  say.textContent = '책을 읽고 있어요';
  try {
    const doc = await readPdf(await file.arrayBuffer()), c = await toCanvas(doc, 1, 464), text = []; let sum = 0;
    for (let n = 1; n <= doc.numPages && sum < 9e4; n++) { const t = (await (await doc.getPage(n)).getTextContent()).items.map(i => i.str + (i.hasEOL ? ' ' : '')).join('').replace(/\s+/g, ' ').trim(); text.push(t.slice(0, 3000)); sum += text.at(-1).length; if (n % 10 === 0) say.textContent = `책을 읽고 있어요 (${n}/${doc.numPages}쪽)`; }
    took = {file, n: doc.numPages, ratio: +(c.width / c.height).toFixed(4), cover: c.toDataURL('image/jpeg', .72), text};
    if (!$('#form')) return; const t = $('#form [name=title]'); if (!t.value) t.value = file.name.replace(/\.pdf$/i, '').replace(/_/g, ' ').slice(0, 60);
    say.textContent = `${took.n}쪽을 읽었어요${sum < 20 ? '. 그림으로 된 PDF라 본문 검색은 안 돼요' : ''}`; $('#pdfPic').innerHTML = `<img src="${took.cover}" alt="첫 쪽">`;
  } catch { say.textContent = 'PDF를 열지 못했어요. 비밀번호가 걸려 있는지 확인해 주세요'; }
}
async function saveBook(btn) {
  if (!took) return toast('PDF 파일을 골라 주세요'); btn.disabled = true; btn.textContent = '넣는 중';
  const id = newId(), [color, ink] = SKIN[books().length % SKIN.length], {file, ...t} = took, rec = {title: $('#form [name=title]').value.trim(), sub: '', color, ink, w: Math.min(64, 24 + Math.round(t.n / 3)), h: Math.min(370, Math.round(COVER / t.ratio)), at: new Date().toISOString(), ...t}; let msg = null;
  try {
    if (assets) { rec.pdf = (await assets.upload(file.type ? file : new Blob([file], {type: 'application/pdf'}))).id; msg = await save('books', {...rec, id}); }
    else { rec.pdf = 'local'; await box7('readwrite', s => s.put(file, id)); local.books[id] = mask(rec); if (keep(LS, local)) msg = '내 화면에만 넣었어요'; else delete local.books[id]; }
  } catch (e) { msg = null; if (e?.code === 'unsupported_type') toast(e.message); }
  if (!msg) { btn.disabled = false; btn.textContent = '책장에 넣기'; return toast('넣지 못했어요. 잠시 뒤 다시 눌러 주세요'); }
  took = null; dlg.close(); draw(); turnShelf(books().findIndex(b => b.id === id)); $('#stage7').scrollIntoView({block: 'center', behavior: calm ? 'instant' : 'smooth'}); toast(msg);
}

// ── 질문과 답
const markup = (t, q) => { const w = q.trim().split(/\s+/).filter(Boolean).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); return w.length ? String(t).split(new RegExp(`(${w.join('|')})`, 'gi')).map((s, i) => i % 2 ? `<mark>${esc(s)}</mark>` : esc(s)).join('') : esc(t); };
function drawQna() {
  if ($('#s-example-qna').hidden) return; buildShelf();
  const q = $('#qnaQ').value.trim(), all = items('qnas'), done = all.filter(x => x.a), wait = all.filter(x => !x.a && hit(q, x.q, x.cat)), cats = [...new Set(done.map(x => x.cat).filter(Boolean))];
  if (ui.qcat && !cats.includes(ui.qcat)) ui.qcat = '';
  $('#qna').classList.toggle('asking', !!q);
  $('#qCats').innerHTML = cats.map(c => `<button data-qcat="${esc(c)}" aria-pressed="${ui.qcat === c}">${esc(c)}</button>`).join('');
  const list = done.filter(x => (q || !ui.qcat || x.cat === ui.qcat) && hit(q, x.q, x.a, x.cat, x.help, ...(x.law || []).map(k => LAWS[k]?.[0]), x.lawName)), open = new Set($$('#qList details[open]').map(d => d.dataset.id));
  const found = q ? books().flatMap(b => textOf(b).map((t, i) => ({b, n: i + 1, t})).filter(p => p.n !== 2 || !b.pages).filter(p => hit(q, p.t))).slice(0, 6) : [];
  const cut = t => { const at = Math.max(0, t.toLowerCase().indexOf(q.split(/\s+/)[0].toLowerCase()) - 24); return (at ? '…' : '') + t.slice(at, at + 84) + (t.length > at + 84 ? '…' : ''); };
  $('#qList').innerHTML = `<h2>${q ? '이런 답이 있어요' : '자주 묻는 질문'}</h2>${list.map((x, i) => { const b = bookOf(x.book), laws = [...(x.law || []).map(k => LAWS[k]).filter(Boolean), ...(https(x.link) ? [[x.lawName || '근거 열기', x.link]] : [])]; const src = !b ? '' : b.soon ? `<span class="soon7">${esc(b.title)} <em>업로드 예정</em></span>` : `<button data-read="${esc(b.id)}" data-at="${+x.page || 1}" style="--c:${esc(b.color)}"><i></i>${esc(b.title)} ${+x.page || 1}쪽 펴기</button>`; return `<details class="qa" data-id="${esc(x.id)}" ${open.has(x.id) || q && i === 0 ? 'open' : ''}><summary><small>${esc(x.cat)}</small><b>${markup(x.q, q)}</b></summary><div><p>${markup(x.a, q)}</p><div class="src">${src}${x.rubric ? '<button data-rubric><i style="--c:#1a1a1a"></i>채점기준표 보기</button>' : ''}${laws.map(([n, u]) => `<a target="_blank" rel="noopener" href="${esc(u)}">${esc(n)} ↗</a>`).join('')}</div>${x.help ? `<p class="ask7">더 물어볼 곳 <b>${esc(x.help)}</b></p>` : ''}<button class="fix7" data-edit="qnas" data-id="${esc(x.id)}">고치기</button></div></details>`; }).join('') || `<p class="none7">${q ? `“${esc(q)}”에 맞는 답이 아직 없어요. 질문을 남겨 주시면 답을 달아 드려요.` : '아직 답이 없어요.'}<button class="qb" data-qask>질문 남기기</button></p>`}
  ${found.length ? `<h2>책자에서 찾았어요</h2><div class="hits">${found.map(p => `<button data-read="${esc(p.b.id)}" data-at="${p.n}"><span class="mini7">${coverOf(p.b)}</span><span><b>${esc(p.b.title)} <em>${p.n}쪽</em></b><small>${markup(cut(p.t), q)}</small></span></button>`).join('')}</div>` : ''}
  ${wait.length ? `<h2>답을 기다려요</h2>${wait.map(x => `<div class="qa wait"><b>${esc(x.q)}</b>${mineTag(x)}<button class="fix7" data-edit="qnas" data-id="${esc(x.id)}">답 쓰기</button></div>`).join('')}` : ''}`;
}
function openQna(kind, id, values) {
  const x = {...items(kind).find(v => v.id === id), ...values}, f = (n, t, more = '') => `<label class="full">${t}<input name="${n}" value="${esc(x[n])}" ${more}></label>`;
  took = null;
  show(`<form id="form"><h2 id="dlgTitle">${kind === 'books' ? '책장에 책 넣기' : id ? '답 쓰기' : '질문 남기기'}</h2><div class="fields">${kind === 'books' ? `<div class="full drop7"><span id="pdfPic"></span><label class="btn">PDF 고르기<input type="file" id="pdfFile" accept="application/pdf,.pdf"></label><span id="pdfSay" role="status">${values ? 'PDF를 다시 골라 주세요' : ''}</span></div>` + f('title', '책 이름', 'required maxlength="60"')
    : f('q', '질문', 'required maxlength="120" placeholder="예: 연수 신청은 언제까지인가요?"') + (id ? `<label class="full">답<textarea name="a" rows="4" required maxlength="1500">${esc(x.a)}</textarea></label><label>키워드<input name="cat" maxlength="16" required value="${esc(x.cat)}" placeholder="예: 캠프"></label><label>더 물어볼 곳<input name="help" maxlength="60" value="${esc(x.help)}"></label><label>근거 책자<select name="book">${opts([['', '없음'], ...books().map(b => [b.id, b.title])], x.book || '')}</select></label><label>몇 쪽<input name="page" type="number" min="1" value="${esc(x.page)}"></label><label>법령이나 링크 이름<input name="lawName" maxlength="40" value="${esc(x.lawName)}"></label><label>주소<input name="link" type="url" pattern="https://.*" placeholder="https://" title="https://로 시작하는 주소를 넣어 주세요" value="${esc(x.link)}"></label>` : '')}</div><p class="note">${kind === 'books' ? '이미 공개된 책자만 넣어 주세요.' : '학생이나 선생님의 이름과 연락처는 적지 마세요.'}</p><div class="row" style="margin-top:18px"><button class="btn main">${kind === 'books' ? '책장에 넣기' : id ? '저장' : '남기기'}</button><button type="button" class="btn" data-close>취소</button>${id ? `<button type="button" class="btn del" data-del="${kind}" data-id="${esc(id)}">삭제</button>` : ''}</div></form>`);
  form = {kind, id};
}
const qnaValues = () => Object.fromEntries([...new FormData($('#form'))].filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, v.trim()]));
async function saveQna(btn) {
  const {kind, id} = form; if (kind === 'books') return saveBook(btn);
  btn.disabled = true; const {mine: _, ...old} = items('qnas').find(x => x.id === id) || {}, msg = await save('qnas', {a: '', cat: '', at: new Date().toISOString(), ...old, ...qnaValues(), id: id || newId()}); btn.disabled = false;
  if (!msg) return toast('저장하지 못했어요. 잠시 뒤 다시 눌러 주세요'); dlg.close(); draw(); toast(id ? msg : '질문을 남겼어요. 답이 달리면 여기에 보여요');
}

// ── 채점기준표: 한글파일의 표를 그대로 옮겨 보여 준다
const rub7 = document.getElementById('rub7');
function drawRubric(i) {
  const r = RUBRIC[i], tb = (rows, cls) => `<div class="scr7" tabindex="0"><table class="${cls}">${cls === 'tr7' ? '<colgroup><col style="width:52px"><col style="width:112px"><col style="width:58px"><col style="width:86px"><col><col><col><col></colgroup>' : ''}${rows.map(tr => `<tr>${tr.map(([t, c, n]) => `<td colspan="${c}" rowspan="${n}"${/^\d+$/.test(t) ? ' class="num"' : ''}>${esc(t).replace(/\n/g, '<br>')}</td>`).join('')}</tr>`).join('')}</table></div>`;
  $('#rubN').innerHTML = RUBRIC.map((x, k) => `<button type="button" data-rub="${k}" aria-pressed="${k === i}">${esc(x.name)}</button>`).join('');
  $('#rubB').innerHTML = `<h3>채점기준표</h3>${tb(r.rubric, 'tr7')}<h3>평가개요</h3>${tb(r.plan, 'tp7')}`; if (!rub7.open) rub7.showModal(); rub7.querySelector('.rubw').scrollTop = 0;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-rubric],[data-rub],#rubX'); if (b) b.id === 'rubX' ? rub7.close() : drawRubric(+b.dataset.rub || 0); });

// ── 연결
(() => {
  const s = document.getElementById('stage7'); let x0 = null, from = 0, moved = false;
  s.addEventListener('pointerdown', e => { if (e.button) return; x0 = e.clientX; from = shelf.to; moved = false; });
  addEventListener('pointermove', e => { if (x0 === null) return; const d = e.clientX - x0; if (!moved && Math.abs(d) > 7) { moved = true; shelf.open = -1; shelf.then = null; s.classList.add('drag'); } if (moved) { shelf.to = Math.max(0, Math.min(books().length - 1, from - d / 150)); spin(); } });
  const end = () => { if (x0 === null) return; x0 = null; s.classList.remove('drag'); if (moved) turnShelf(Math.round(shelf.to)); };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  s.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); shelf.to = Math.max(0, Math.min(books().length - 1, shelf.to + e.deltaX / 220)); spin(); clearTimeout(s._w); s._w = setTimeout(() => turnShelf(Math.round(shelf.to)), 160); }, {passive: false});
  s.addEventListener('keydown', e => { const d = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (d) { e.preventDefault(); turnShelf(Math.round(shelf.to) + d); } else if (e.key === 'Enter' && e.target === s) openBook(books()[Math.round(shelf.to)].id); });
  s.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('.bw'); shelf.hover = b ? +b.dataset.book : -1; spin(); });
  s.addEventListener('pointerleave', () => { shelf.hover = -1; spin(); });
  s.addEventListener('click', e => { const b = e.target.closest('.bw'); if (!b || moved) return; const i = +b.dataset.book; openBook(books()[i].id); });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.spin) turnShelf(Math.round(shelf.to) + +d.spin); else if ('openbook' in d) openBook(books()[Math.round(shelf.to)].id);
    else if (d.read) openBook(d.read, +d.at); else if ('qask' in d) { openQna('qnas', '', {q: $('#qnaQ').value.trim()}); $('#form [name=q]').focus(); }
    else if (d.qcat) { ui.qcat = ui.qcat === d.qcat ? '' : d.qcat; $('#qnaQ').value = ''; drawQna(); $(`[data-qcat="${CSS.escape(d.qcat)}"]`)?.focus({preventScroll: true}); }
    else if (d.turn) turnPage(+d.turn); else if (d.page) { rd.at = +d.page; layReader(); }
    else if (b.id === 'rdBig') { rd.big = !rd.big; layReader(); } else if (b.id === 'rdClose') reader.close(); else if (b.id === 'rdDel') { const id = rd.b.id; reader.close(); remove('books', id); }
  });
  document.getElementById('qnaQ').addEventListener('input', drawQna);
  document.addEventListener('change', e => { if (e.target.id === 'pdfFile') takePdf(e.target.files[0]); });
  reader.addEventListener('keydown', e => { const d = {ArrowLeft: -1, ArrowRight: 1, PageUp: -1, PageDown: 1}[e.key]; if (d) { e.preventDefault(); turnPage(d); } });
  let tx = null; reader.addEventListener('touchstart', e => { tx = e.touches.length === 1 && !rd.big ? e.touches[0].clientX : null; }, {passive: true}); reader.addEventListener('touchend', e => { if (tx === null) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) turnPage(d < 0 ? 1 : -1); });
  addEventListener('resize', () => { if (reader.open) layReader(); fitShelf(); spin(); });
})();
