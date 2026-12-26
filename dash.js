/* 디자인 참고: Corbel Sales Dashboard (Code And Chill, 21st.dev, MIT License). 코드는 새로 썼다.
   우리 팀 보드의 화면. 한눈에(대시보드), 글 모음(덱), 마감일, 질문, 내 정보, 제출하기 화면이 있다. 뒤의 둘은 forms.js에 있다.
   화면 틀은 한 번만 만들고 값만 바꿔서, 숫자와 막대와 말풍선이 지금 자리에서 다음 자리로 이어서 움직인다.
   모든 숫자는 보드에 올라온 글, 댓글, 하트에서 바로 센다. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const outX = k => k >= 1 ? 1 : 1 - 2 ** (-10 * k), inOut = k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, soft = k => 1 - (1 - k) ** 3;
function tween(ms, wait, ease, fn) {
  if (calm || document.hidden) { fn(1); return () => {}; }
  let id, t0, end;
  const step = t => { t0 ??= t + wait; const k = Math.max(0, Math.min(1, (t - t0) / ms)); fn(ease(k)); if (k < 1) id = requestAnimationFrame(step); else clearTimeout(end); };
  id = requestAnimationFrame(step);
  end = setTimeout(() => { cancelAnimationFrame(id); fn(1); }, ms + wait + 500);
  return () => { cancelAnimationFrame(id); clearTimeout(end); };
}
const num = n => Math.round(n).toLocaleString('ko-KR');
function count(el, to, {unit = '', ms = 1200, wait = 0} = {}) {
  if (!el || el._to === to && el._unit === unit) return;
  el._stop?.(); const from = el._now || 0; el._to = to; el._unit = unit;
  el._stop = tween(ms, wait, soft, k => { el._now = from + (to - from) * k; el.textContent = num(el._now) + unit; });
}
const ICON = {
  home: '<path d="M4 11.5 12 5l8 6.5V20h-5v-5H9v5H4z"/>', dash: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  deck: '<rect x="4" y="4" width="4.6" height="16" rx="1.4"/><rect x="9.8" y="4" width="4.6" height="11" rx="1.4"/><rect x="15.6" y="4" width="4.6" height="14" rx="1.4"/>', bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21h4"/>',
  edit: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>',
  tone: '<path d="M12 3.5s6 6.2 6 10.3a6 6 0 0 1-12 0C6 9.7 12 3.5 12 3.5z"/><path d="M12 19.8V3.5"/>',
  out: '<path d="M14 4h5v16h-5M4 12h10M10.5 8l4 4-4 4"/>', plus: '<path d="M12 5v14M5 12h14"/>', find: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.6-4.6"/>', go: '<path d="M5 12h14M13 6l6 6-6 6"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>'
};
const ico = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const chip7 = (n, big) => { const t = String(n).split('_').pop(); return `<span class="av${big ? ' big' : ''}" title="${esc(n)}">${esc(t.slice(0, 1) || '?')}</span>`; };
const DAY7 = ['월', '화', '수', '목', '금', '토', '일'], PART = ['9시 전', '9~12시', '12~18시', '18시 뒤'], GAUGE = 'M30 125A90 90 0 0 1 210 125';
const POSMON = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]; // 12월에 쓴 글은 다음 해 글이므로 한 해가 12월에 시작한다
const posOf = d => (new Date(d).getMonth() + 1) % 12;
let lens = null, bonus = 0, chartIn = 0;

// ── 보드에서 숫자 뽑기
function stats() {
  const l = layout(), y = yearNow(), all = items('cards').filter(x => roomOf(x.room)), said = items('comments'), type = x => roomOf(x.room).type;
  const pick = v => { const c = all.filter(x => v === 'all' || yearOf(x) === v), ids = new Set(c.map(x => x.id)); return {cards: c, said: said.filter(s => ids.has(s.card))}; };
  const cur = pick(y), live = y === nowYear(), old = y === 'all' ? null : pick(String(+y - 1)), before = old?.cards.length ? old : null, m = posOf(today());
  const by = (list, f = x => x.at) => { const r = Array(12).fill(0); list.forEach(x => { const d = f(x); if (d && !isNaN(new Date(d))) r[posOf(d)]++; }); return r; };
  const answered = new Set(said.map(s => s.card)), asks = cur.cards.filter(x => type(x) === 'ask'), dues = cur.cards.filter(x => type(x) === 'due' && x.due);
  const heat = PART.map(() => Array(7).fill(0));
  [...cur.cards, ...cur.said].forEach(x => { const d = new Date(x.at), h = d.getHours(); if (!isNaN(d)) heat[h < 9 ? 0 : h < 12 ? 1 : h < 18 ? 2 : 3][(d.getDay() + 6) % 7]++; });
  const plan = by(dues, x => x.due + 'T12:00:00');
  return {l, y, live, m, cur, before, posts: by(cur.cards), said: by(cur.said), was: before ? by(before.cards) : null, wasSaid: before ? by(before.said) : null, plan, asks, wait: asks.filter(x => !answered.has(x.id)), dues, soon: dues.filter(x => leftOf(x.due) >= 0).sort((a, b) => a.due.localeCompare(b.due)), heat,
    rooms: l.rooms.map(r => ({name: r.name, n: cur.cards.filter(x => x.room === r.id).length})), total: all.length + said.length + all.reduce((n, x) => n + likes(x), 0)};
}

// ── 틀
const VIEWS = {dash: '한눈에', deck: '글 모음', due: '마감일', ask: '질문', info: '내 정보', send: '제출하기'};
const viewNow = () => VIEWS[ui.bview] ? ui.bview : 'dash';
function shell() {
  $('#board').innerHTML = `<div id="cb"><nav class="dock" aria-label="보드 도구">${[['home', '돌아가기'], ['', ''], ['news', '새 소식', 'bell'], ['edit', '보드 꾸미기'], ['tone', '색 바꾸기'], ['theme', '밝기 바꾸기', 'moon'], ['', ''], [ui.bex ? 'mine' : 'lock', ui.bex ? '예시 닫기' : '나가기', ui.bex ? 'close' : 'out']].map(([k, t, i]) => !k ? '<i></i>' : k === 'edit' && ui.bex ? '' : `<button ${k === 'news' ? 'data-news' : `data-board="${k}"`} aria-label="${t}"><span class="ik">${ico(i || k)}</span>${k === 'news' ? '<em id="bellN" hidden></em>' : ''}<span class="tipr">${t}</span></button>`).join('')}</nav>
  <header class="top"><button class="logo" data-board="dash" aria-label="첫 화면"><span><svg viewBox="4 1 24 24" aria-hidden="true" shape-rendering="crispEdges" style="--tie:#2b66c4"><use href="#buddy-work" width="32" height="42"/></svg></span><b id="cbName"></b></button><div class="pills" id="cbTabs"></div><div class="who" id="cbWho"></div></header>
  <div class="head"><h1 id="cbTitle"></h1><div class="live"><i></i><span id="cbLive" aria-hidden="true"></span><span>개 함께 쌓았어요</span></div></div>
  <div class="bar"><div id="cbYears"></div><p id="cbDay"></p><div class="acts2" id="cbActs"></div></div>
  <div id="cbView"></div><p class="save"></p><p class="fine">내부 업무용입니다. 무단 배포 및 공유를 절대 금지합니다.</p></div>`;
  status();
}
// 고르기 단추: 흰 알약이 고른 자리로 미끄러진다
function segment(host, list, on, attr, label) {
  const key = list.map(x => x.join()).join('|');
  if (host.dataset.k !== key) { host.dataset.k = key; host.innerHTML = `<div class="seg7" role="group" aria-label="${label}" style="--n:${list.length}"><i></i>${list.map(([v, t]) => `<button ${attr}="${esc(v)}">${esc(t)}</button>`).join('')}</div>`; }
  const i = Math.max(0, list.findIndex(x => x[0] === on)); host.firstChild.style.setProperty('--at', i);
  host.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
}
// 위쪽 탭: 검은 알약의 앞뒤 끝이 따로 움직여 늘어났다 줄어든다. 글자색은 알약의 가장자리에서 바뀐다
function tabs(s) {
  const host = $('#cbTabs'), has = t => s.l.rooms.some(r => r.type === t), list = Object.entries(VIEWS).filter(([k]) => !['due', 'ask'].includes(k) || has(k)), n = {deck: s.cur.cards.length, due: s.soon.length, ask: s.wait.length, send: byYear(items('forms')).filter(x => !(x.due && leftOf(x.due) < 0) && !myAns(x.id)).length};
  const row = on => list.map(([k, t]) => `<${on ? 'span' : `button data-board="${k}" ${k === viewNow() ? 'aria-current="page"' : ''}`}>${t}${n[k] ? `<small>${n[k]}</small>` : ''}</${on ? 'span' : 'button'}>`).join('');
  const old = host._edge; host.innerHTML = `<div class="track">${row()}<div class="ink" aria-hidden="true">${row(1)}</div></div>`;
  const b = host.querySelector('[aria-current]'), w = host.firstChild.offsetWidth, ink = host.querySelector('.ink'); if (!b) return;
  const to = [b.offsetLeft, w - b.offsetLeft - b.offsetWidth], put = (a, c) => { host._edge = [a, c]; ink.style.clipPath = `inset(4px ${c}px 4px ${a}px round 99px)`; };
  host._stop?.();
  if (!old || Math.abs(old[0] - to[0]) < 1) return put(...to);
  const right = to[0] > old[0];
  host._stop = tween(560, 0, k => k, k => put(old[0] + (to[0] - old[0]) * (right ? inOut(k) : outX(Math.min(1, k * 1.5))), old[1] + (to[1] - old[1]) * (right ? outX(Math.min(1, k * 1.5)) : inOut(k))));
  if (host.scrollWidth > host.clientWidth) host.scrollTo({left: b.offsetLeft - 40, behavior: 'smooth'});
}
const rise = t => `<span aria-hidden="true">${[...t].map((c, i) => c === ' ' ? ' ' : `<i style="--i:${i}"><b>${esc(c)}</b></i>`).join('')}</span>`;
function odo(n) {
  const el = $('#cbLive'), s = num(n); if (!el) return;
  if (el.children.length !== s.length) el.innerHTML = [...s].map(c => /\d/.test(c) ? `<span class="od"><span>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<b>${d}</b>`).join('')}</span></span>` : `<span>${c}</span>`).join('');
  void el.offsetWidth; [...s].forEach((c, i) => { if (/\d/.test(c)) el.children[i].firstChild.style.transform = `translateY(${-c * 10}%)`; });
}
function paintBoard() {
  const first = !$('#cb'); if (first) { shell(); lens = null; }
  const s = stats(), v = viewNow(), box = $('#cbView'), swap = box.dataset.v !== v, n = news().length;
  $('#cbName').innerHTML = `${esc(s.l.title)}${s.l.intro ? `<small>${esc(s.l.intro)}</small>` : ''}`;
  tabs(s); $('#bellN').hidden = !n; $('#bellN').textContent = n;
  const crew = [...new Set(latest(s.cur.cards).map(x => x.by).filter(Boolean))];
  $('#cbWho').innerHTML = `<span class="crew" role="img" aria-label="글쓴이 ${crew.length}명">${crew.slice(0, 3).map(x => chip7(x)).join('')}${crew.length > 3 ? `<span class="av">+${crew.length - 3}</span>` : ''}</span><span class="mee">${ui.bex ? '<b>가상으로 채운 예시</b>' : `<b>${esc(ui.by)}</b>${chip7(ui.by, 1)}`}</span>`;
  if (swap) { $('#cbTitle').innerHTML = rise(VIEWS[v]); $('#cbTitle').setAttribute('aria-label', VIEWS[v]); }
  odo(s.total + (ui.bex ? bonus : 0));
  segment($('#cbYears'), [...years().map(x => [x, x + '년']), ['all', '모두']], s.y, 'data-year', '연도');
  const d = today(); $('#cbDay').innerHTML = `${ico('clock')}${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 기준`;
  const acts = v === 'dash' ? `<button class="pb" data-board="deck">${ico('deck')}글 모음</button>` : `<label class="fd">${ico('find')}<input id="boardQ" type="search" placeholder="글 찾기" aria-label="글 찾기"></label>`;
  const own = {info: ['sheets', '명단 올리기'], send: ['forms', '양식 만들기']}[v], ak = own ? v : v === 'dash' ? 'd' : 'q';
  if ($('#cbActs').dataset.v !== ak) { $('#cbActs').dataset.v = ak; $('#cbActs').innerHTML = own ? `<button class="pb ink" data-add="${own[0]}">${ico('plus')}${own[1]}</button>` : acts + `<button class="pb ink" data-add="cards">${ico('plus')}글 쓰기</button>`; }
  if (swap) { box.dataset.v = v; box.innerHTML = ''; box.className = 'v-' + v; }
  v === 'dash' ? drawDash(s, box, swap) : v === 'deck' ? drawDeck(s, box, swap) : v === 'info' ? drawInfo(box, swap) : v === 'send' ? drawSend(box, swap) : drawList(s, box, swap, v);
}

// ── 한눈에
const up = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10V2.5M2.8 5.6 6 2.4l3.2 3.2"/></svg>';
const delta = (now, was, word) => was == null ? `<span>${word}</span>` : `<b class="${now > was ? 'up' : now < was ? 'down' : ''}">${now === was ? '' : up}${now === was ? '그대로' : Math.abs(now - was)}</b><span>${word}</span>`;
const bars = (v, c) => { const top = Math.max(...v, 1); return `<span class="mb ${c}">${v.map((n, i) => `<i style="--i:${i}"><b style="--y:${100 - Math.max(6, n / top * 94)}%"></b></i>`).join('')}</span>`; };
function spark(v) {
  const lo = Math.min(...v) * .85, hi = Math.max(...v, 1), p = v.map((n, i) => [4 + i * 76 / (v.length - 1), 35 - (n - lo) / (hi - lo || 1) * 28]), line = p.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(''), e = p.at(-1);
  return `<svg class="sp" viewBox="0 0 84 42"><path class="ar" d="${line}L80 42L4 42Z"/><path class="ln" pathLength="1" d="${line}"/><circle cx="${e[0]}" cy="${e[1]}" r="3.4"/></svg>`;
}
const TICK = Array.from({length: 31}, (_, i) => { const a = Math.PI * (1 - i / 30), r = i % 5 ? 109 : 113; return `<line x1="${120 + 104 * Math.cos(a)}" y1="${125 - 104 * Math.sin(a)}" x2="${120 + r * Math.cos(a)}" y2="${125 - r * Math.sin(a)}"/>`; }).join('');
function drawDash(s, box, fresh) {
  const c = s.live, cards = s.cur.cards.length, said = s.cur.said.length;
  if (fresh) {
    chartIn = Date.now() + (calm ? 0 : 1500);
    box.innerHTML = `<div class="g12"><section class="kpis" aria-label="주요 숫자">${[['k1', 'deck', '글 모음 보기'], ['k2', 'deck', '글 모음 보기'], ['k3', 'ask', '질문 보기'], ['k4', 'due', '마감일 보기']].map(([k, go, t], i) => `<article class="tile ${k}" style="--i:${i}"><h2></h2><div><div><p class="nu"></p><p class="dl"></p></div><div class="art" aria-hidden="true"></div></div><button data-board="${go}">${t}</button></article>`).join('')}</section>
    <section class="pane ink2 gauge" style="--i:1"><h2>질문 답변율</h2><div class="gw"><svg viewBox="0 0 240 136" role="img" aria-label="질문 답변율"><defs><linearGradient id="cbg"><stop style="stop-color:var(--g-a)"/><stop offset="1" style="stop-color:var(--g-b)"/></linearGradient></defs><g>${TICK}</g><path class="tr" d="${GAUGE}"/><path class="fl" d="${GAUGE}" pathLength="100" stroke="url(#cbg)"/><circle class="k1c" r="10"/><circle class="k2c" r="4"/></svg><p><b></b><small>답이 달린 질문</small></p></div><div class="gn"><h3></h3><p></p><button data-board="ask">질문에 답하러 가기 ${ico('go')}</button></div></section>
    <section class="pane rev" style="--i:2"><header><h2>월별 글</h2><span class="sub"></span><span class="key"><i></i>마감 예정</span></header><div class="plot"><div class="ax" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<span style="--i:${i}"><b></b></span>`).join('')}</div><div class="cols" role="group" aria-label="월별 글 수"><div class="avg" aria-hidden="true"><span></span></div><div class="lens" aria-hidden="true"><span><i></i></span></div>${POSMON.map((m, i) => `<button data-pos="${i}" style="--i:${i}"><span><i></i></span><em>${m}월</em></button>`).join('')}<div class="tipw" aria-hidden="true"><div class="tip7"><b></b><dl><dt>올라온 글</dt><dd></dd><dt>댓글</dt><dd></dd><dt></dt><dd></dd></dl></div></div></div></div><p class="sr" aria-live="polite"></p></section>
    <section class="pane heat" style="--i:3"><header><h2>글이 올라온 때</h2><span class="lg" aria-hidden="true">적음<i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i>많음</span></header><div class="hm"><span></span>${DAY7.map(d => `<b>${d}</b>`).join('')}${PART.map((p, r) => `<b class="pt">${p}</b>${DAY7.map((_, k) => `<span data-heat="${r},${k}"><i style="--d:${(r * 7 + k) * 26 + 500}ms"></i></span>`).join('')}`).join('')}</div><div class="tip7 htip" hidden></div></section>
    <section class="pane don" style="--i:4"><header><h2>어느 칸에 많을까</h2></header><div class="dw"><div><p class="nu"></p><ul></ul></div><div class="dn"><svg viewBox="0 0 160 160" aria-hidden="true"><circle class="tr" cx="80" cy="80" r="62"/><g></g></svg><p><b></b><small></small></p></div></div></section></div>`;
    void box.offsetWidth;
  }
  const ser = (now, old) => (n => [...(old || Array(12).fill(0)), ...now].slice(12 + (c ? s.m : 11) - n + 1, 13 + (c ? s.m : 11)));
  const word = c ? '지난달보다' : '전해보다', w = fresh ? 350 : 0, was = s.before;
  const tile = (i, name, n, unit, dl, art, key) => { const t = box.querySelectorAll('.tile')[i]; t.querySelector('h2').textContent = name; count(t.querySelector('.nu'), n, {unit, wait: w + i * 70}); t.querySelector('.dl').innerHTML = dl; const a = t.querySelector('.art'); if (a.dataset.k !== key) { a.dataset.k = key; a.innerHTML = art; } };
  const P = ser(s.posts, s.was), T = ser(s.said, s.wasSaid), last = f => f(2)[0];
  tile(0, c ? '이번 달 올라온 글' : '올라온 글', c ? s.posts[s.m] : cards, '개', delta(c ? s.posts[s.m] : cards, c ? last(P) : was?.cards.length, c || was ? word : s.y === 'all' ? '모든 해를 더했어요' : '기록을 시작한 해예요'), bars(P(3), 'w'), P(3) + '');
  tile(1, c ? '이번 달 댓글' : '댓글', c ? s.said[s.m] : said, '개', delta(c ? s.said[s.m] : said, c ? last(T) : was?.said.length, c || was ? word : s.y === 'all' ? '모든 해를 더했어요' : '기록을 시작한 해예요'), spark(T(8)), T(8) + '');
  const ok = s.asks.length ? (s.asks.length - s.wait.length) / s.asks.length : 0;
  tile(2, '답을 기다리는 질문', s.wait.length, '개', `<span>질문 ${s.asks.length}개 가운데</span>`, `<span class="rs"><svg viewBox="0 0 44 44"><circle class="tr" cx="22" cy="22" r="17"/><circle class="fl" cx="22" cy="22" r="17" pathLength="100" style="--v:${ok * 100}"/></svg><b>${Math.round(ok * 100)}%</b></span>`, ok + '');
  const near = s.soon[0], nl = near && leftOf(near.due);
  tile(3, '다가오는 마감', s.soon.length, '건', near ? `<b class="${nl <= 3 ? 'down' : ''}">${nl ? 'D-' + nl : '오늘'}</b><span>${esc(near.title)}</span>` : '<span>남은 마감이 없어요</span>', bars(s.plan, 'n'), s.plan + '');

  const g = box.querySelector('.gauge'), score = Math.round(ok * 100);
  if (g._to !== score) {
    g._stop?.(); const from = g._now || 0, tk = g.querySelectorAll('line'); g._to = score;
    g._stop = tween(1700, fresh ? 450 : 0, inOut, k => { const x = g._now = from + (score - from) * k, a = Math.PI * (1 - x / 100), at = [120 + 90 * Math.cos(a), 125 - 90 * Math.sin(a)];
      g.querySelector('.fl').style.strokeDasharray = `${x} 200`; g.querySelectorAll('circle').forEach(q => { q.setAttribute('cx', at[0]); q.setAttribute('cy', at[1]); }); tk.forEach((t, i) => t.classList.toggle('on', x > .5 && i <= x / 100 * 30)); g.querySelector('.gw b').textContent = Math.round(x) + '%'; });
  }
  g.querySelector('.gn h3').textContent = !s.asks.length ? '아직 올라온 질문이 없어요' : s.wait.length ? `${s.wait.length}개가 답을 기다려요` : '모든 질문에 답했어요';
  g.querySelector('.gn p').textContent = s.wait.length ? `가장 오래된 질문: ${latest(s.wait).at(-1).title}` : '질문이 올라오면 여기에 알려 드려요.';

  // 월별 막대
  const rev = box.querySelector('.rev'), soon = i => c && i > s.m, v = s.posts.map((n, i) => soon(i) ? s.plan[i] : n), top0 = Math.max(...v, ...(s.was || []), 4), step = [1, 2, 3, 4, 5, 10, 15, 20, 25, 50, 100, 250].find(k => k * 4 >= top0 * 1.04) || Math.ceil(top0 / 4), top = step * 4, past = v.filter((_, i) => !soon(i)), mean = past.reduce((a, b) => a + b, 0) / past.length;
  rev.querySelector('.sub').textContent = `${s.y === 'all' ? '모두' : s.y + '년'} ${cards}개`; rev.querySelector('.key').hidden = !c || s.m === 11;
  rev.querySelectorAll('.ax b').forEach((b, i) => count(b, step * (4 - i), {ms: 900}));
  const y = n => (1 - Math.min(1, n / top)) * 100;
  rev.querySelectorAll('.cols>button').forEach((b, i) => { b.classList.toggle('fc', soon(i)); b.querySelector('i').style.transform = `translateY(${v[i] ? y(v[i]) : 97}%)`; b.setAttribute('aria-label', `${POSMON[i]}월 ${soon(i) ? '마감 예정 ' : '글 '}${v[i]}개`); });
  const av = rev.querySelector('.avg'); av.style.top = y(mean) + '%'; av.firstChild.textContent = `평균 ${mean.toFixed(mean < 10 ? 1 : 0)}개`;
  rev._d = {s, v, y, soon};
  if (lens === null || fresh) lens = c ? s.m : v.indexOf(Math.max(...v));
  if (fresh && !calm) { moveLens(rev, 0); setTimeout(() => { if (rev.isConnected) { rev.classList.add('in'); moveLens(rev, lens); } }, 1350); } else { rev.classList.add('in'); moveLens(rev, lens); }

  // 요일과 시간
  const hi = Math.max(...s.heat.flat(), 1); box.querySelector('.heat')._d = s.heat;
  box.querySelectorAll('[data-heat]').forEach(el => { const [r, k] = el.dataset.heat.split(','), n = s.heat[r][k]; el.firstChild.className = 'h' + (n ? Math.max(1, Math.ceil(n / hi * 4)) : 0); });

  // 칸별 도넛
  const don = box.querySelector('.don'), sum = s.rooms.reduce((a, r) => a + r.n, 0); count(don.querySelector('.nu'), sum, {unit: '개', wait: fresh ? 800 : 0});
  const ul = don.querySelector('ul'), G = don.querySelector('g'), key = s.rooms.map(r => r.name).join('|');
  if (don.dataset.k !== key) { don.dataset.k = key; ul.innerHTML = s.rooms.map((r, i) => `<li><button data-room7="${i}"><i class="c${i % 6 + 1}"></i><span>${esc(r.name)}</span><b></b></button></li>`).join(''); G.innerHTML = s.rooms.map((_, i) => `<circle class="c${i % 6 + 1}" data-room7="${i}" cx="80" cy="80" r="62" pathLength="100" style="--i:${i}"/>`).join(''); void G.getBoundingClientRect(); }
  let acc = 0;
  s.rooms.forEach((r, i) => { const w = sum ? r.n / sum * 100 : 0, a = G.children[i]; a.style.strokeDasharray = `${Math.max(0, w - (w > 2 ? 1.3 : 0))} 200`; a.style.transform = `rotate(${acc * 3.6 - 90}deg)`; a.style.visibility = w ? '' : 'hidden'; acc += w; count(ul.children[i].querySelector('b'), r.n, {wait: fresh ? 800 : 0}); });
  don._d = {rooms: s.rooms, sum}; focusRoom(don, -1);
}
function moveLens(rev, i) {
  const {s, v, y, soon} = rev._d, cols = rev.querySelector('.cols'), h = cols.clientHeight, n = v[i], tip = rev.querySelector('.tip7'), dd = tip.querySelectorAll('dd'), dt = tip.querySelectorAll('dt');
  rev.querySelectorAll('.cols>button').forEach((b, k) => b.classList.toggle('on', k === i));
  const L = rev.querySelector('.lens'); L.style.transform = `translateX(${i * 100}%)`; L.classList.toggle('fc', soon(i)); L.querySelector('i').style.transform = `translateY(${n ? y(n) : 97}%)`;
  const W = rev.querySelector('.tipw'); W.style.transform = `translate(${i * 100}%,${Math.max(-30, h * y(n) / 100 - tip.offsetHeight - 14)}px)`; tip.style.transform = `translateX(-${8 + i / 11 * 84}%)`;
  tip.querySelector('b').innerHTML = `${s.y === 'all' ? '' : (i ? s.y : s.y - 1) + '년 '}${POSMON[i]}월${soon(i) ? '<em>예정</em>' : ''}`;
  dt[0].textContent = soon(i) ? '마감 예정' : '올라온 글'; count(dd[0], n, {unit: '개', ms: 500}); count(dd[1], s.said[i], {unit: '개', ms: 500});
  const d = s.was && !soon(i) ? n - s.was[i] : null; dt[2].textContent = d == null ? '' : '전해보다'; dd[2].textContent = d == null ? '' : d > 0 ? '+' + d : d; dd[2].className = d > 0 ? 'up' : d < 0 ? 'down' : '';
}
function focusRoom(don, i) {
  const {rooms, sum} = don._d, big = rooms.reduce((b, r, k) => r.n > rooms[b].n ? k : b, 0), k = i < 0 ? big : i;
  don.classList.toggle('foc', i >= 0); don.querySelectorAll('[data-room7]').forEach(e => e.classList.toggle('hot', +e.dataset.room7 === i));
  count(don.querySelector('.dn b'), sum ? Math.round(rooms[k].n / sum * 100) : 0, {unit: '%', ms: 600}); don.querySelector('.dn small').textContent = rooms[k].name;
}

// ── 글 모음: 칸을 나란히 놓은 덱
const MORE7 = 8; let wideRooms = new Set();
function drawDeck(s, box, fresh) {
  const q = $('#boardQ')?.value.trim() || '', left = box.querySelector('.deck')?.scrollLeft || 0, all = s.cur.cards.filter(x => hit(q, x.title, x.text, x.by, ...talk(x.id).map(c => c.text)));
  if (fresh) wideRooms = new Set();
  const card = (x, r, i) => {
    const c = talk(x.id), ask = r.type === 'ask', mine = hearts(x.id).some(v => v.who === ME);
    return `<article class="post" style="--i:${i}"><button class="open" data-card="${esc(x.id)}"><b>${esc(x.title)}${isNew(x) || c.some(isNew) ? '<i class="dotnew" role="img" aria-label="새 글"></i>' : ''}</b>${r.type === 'due' ? dueTag(x) : ''}${x.text ? `<span class="tx">${esc(x.text)}</span>` : ''}${r.type === 'qr' && https(x.link) ? qrSvg(x.link) : ''}</button>${https(x.link) ? `<a class="go" target="_blank" rel="noopener" href="${esc(x.link)}">${r.type === 'qr' ? '설문 열기' : r.type === 'due' ? '서식 열기' : '바로 열기'} ↗</a>` : ''}
    <p class="from">${chip7(x.by || '?')}<span>${esc(x.by || '이름 없음')}<small>${s.y === 'all' ? yearOf(x) + '년 · ' : ''}${when(x.at)}${canShare ? mineTag(x) : ''}</small></span></p><div class="acts"><button data-heart="${esc(x.id)}" aria-pressed="${mine}" aria-label="하트 ${likes(x)}개"><span>♥</span> ${likes(x)}</button><button class="${ask && !c.length ? 'wait' : ''}" data-card="${esc(x.id)}">${ask ? c.length ? '답변 ' + c.length : '답변 기다려요' : '댓글 ' + c.length}</button></div></article>`;
  };
  box.innerHTML = `<div class="deck${fresh ? ' land' : ''}" tabindex="0" role="region" aria-label="칸" style="--n:${s.l.rooms.length}">${s.l.rooms.map((r, k) => {
    let list = latest(all.filter(x => x.room === r.id)); if (r.type === 'due') list = due7(list);
    const some = q || wideRooms.has(r.id) ? list : list.slice(0, MORE7);
    return `<section class="pile" style="--i:${k}"><div class="ph"><i class="c${k % 6 + 1}"></i><h2>${esc(r.name)}</h2><small>${list.length || ''}</small><button data-add="cards" data-room="${esc(r.id)}" aria-label="${esc(r.name)}에 글 올리기">${ico('plus')}</button></div>${some.map((x, i) => card(x, r, i)).join('') || `<p class="hint">${q ? '맞는 글이 없어요' : r.type === 'post' && ROOMHINT[r.id] || HINT[r.type] || HINT.post}</p>`}${list.length > some.length ? `<button class="more7" data-more7="${esc(r.id)}">${list.length - some.length}개 더 보기</button>` : ''}</section>`;
  }).join('')}</div>`;
  box.querySelector('.deck').scrollLeft = left;
}
// ── 마감일과 질문: 급한 것부터 한 줄씩
const due7 = l => l.sort((a, b) => (leftOf(a.due) < 0) - (leftOf(b.due) < 0) || (leftOf(a.due) < 0 ? String(b.due).localeCompare(String(a.due)) : String(a.due).localeCompare(String(b.due))));
function drawList(s, box, fresh, kind) {
  const q = $('#boardQ')?.value.trim() || '', src = (kind === 'due' ? s.dues : s.asks).filter(x => hit(q, x.title, x.text, x.by)), wait = x => !talk(x.id).length;
  const list = kind === 'due' ? due7([...src]) : latest(src).sort((a, b) => wait(b) - wait(a));
  box.innerHTML = `<section class="pane list${fresh ? ' land' : ''}">${list.map((x, i) => { const n = talk(x.id).length, l = leftOf(x.due), late = kind === 'due' ? l < 0 : n; return `<button data-card="${esc(x.id)}" style="--i:${Math.min(i, 14)}" class="${late ? 'done' : ''}">${chip7(x.by || '?')}<span class="nm"><b>${esc(x.title)}</b><small>${esc(x.by || '이름 없음')} · ${when(x.at)}</small></span>${kind === 'due' ? `<span class="mt"><i style="--v:${l < 0 ? 1 : Math.max(.04, 1 - l / 30)}"></i></span><span class="st ${l >= 0 && l <= 3 ? 'hot' : ''}">${l < 0 ? '지났어요' : l ? 'D-' + l : '오늘'}<small>${dueText(x.due)}</small></span>` : `<span class="st ${n ? '' : 'hot'}">${n ? '답변 ' + n : '답변 기다려요'}</span>`}</button>`; }).join('') || `<p class="hint">${q ? '맞는 글이 없어요' : kind === 'due' ? '아직 올라온 마감이 없어요' : '아직 올라온 질문이 없어요'}</p>`}</section>`;
}

// ── 움직임 연결
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse' || !e.target.closest) return;
  const b = e.target.closest('.rev [data-pos]'), h = e.target.closest('[data-heat]'), r = e.target.closest('[data-room7]');
  if (b && Date.now() > chartIn) moveLens(b.closest('.rev'), +b.dataset.pos);
  if (r) focusRoom(r.closest('.don'), +r.dataset.room7);
  if (h) { const p = h.closest('.heat'), t = p.querySelector('.htip'), a = p.getBoundingClientRect(), c = h.getBoundingClientRect(), [i, k] = h.dataset.heat.split(','); t.hidden = false; t.innerHTML = `<b>${p._d[i][k]}번</b>${DAY7[k]}요일 ${PART[i]}`; t.style.transform = `translate(calc(${c.left - a.left + c.width / 2}px - 50%),${c.top - a.top - 62}px)`; }
});
document.addEventListener('pointerout', e => {
  if (!e.target.closest) return; const gone = s => { const p = e.target.closest(s); return p && !p.contains(e.relatedTarget) ? p : null; };
  const c = gone('.rev .cols'), h = gone('.heat .hm'), d = gone('.don .dw');
  if (c && Date.now() > chartIn) moveLens(c.closest('.rev'), lens); if (h) h.parentNode.querySelector('.htip').hidden = true; if (d) focusRoom(d.closest('.don'), -1);
});
document.addEventListener('focusin', e => { const b = e.target.closest?.('.rev [data-pos]'); if (b && Date.now() > chartIn) moveLens(b.closest('.rev'), +b.dataset.pos); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.pos) { lens = +b.dataset.pos; moveLens(b.closest('.rev'), lens); }
  else if (b.dataset.room7) focusRoom(b.closest('.don'), +b.dataset.room7);
  else if (b.dataset.more7) { wideRooms.add(b.dataset.more7); drawBoard(); }
});
addEventListener('resize', () => { if (!$('#cb') || !document.body.classList.contains('cbon')) return; const r = $('#cbView .rev'); if (r?._d) moveLens(r, lens); $('#cbTabs')._edge = null; tabs(stats()); });
// 예시에서는 다른 사람이 하트를 누르는 것처럼 숫자가 조금씩 올라간다. 저장하지 않는다
setInterval(() => { if (ui.bex && $('#cb') && !document.hidden && !calm && document.body.classList.contains('cbon')) { bonus += 1 + (bonus % 3 === 1); odo(stats().total + bonus); } }, 2800);

// ── 색과 밝기. 보는 사람 화면에만 적용한다
const TONES = [['mono', '흑백'], ['pastel', '파스텔'], ['ocean', '바다'], ['sage', '숲']];
function dress() {
  const b = document.body; b.dataset.tone7 = TONES.some(t => t[0] === ui.tone) ? ui.tone : 'mono'; b.dataset.dark = ui.dark ? 1 : 0;
  const k = $('#cb [data-board=theme] .ik'); if (k) k.innerHTML = ico(ui.dark ? 'sun' : 'moon');
}
function flipTheme(btn) {
  const flip = () => { ui.dark = !ui.dark; keep(UI, ui); dress(); };
  if (!document.startViewTransition || calm || document.hidden) return flip();
  const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(flip).ready.then(() => document.documentElement.animate({clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`]}, {duration: 620, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)'})).catch(() => {});
}

// ── 예시에 채울 가상 글. 두 해 동안 쌓인 모습을 보여 준다. 사람과 내용은 모두 지어낸 것이다
(() => {
  let seed = 27; const rnd = () => { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }, pick = l => l[Math.floor(rnd() * l.length)];
  const T = ['수업 나눔', '공동 지도안', '학생 캠프', '자료 개발', '학교 방문', '여름 연수', '성과 나눔', '영어 독서', '말하기 활동', '원어민 협력수업'];
  const SAY = {
    r1: [['T 일정 안내', '날짜와 장소를 확인해 주세요.'], ['T 운영 계획을 올렸어요', '바뀐 부분은 굵게 표시했어요.'], ['T 참가 학교가 정해졌어요', '함께해 주셔서 고맙습니다.'], ['T 준비 모임을 해요', '온라인으로 30분만 만나요.']],
    r2: [['T 만족도 설문', '3분이면 끝나요.'], ['T 희망 날짜 조사', '되는 날을 모두 골라 주세요.'], ['T 사전 설문', '준비에 참고할게요.']],
    r3: [['T 결과 보고서', '두 쪽 안으로 써요.'], ['T 참가 신청서', '공문으로 내 주세요.'], ['T 예산 정산 서식', '영수증은 날짜순으로 붙여요.'], ['T 활동 사진', '얼굴이 안 보이는 사진으로 부탁해요.']],
    r4: [['T 준비물은 무엇인가요?', ''], ['T 시간을 바꿀 수 있나요?', '학교 행사와 겹쳐요.'], ['T 예산은 어디까지 쓸 수 있나요?', ''], ['T 신청이 끝났나요?', '두 명 더 가고 싶어 해요.']],
    r5: [['T 자주 묻는 질문 모음', '비슷한 질문을 한곳에 모았어요.'], ['T 비용 처리 방법', '계획서에 적은 항목 안에서 써요.'], ['T 출장 처리 안내', '학교 안에서 먼저 결재받아요.']],
    r6: [['T 활동지 나눔', '고쳐 써도 괜찮아요.'], ['T 수업 자료 묶음', '학년별로 나누어 두었어요.'], ['T 참고 영상 목록', '5분 안쪽 영상만 골랐어요.'], ['T 사진 잘 찍는 법', '결과물 중심으로 찍어요.']]
  };
  const WHO7 = ['교육청_박○○', '가람초_김○○', '나래중_이○○', '가온대_최○○', '다솜초_정○○', '한빛중_윤○○', '새봄초_오○○'], ANS = ['네, 확인했어요. 고맙습니다.', '저희 학교도 함께할게요.', '계획서에 적은 대로 하시면 돼요.', '담당자와 확인하고 다시 적을게요.', '작년 자료도 함께 보면 좋아요.', '덕분에 잘 썼어요.'];
  const pad = n => String(n).padStart(2, '0'), date = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, END = new Date(2027, 9, 14, 18);
  const work = d => { const h = rnd(); if ([0, 6].includes(d.getDay()) && rnd() < .85) d.setDate(d.getDate() + (d.getDate() > 4 ? -2 : 2)); d.setHours(h < .09 ? 8 : h < .47 ? 9 + Math.floor(rnd() * 3) : h < .88 ? 13 + Math.floor(rnd() * 5) : 19 + Math.floor(rnd() * 3), Math.floor(rnd() * 60)); return d; };
  const at = (y, m, top = 28) => work(new Date(y, m, 1 + Math.floor(rnd() * top)));
  DATA.cards.forEach(x => x.old = true); DATA.comments.forEach(x => x.old = true);
  const used = new Set(), cards = [], said = [];
  const put = (y, d, room, due) => {
    let t, k = 0; do { const [a, b] = pick(SAY[room]); t = [a.replace('T', pick(T)), b]; } while (used.has(y + room + t[0]) && k++ < 40); used.add(y + room + t[0]);
    const id = 'g' + cards.length, by = ['r1', 'r2', 'r3', 'r5'].includes(room) ? rnd() < .7 ? WHO7[0] : pick(WHO7) : pick(WHO7.slice(1));
    cards.push({id, room, title: t[0], text: t[1], by, at: d.toISOString(), year: String(y), likes: Math.floor(rnd() ** 2 * 12), old: true, link: room === 'r2' ? 'https://www.pen.go.kr' : '', ...(room === 'r3' ? {due: date(due || new Date(+d + (7 + rnd() * 21) * 864e5))} : {})});
    const n = room === 'r4' ? (END - d < 4 * 864e5 && rnd() < .6 || rnd() < .03 ? 0 : 1 + Math.floor(rnd() * 2)) : Math.floor(rnd() ** 1.5 * 4);
    for (let i = 0; i < n; i++) { const w = work(new Date(+d + (1 + Math.floor(rnd() * 3)) * 864e5)); if (w < END) said.push({id: 'k' + said.length, card: id, text: pick(room === 'r4' ? ANS.slice(2, 5) : ANS), by: room === 'r4' && rnd() < .6 ? WHO7[0] : pick(WHO7), at: w.toISOString(), old: true}); }
  };
  const ROOM7 = ['r1', 'r1', 'r1', 'r2', 'r3', 'r3', 'r4', 'r4', 'r4', 'r4', 'r5', 'r5', 'r6', 'r6', 'r6'];
  [[2026, [3, 5, 6, 13, 9, 10, 12, 7, 4, 11, 9, 8]], [2027, [2, 8, 9, 17, 14, 13, 16, 10, 7, 18, 19]]].forEach(([y, l]) => l.forEach((n, p) => { for (let i = 0; i < n; i++) { const m = p - 1; put(y, at(y, m, y === 2027 && p === 10 ? 13 : 28), pick(ROOM7)); } }));
  [[9, 16], [9, 20], [9, 29], [10, 5], [10, 12], [10, 19], [10, 26], [11, 3], [11, 10]].forEach(([m, d], i) => put(2027, new Date(2027, 9, 4 + i % 9, 10 + i % 6, 20), 'r3', new Date(2027, m, d)));
  latest(cards).filter(x => new Date(x.at) < END).slice(0, 4).forEach(x => x.old = false);
  DATA.cards.push(...cards); DATA.comments.push(...said);
})();
