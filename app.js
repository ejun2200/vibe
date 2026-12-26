'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const YEAR = 2027, MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
// 원본에는 달이 아니라 대략의 시기만 있다. 달을 직접 고르기 전까지 쓰는 어림값
const WHEN = {'연초': [1, 2], '학기 시작 전': [1, 2], '학기 초': [3], '상반기': [1, 2, 3, 4, 5, 6], '학기 중': [3, 4, 5, 6, 7, 9, 10, 11, 12], '학기별': [3, 4, 5, 6, 7, 9, 10, 11, 12], '방학 중': [1, 8], '하반기': [7, 8, 9, 10, 11, 12], '연말': [12], '연중': MONTHS};
const monthsOf = x => Array.isArray(x.months) && x.months.length ? MONTHS.filter(m => x.months.map(Number).includes(m)) : WHEN[x.when] || [];
const runsOf = x => monthsOf(x).reduce((r, m) => (r.length && r.at(-1)[1] === m - 1 ? r.at(-1)[1] = m : r.push([m, m]), r), []);
const monthText = x => runsOf(x).map(([s, e]) => s === e ? s + '월' : `${s}~${e}월`).join(', ') || '달 미정';
const KINDS = ['projects', 'faqs', 'collects', 'templates', 'qnas', 'books', ...BOARD], WHO = ['학부모', '내 업무', '교직원'], KIND = {templates: '템플릿', projects: '업무', faqs: '민원', collects: '취합', cards: '글', comments: '댓글', sheets: '명단', forms: '양식', answers: '답', qnas: '질문', books: '책'};

// ── 저장: 기본 예시(data.js) 위에 공유 기록, 그 위에 내 브라우저 기록을 덮는다. 삭제는 {deleted:true}
const LS = 'archive-v1', UI = 'archive-ui2';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
// 내 프로젝트(ui.own)로 볼 때는 업무와 취합을 따로 두고, 예시나 공유 기록과 섞지 않는다
const storeOf = kind => BOARD.includes(kind) ? (ui.bex ? 'ex' : '') + kind : ui.own && ['projects', 'collects'].includes(kind) ? 'my' + kind : kind;
const blank = () => Object.fromEntries([...KINDS, 'myprojects', 'mycollects', ...BOARD.map(k => 'ex' + k)].map(k => [k, {}]));
let local = {...blank(), ...read(LS, {})};
const shared = blank();
const ui = {step: 1, owner: '', cat: '', ...read(UI, {}), bex: false};
if (!ui.wv) { ui.view = 'wall'; ui.wv = 'year'; } // 일 년이 한눈에 보이는 벽 일정표부터 연다
if (!['office', 'wall', 'collect'].includes(ui.view)) ui.view = 'wall';
if (!MONTHS.includes(ui.month)) ui.month = new Date().getMonth() + 1;
let db = null, canShare = false;

function items(kind) {
  const ex = BOARD.includes(kind) && ui.bex;
  if (storeOf(kind) !== kind && !ex) return Object.entries(local[storeOf(kind)]).map(([id, x]) => ({...x, id})).filter(x => !x.deleted);
  const m = new Map((BOARD.includes(kind) && !ex ? [] : DATA[kind] || []).map(x => [x.id, x]));
  for (const [src, mine] of ex ? [[local['ex' + kind], false]] : [[shared[kind], false], [local[kind], true]])
    for (const [id, x] of Object.entries(src)) m.set(id, {...x, id, mine});
  return [...m.values()].filter(x => !x.deleted);
}
// 주민등록번호, 휴대전화 번호, 이메일처럼 보이는 부분은 저장하기 전에 가린다. 이름은 가려내지 못한다
const PRIVATE = /\d{6}\s?-\s?[1-8]\d{6}(?!\d)|(?<!\d)01[016789][-. ]?\d{3,4}[-. ]?\d{4}(?!\d)|[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const mask = v => typeof v === 'string' && !/^https?:\/\/\S+$/.test(v) ? v.replace(PRIVATE, '○○○') : Array.isArray(v) ? v.map(mask) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, /^(id|card|who|at|room|due|date|link|form|cover|pdf|year)$/.test(k) ? x : mask(x)])) : v;
async function save(kind, rec) {
  const msg = await store1(kind, kind === 'layout' ? rec : mask(rec));
  return msg && kind !== 'layout' && JSON.stringify(mask(rec)) !== JSON.stringify(rec) ? '개인정보처럼 보이는 부분은 ○○○로 가렸어요' : msg;
}
async function store1(kind, rec) {
  const {id, mine, ...body} = rec, at = storeOf(kind);
  if (canShare && at === kind) {
    try {
      await db.doc(kind + '/' + id).set(body);
      shared[kind][id] = body; delete local[kind][id]; keep(LS, local);
      return '모두에게 보이게 저장했어요';
    } catch (e) {
      if (e.code !== 'invalid_argument') return null;
      canShare = false; status();
    }
  }
  const before = local[at][id];
  local[at][id] = body;
  if (keep(LS, local)) return at === kind ? '내 화면에만 저장했어요' : '저장했어요';
  if (before) local[at][id] = before; else delete local[at][id];
  return null;
}
function status() {
  $$('.save').forEach(p => {
    if (ui.own && p.closest('#s-example-work')) return p.textContent = '';
    if (p.closest('#s-example-board')) return p.textContent = locked() ? '' : ui.bex ? '예시에서 쓴 글은 이 브라우저에만 남아요.' : canShare === true ? '여기 쓴 글은 이 보드를 함께 쓰는 분들에게 보여요.' : canShare ? '글이 어디에 저장되는지는 저장할 때 알려 드려요.' : window.claude ? '지금은 이 브라우저에만 저장돼요. 함께 쓰려면 초대를 받거나 같은 기관 플랜이어야 해요.' : '연습용 화면이라 쓴 글은 이 브라우저에만 저장돼요.';
    p.textContent = canShare === true ? '여기서 입력한 내용은 이 페이지를 볼 수 있는 모두에게 보입니다. ' : canShare ? '내용이 어디에 저장되는지는 저장할 때 알려 드려요. ' : '여기서 입력한 내용은 지금 쓰는 브라우저에만 저장됩니다. ';
    if (KINDS.some(k => !BOARD.includes(k) && Object.keys(local[k]).length)) {
      const b = document.createElement('button'); b.className = 'btn'; b.textContent = '내 입력 지우고 처음 예시로'; b.dataset.reset = 1; p.append(b);
    }
  });
}
function boardOpen() { boardReady = true; drawBoard(); }
async function connect() {
  if (!window.claude?.use) return boardOpen();
  const [d, user] = await Promise.all([claude.use('db'), claude.use('user')]);
  if (!d) return boardOpen();
  db = d;
  const may = user ? await user.can('data.write') : null; // true, false, null(알 수 없음)
  canShare = may === false ? false : may === true ? true : 'maybe';
  status();
  KINDS.forEach(kind => db.collection(kind).onSnapshot(s => {
    shared[kind] = Object.fromEntries(s.docs.map(x => [x.id, x.data()])); if (kind === 'layout') boardReady = true; draw();
  }, () => { canShare = false; status(); boardOpen(); }));
}

// ── 화면
const color = o => DATA.people.some(p => p.id === o) ? `--c:var(--${o})` : '--c:#55617f';
const mineTag = x => x.mine ? '<span class="tag">내 화면에만</span>' : '';
const hit = (q, ...v) => q.trim().toLowerCase().split(/\s+/).every(w => v.join(' ').toLowerCase().includes(w));
const by = (sel, key, val) => $$(sel).forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === val));

// 만들어질 도구의 화면을 알려 주는 작은 그림. 글은 실습용 가상 데이터에서 가져왔다
const N = '#1d2b50', S = '#8a94ad', W = '#fff';
const box = (x, y, w, h, c, r = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const txt = (x, y, t, size = 10, c = N, w = 700) => `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" font-weight="${w}">${t}</text>`;
const svg = b => `<svg viewBox="0 0 280 220" preserveAspectRatio="xMidYMin slice">${b}</svg>`;
const ART = {
  p1: svg(['연초', '1학기', '방학', '2학기', '연말'].map((t, i) => txt(26 + i * 49, 56, t, 10, S)).join('') + [['팀 연간 계획', 0, 1, '#2b66c4'], ['영어캠프', 2, 1, '#2f7d35'], ['BE-Speak·BE-Hub', 0, 5, '#7446b0'], ['부산-상해 교류', 3, 1, '#7446b0']].map(([t, a, n, c], i) => txt(20 + Math.min(a, 3) * 49, 78 + i * 31, t, 10) + box(20 + a * 49, 84 + i * 31, n * 49 - 5, 9, c, 5)).join('')),
  p2: svg(box(18, 44, 244, 26, W, 13) + txt(34, 61, '전학', 11) + ['지각', '전학', '급식', '학폭'].map((t, i) => box(18 + i * 50, 80, 44, 19, i === 1 ? N : W, 10) + `<text x="${40 + i * 50}" y="93" text-anchor="middle" font-size="10" font-weight="700" fill="${i === 1 ? W : N}">${t}</text>`).join('') + box(18, 110, 244, 72, W, 9) + txt(30, 130, '귀국 학생 전학 서류', 12) + txt(30, 149, '재학증명서, 성적증명서 등 안내', 9.5, S, 500) + txt(30, 167, '관할 교육청 추가 서류 확인', 9.5, '#b4532f', 600)),
  p3: svg(box(10, 40, 260, 150, '#ececea', 12) + box(20, 50, 56, 36, '#161616', 7) + box(26, 57, 24, 4, '#8b8b87', 2) + box(26, 66, 18, 11, W, 2) + [1, 2, 3].map(i => box(20 + i * 61.5, 50, 56, 36, i === 1 ? W : '#d5d5d1', 7) + box(26 + i * 61.5, 57, 24, 4, '#a5a5a0', 2) + box(26 + i * 61.5, 66, 18, 11, '#161616', 2)).join('') + box(20, 93, 86, 88, '#161616', 9) + '<path d="M35 152A28 28 0 0 1 91 152" fill="none" stroke="#4a4a48" stroke-width="9" stroke-linecap="round"/><path d="M35 152A28 28 0 0 1 80 129" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>' + txt(50, 168, '83%', 13, W) + box(112, 93, 148, 88, W, 9) + [26, 32, 46, 38, 35, 42, 30, 64, 50].map((h, i) => box(121 + i * 15, 172 - h, 9, h, i === 7 ? '#161616' : '#cfcfca', 4.5)).join(''))
};

const inCard = a => a.replace('0 0 280 220', '4 36 272 156').replace(' slice', '');
function drawDrafts() {
  fan($('#fan-drafts'), DATA.prompts.map(p => ({
    tag: p.fit.length > 1 ? '모두에게' : p.fit[0], title: p.name, blurb: p.who.split('분께. ').pop(), art: p.id === 'p1' ? miniOffice() : inCard(ART[p.id]),
    buttons: `<button type="button" class="btn main" data-copy="${p.id}">프롬프트 복사</button><button type="button" class="btn" data-peek="${p.id}">내용 보기</button>`
  })), '프롬프트 초안');
}
// 세 단계 가운데 지금 단계 하나만 보여 준다
const STEPS = ['보기', '복사', '더하기'];
if (![1, 2, 3].includes(ui.step)) ui.step = 1;
function drawSteps() {
  $('#path').innerHTML = STEPS.map((t, i) => `<li><button type="button" data-go="${i + 1}" ${i + 1 === ui.step ? 'aria-current="step"' : ''}><i>${i + 1}</i>${t}</button></li>`).join('');
  $$('.step').forEach(s => s.hidden = s.id !== 'step-' + ui.step);
  $('[data-move="-1"]').hidden = ui.step === 1; $('[data-move="1"]').hidden = ui.step === 3; $('#toClaude').hidden = ui.step === 1;
}
function goStep(n) {
  ui.step = Math.max(1, Math.min(3, n)); drawSteps();
  scrollTo({top: 0, behavior: 'instant'}); $('#step-' + ui.step + ' h1').focus({preventScroll: true});
}
// 내 업무 다섯 개로 바꾸는 문장 만들기
// 만든 사이트마다 더할 기능
const SITES = [['work', '연간 업무 아카이브'], ['faq', '나만의 민원비서'], ['qna', '업무 Q&A 모음'], ['board', '우리 팀 보드']];
function drawAdds() {
  if (!DATA.adds[ui.site]) ui.site = 'work';
  $('#addSite').innerHTML = SITES.map(([k, t]) => `<button type="button" data-site="${k}" aria-pressed="${k === ui.site}">${esc(t)}</button>`).join('');
  $('#adds').innerHTML = DATA.adds[ui.site].map(([t, v], i) => `<li><div><b>${esc(t)}</b><span>${esc(v)}</span></div><button type="button" class="btn main" data-copy="a_${i}" aria-label="${esc(t)} 문장 복사">복사</button></li>`).join('');
}
const mine = read('archive-mine', []);
function mineText() {
  const l = [0, 1, 2, 3, 4].map(i => mine[i] || {}).filter(x => x.name).map(x => [x.name, x.when || '시기 미정', '팁: ' + (x.tip || '아직 없음')].join(' | '));
  return l.length ? '내 업무로 바꿀게. 아래 데이터로 교체해줘. 적지 않은 날짜는 임의로 만들지 마. 한 줄이 프로젝트 하나야. 캐릭터는 그대로 두고, 하나에 프로젝트 하나씩 맡겨줘.\n\n' + l.join('\n') : '';
}
let rows = Math.max(1, mine.reduce((n, x, i) => x?.name || x?.when || x?.tip ? i + 1 : n, 0)); // 처음에는 한 줄만 보인다
function drawMine() {
  $('[data-more-row]').hidden = rows > 4;
  $('#mine').innerHTML = [0, 1, 2, 3, 4].slice(0, rows).map(i => { const x = mine[i] || {}; const f = (k, l, p) => `<input id="m-${k}-${i}" data-mine="${i}" name="${k}" maxlength="80" value="${esc(x[k])}" aria-label="${i + 1}번째 ${l}" placeholder="${i ? l : p}">`; return `<div class="mrow"><span>${i + 1}</span>${f('name', '프로젝트 이름', '예: 학교운영위원회')}${f('when', '시기', '예: 3~7월')}${f('tip', '인수인계 팁', '인수인계 팁 (안건 양식 링크)')}</div>`; }).join('');
}

// 내 프로젝트: 이름은 3단계 빈칸과 같은 곳(archive-mine)에 둔다
const names = () => [0, 1, 2, 3, 4].map(i => mine[i]?.name || '');
function applyPeople() {
  if (ui.own && !names().some(Boolean)) ui.own = false;
  DATA.people = ui.own ? names().map((name, i) => ({id: 'ABCDE'[i], name, short: name.length > 10 ? name.slice(0, 9) + '…' : name, what: mine[i]?.what || ''})).filter(p => p.name) : EXAMPLE;
}
function setOwn(on) {
  $('#toast').hidden = true; ui.own = on; ui.wv = 'year'; ui.owner = ''; ui.co = undefined; applyPeople(); keep(UI, ui); draw();
}
function openOwn() {
  show(`<form id="form"><h2 id="dlgTitle">내 프로젝트로 시작</h2>${dropBox('own')}<p class="muted">계획서가 없다면 이름만 써도 돼요. 하나만 써도 시작할 수 있어요.</p><div class="ownrows">${names().map((n, i) => `<label>${face('ABCDE'[i])}<input name="n${i}" value="${esc(n)}" maxlength="30" aria-label="${i + 1}번째 프로젝트 이름" placeholder="${['예: 학교운영위원회', '예: 교원 연수', '예: 학부모 교육', '', ''][i]}"></label>`).join('')}</div><div class="row"><button class="btn main">시작하기</button><button type="button" class="btn" data-close>취소</button></div></form>`);
  form = {kind: 'own'};
}
function saveOwn() {
  const v = [...new FormData($('#form')).values()].map(s => s.trim());
  if (!v.some(Boolean)) return toast('프로젝트 이름을 하나 이상 써 주세요');
  v.forEach((name, i) => mine[i] = {...mine[i], name});
  if (!keep('archive-mine', mine)) return toast('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요');
  rows = Math.max(rows, v.findLastIndex(Boolean) + 1); ui.view = 'wall'; dlg.close(); drawMine(); setOwn(true);
  const p = DATA.people.find(needAsk); if (p) openAsk(p.id); else toast('프로젝트 이름을 바꿨어요');
}

function drawWork() {
  $('#own').innerHTML = ui.own ? '<p><b>내 프로젝트</b> 이 브라우저에만 저장돼요.</p><button class="btn" data-own="edit">프로젝트 이름 고치기</button><button class="btn" data-own="off">예시 보기</button>' : '<p><b>예시</b> 장학사 한 명의 가상 프로젝트예요.</p><button class="btn main" data-own="on">내 프로젝트로 시작</button>';
  by('[data-view]', 'view', ui.view);
  const q = $('#workQ').value.trim(), c = ui.view === 'collect', add = $('#addWork');
  add.dataset.add = c ? 'collects' : 'projects'; add.textContent = c ? '취합 추가' : '업무 추가';
  c ? drawCollect(q) : (ui.view !== 'wall' ? drawOffice : ui.wv === 'month' ? drawMonth : drawWall)(items('projects'), q);
}
// ── 민원 답변: 전화로 할 말과 국민신문고 답변문
const me = read('archive-me', {}); // 부서와 전화. 이 브라우저에만 둔다
const dept = () => me.dept || '○○과', phone = () => me.phone || '○○○-○○○○';
const letter = x => `안녕하십니까? ${dept()}입니다.
귀하께서 국민신문고를 통해 제출하신 민원에 대한 검토 결과를 다음과 같이 답변드립니다.

1. 귀하의 민원 내용은 '${x.gist || x.ask}'에 관한 것으로 이해됩니다.

2. 검토 의견은 다음과 같습니다.
${x.ans.split('\n').filter(s => s.trim()).map((s, i) => '  ' + ('가나다라마바사아자차카타파하'[i] || '-') + '. ' + s.trim()).join('\n')}
${x.law ? '\n3. 관련 근거: ' + x.law + '\n' : ''}
${x.law ? 4 : 3}. 답변 내용에 대한 추가 설명이 필요하시면 ${dept()}(☎ ${phone()})로 연락하여 주시기 바랍니다. 감사합니다.`;
const https = u => /^https:\/\//.test(u || '');
function drawFaq() {
  const all = items('faqs'), cats = [...new Set(all.map(x => x.cat))], q = $('#faqQ').value.trim();
  if (ui.cat && !cats.includes(ui.cat)) ui.cat = '';
  const who = x => WHO.includes(x.who) ? x.who : '내 업무';
  $('#cats').innerHTML = WHO.map(w => { const c = [...new Set(all.filter(x => who(x) === w).map(x => x.cat))]; return c.length ? `<div class="kw"><b>${w}</b><div class="row">${c.map(k => `<button class="chip" data-cat="${ui.cat === k ? '' : esc(k)}" aria-pressed="${ui.cat === k}">${esc(k)}</button>`).join('')}</div></div>` : ''; }).join('');
  const open = new Set($$('#faqs details[open]').map(d => d.dataset.id));
  const l = all.filter(x => (!ui.cat || x.cat === ui.cat) && hit(q, x.cat, x.key, x.who, x.ask, x.how, x.tel, x.ans, x.care, x.law, x.doc, x.src));
  const part = (x, k, name, text) => text ? `<section class="say"><div><h3>${name}</h3><button class="btn main" data-say="${k}" data-id="${esc(x.id)}">복사</button></div><p>${esc(text)}</p></section>` : '';
  $('#faqs').innerHTML = l.map(x => {
    const links = [...(x.links || []), ...(https(x.link) ? [['근거 열기', x.link]] : [])].filter(a => https(a[1]));
    return `<details class="card" data-id="${esc(x.id)}" ${open.has(x.id) ? 'open' : ''}><summary><span class="cat">${esc(x.cat)}</span>${esc(x.ask)}${mineTag(x)}</summary><div class="body">
    <div class="find"><h3>근거</h3><p>${esc(x.law || x.src || '아직 적은 근거가 없어요. 고치기에서 넣을 수 있어요.')}</p><div class="row">${links.map(([n, u]) => `<a class="btn" target="_blank" rel="noopener" href="${esc(u)}">${esc(n)}</a>`).join('')}${x.doc ? `<button class="btn" data-say="doc" data-id="${esc(x.id)}">공문 검색어 복사: ${esc(x.doc)}</button>` : ''}</div></div>
    <div class="says">${part(x, 'tel', '전화로 답할 때', x.tel || x.how)}${part(x, 'ans', '국민신문고 답변', x.ans && letter(x))}</div>
    ${x.care ? `<p class="care"><b>주의점</b> ${esc(x.care)}</p>` : ''}
    <div class="row"><button class="btn main" data-solve="${esc(x.id)}">처리 기록에 남기기</button><button class="btn" data-edit="faqs" data-id="${esc(x.id)}">고치기</button><button class="btn del" data-del="faqs" data-id="${esc(x.id)}">삭제</button></div></div></details>`;
  }).join('') || '<p class="empty">맞는 민원이 없어요. 아래에서 법령을 찾거나 “내 민원 추가”로 넣어 두세요.</p>';
  $('#lawQ').innerHTML = q ? `<a class="btn" target="_blank" rel="noopener" href="https://www.law.go.kr/lsSc.do?query=${encodeURIComponent(q)}">국가법령정보센터에서 “${esc(q)}” 찾기</a>` : '';
  $$('[data-me]').forEach(el => { if (el !== document.activeElement) el.value = me[el.dataset.me] || ''; });
  drawTpl(); drawLog();
}
const fill = t => String(t || '').replaceAll('{부서}', dept()).replaceAll('{전화}', phone());
function drawTpl() {
  const all = items('templates');
  $('#faq-tpl').innerHTML = '<div class="row tplbar"><button class="btn main" data-add="templates">템플릿 추가</button></div>' + [['전화', '전화로 말할 때'], ['글', '글로 답할 때']].map(([w, title]) => `<h2>${title}</h2><div class="tpls">${all.filter(x => (x.way === '글' ? '글' : '전화') === w).map(x => `<article class="say"><div><h3>${esc(x.name)}${mineTag(x)}</h3><button class="btn main" data-say="tpl" data-id="${esc(x.id)}" aria-label="${esc(x.name)} 복사">복사</button></div><p>${esc(fill(x.text))}</p><button class="fix" data-edit="templates" data-id="${esc(x.id)}" aria-label="${esc(x.name)} 고치기">고치기</button></article>`).join('') || '<p class="empty">아직 없어요.</p>'}</div>`).join('');
}
async function say(b) {
  if (b.dataset.say === 'tpl') { const t = items('templates').find(v => v.id === b.dataset.id); return toast(!await toClip(fill(t.text), b) ? COPYFAIL : /\{(부서|전화)\}/.test(t.text) && !(me.dept && me.phone) ? '복사했어요. ○○ 자리에 부서와 전화를 채워 주세요' : '복사했어요'); }
  const x = items('faqs').find(v => v.id === b.dataset.id), k = b.dataset.say;
  const ok = await toClip(k === 'tel' ? x.tel || x.how : k === 'ans' ? letter(x) : x.doc, b);
  toast(!ok ? COPYFAIL : k === 'tel' ? '전화 답변을 복사했어요' : k === 'doc' ? '복사했어요. 업무관리시스템 문서 검색에 붙여넣으세요' : me.dept && me.phone ? '답변을 복사했어요. 내용을 확인하고 붙여넣으세요' : '답변을 복사했어요. ○○ 자리에 부서와 전화를 채워 주세요');
}
function draw() { drawWork(); drawFaq(); drawQna(); drawBoard(); status(); }
function route() {
  const id = ['slides', 'example-work', 'example-faq', 'example-qna', 'example-board'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'start';
  $$('main>section').forEach(s => s.hidden = s.id !== 's-' + id);
  $$('nav a').forEach(a => a.getAttribute('href') === (id === 'slides' ? '#slides' : '#start') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.body.classList.toggle('cbon', id === 'example-board'); showSlides(id === 'slides');
  document.body.classList.toggle('qon', id === 'example-qna');
  if (id === 'example-qna') { drawQna(); spin(); } else if (reader.open) reader.close();
  if (id === 'example-board') { $('#board').innerHTML = ''; drawBoard(); }
  scrollTo({top: 0, behavior: 'instant'});
  if (location.hash === '#sheet') { ui.step = 3; drawSteps(); $('#toSheet').open = true; $('#toSheet').scrollIntoView(); } // 슬라이드에서 바로 온다
}

// ── 대화 상자
const dlg = $('#dlg');
let form = null; // 열려 있는 입력 양식 {kind, id}
const show = html => { document.body.append($('#toast')); dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };
dlg.addEventListener('close', () => { form = null; });
const closeBtn = '<button class="btn" data-close>닫기</button>';

function openProject(id) {
  const x = items('projects').find(p => p.id === id); if (!x) return;
  const link = /^https:\/\//.test(x.link) ? `<a class="btn main" target="_blank" rel="noopener" href="${esc(x.link)}">${esc(x.linkName || '자료 사이트')} 열기</a>` : '';
  show(`<h2 id="dlgTitle">${esc(x.name)}</h2><dl><dt>프로젝트</dt><dd><i class="dot" style="${color(x.owner)}"></i>${esc(projName(x.owner))}</dd><dt>시기</dt><dd>${YEAR}년 ${monthText(x)}</dd><dt>단계</dt><dd>${esc(x.stage)}</dd>${x.due ? `<dt>마감일</dt><dd>${esc(x.due)}</dd>` : ''}<dt>인수인계 팁</dt><dd>${esc(x.tip)}</dd></dl>${weekPick(x)}<div class="row">${link}<button class="btn" data-edit="projects" data-id="${esc(id)}">고치기</button><button class="btn del" data-del="projects" data-id="${esc(id)}">삭제</button>${closeBtn}</div>`);
}
const opts = (l, v) => l.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('');
function openForm(kind, id, values) {
  if (kind === 'comments') return openCard(id, values);
  if (kind === 'layout') return openLayout(values);
  if (SHEETKIND.includes(kind)) return openSheet(kind, id, values);
  if (QKIND.includes(kind)) return openQna(kind, id, values);
  const x = values || (id && kind !== 'log' && items(kind).find(p => p.id === id)) || (kind === 'projects' ? {owner: ui.owner || DATA.people[0].id, months: [ui.month]} : kind === 'collects' ? {owner: ui.owner || DATA.people[0].id, how: '공문'} : kind === 'log' ? newLog() : {cat: ui.cat, who: '내 업무', way: '전화'});
  const inp = (n, t, full, more = '') => `<label class="${full ? 'full' : ''}">${t}<input id="f-${n}" name="${n}" value="${esc(x[n])}" ${more}></label>`;
  const area = (n, t) => `<label class="full">${t}<textarea id="f-${n}" name="${n}" rows="3">${esc(x[n])}</textarea></label>`;
  const f = kind === 'projects'
    ? inp('name', '업무 이름', 1, 'required maxlength="80"') + `<label>프로젝트<select id="f-owner" name="owner">${opts(DATA.people.map(p => [p.id, p.name]), x.owner)}</select></label>` + inp('stage', '단계', 0, 'maxlength="30" placeholder="예: 계획, 운영"') + `<fieldset class="full months"><legend>${YEAR}년, 일하는 달을 모두 고르세요</legend>${MONTHS.map(m => `<label><input type="checkbox" name="months" value="${m}" ${monthsOf(x).includes(m) ? 'checked' : ''}><span>${m}월</span></label>`).join('')}</fieldset>` + inp('due', '마감일 (실제 계획이 있을 때만)', 0, 'type="date"') + area('tip', '인수인계 팁') + inp('linkName', '자료 사이트 이름') + inp('link', '자료 사이트 주소', 0, 'type="url" pattern="https://.*" placeholder="https://" title="https://로 시작하는 주소를 넣어 주세요"')
    : kind === 'cards' ? cardFields(x, inp, area)
    : kind === 'more' ? moreFields(x, inp, area) : kind === 'log' ? logFields(x, inp, area) : kind === 'collects' ? collectFields(x, inp)
    : kind === 'templates' ? inp('name', '어떤 상황인가요', 0, 'required maxlength="40" placeholder="예: 다시 전화할 때"') + `<label>방법<select id="f-way" name="way">${opts([['전화', '전화로 말할 때'], ['글', '글로 답할 때']], x.way)}</select></label>` + area('text', '문장 ({부서}, {전화}는 자동으로 채워요)')
    : inp('cat', '키워드', 0, 'required maxlength="20" placeholder="예: 듣기평가"') + `<label>누구<select id="f-who" name="who">${opts(WHO.map(w => [w, w]), x.who)}</select></label>` + inp('ask', '민원 내용 (요지만)', 1, 'required maxlength="120"') + area('tel', '전화로 답할 때') + area('ans', '국민신문고 답변 내용 (한 줄에 하나씩, 인사말은 자동)') + area('care', '주의점') + inp('law', '근거 (법령, 지침, 공문 번호)', 1, 'maxlength="160"') + inp('link', '근거 링크', 0, 'type="url" pattern="https://.*" placeholder="https://" title="https://로 시작하는 주소를 넣어 주세요"') + inp('doc', '공문 검색어', 0, 'maxlength="60"');
  show(`<form id="form"><h2 id="dlgTitle">${kind === 'log' ? '새 민원 기록' : kind === 'more' ? moreTitle(id) : KIND[kind] + (id ? ' 고치기' : ' 추가')}</h2><div class="fields">${f}</div><p class="note">${kind === 'cards' ? '다른 사람의 이름은 ○○로 적어 주세요.' : '실명, 연락처, 접수번호는 넣지 마세요.'}</p><div class="row" style="margin-top:18px"><button class="btn main">저장</button><button type="button" class="btn" data-close>취소</button>${id && ['collects', 'templates'].includes(kind) ? `<button type="button" class="btn del" data-del="${kind}" data-id="${esc(id)}">삭제</button>` : ''}</div></form>`);
  form = {kind, id};
}
const formValues = () => {
  if (form.kind === 'layout') return structuredClone(readDraft());
  if (SHEETKIND.includes(form.kind)) return sheetValues();
  if (QKIND.includes(form.kind)) return qnaValues();
  if (form.kind === 'ask') return structuredClone(ask);
  const d = new FormData($('#form')), o = Object.fromEntries([...d].map(([k, v]) => [k, v.trim()]));
  return form.kind === 'projects' ? {...o, months: d.getAll('months').map(Number), when: ''} : form.kind === 'collects' ? o : o;
};
dlg.addEventListener('submit', async e => {
  e.preventDefault();
  const {kind, id} = form, btn = e.target.querySelector('.main');
  if (kind === 'log') return saveLog();
  if (kind === 'more') return saveMore(id);
  if (kind === 'own') return saveOwn();
  if (kind === 'ask') return saveAsk();
  if (kind === 'layout') return saveLayout(btn);
  if (SHEETKIND.includes(kind)) return saveSheet(btn);
  if (QKIND.includes(kind)) return saveQna(btn);
  if (['cards', 'comments'].includes(kind)) return saveBoard(btn);
  const vals = formValues();
  if (vals.months && !vals.months.length) return toast('일하는 달을 하나 이상 골라 주세요');
  const old = {...(id && items(kind).find(x => x.id === id))};
  if (kind === 'collects') {
    Object.assign(vals, withPlaces({got: old.got, list: old.list}, vals.places)); delete vals.places;
    if (!vals.all) return toast('받을 곳 이름이나 수를 적어 주세요');
  }
  btn.disabled = true; btn.textContent = '저장 중';
  if (old.gist && old.ask !== vals.ask) old.gist = ''; // 질문을 고치면 답변문의 요지도 새 질문을 쓴다
  const msg = await save(kind, {...old, ...vals, id: id || (vals.id = 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6))});
  if (msg) { if (kind === 'collects') ui.co = id || vals.id; keep(UI, ui); dlg.close(); draw(); toast(msg); }
  else { btn.disabled = false; btn.textContent = '저장'; toast('저장하지 못했어요. 잠시 뒤 다시 눌러 주세요'); }
});
async function remove(kind, id) {
  const old = items(kind).find(x => x.id === id); if (!old) return;
  const ok = await save(kind, {id, deleted: true});
  if (dlg.open) dlg.close();
  draw();
  if (kind === 'comments') openCard(old.card);
  toast(ok ? '삭제했어요' : '삭제하지 못했어요. 잠시 뒤 다시 눌러 주세요', ok && (async () => { await save(kind, old); draw(); if (kind === 'comments' && dlg.open) openCard(old.card); toast('되돌렸어요'); }));
}
function openPrompt(id) {
  const p = DATA.prompts.find(x => x.id === id);
  const data = (p.text.split(/\[(?:가상|예시) 데이터\][^\n]*\n/)[1] || '').split('\n\n')[0].split('\n').map(l => l.split('|').map(c => c.trim()));
  show(`<h2 id="dlgTitle">${esc(p.name)}</h2><h3 style="margin-top:18px">들어 있는 데이터</h3><div class="scroll"><table>${data.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div><h3 style="margin-top:20px">복사되는 프롬프트 전체</h3><pre tabindex="0">${esc(p.text)}</pre><div class="row" style="margin-top:16px"><button class="btn main" data-copy="${p.id}">프롬프트 복사</button>${closeBtn}</div>`);
}

let toastT;
function toast(t, undo) {
  const el = $('#toast'); el.textContent = t; el.hidden = false;
  if (undo) { const b = document.createElement('button'); b.textContent = '되돌리기'; b.onclick = undo; el.append(b); }
  (dlg.open ? dlg : document.body).append(el); // 대화 상자가 열려 있으면 그 위에 보이게
  clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, undo ? 8000 : 3000);
}
dlg.addEventListener('close', () => document.body.append($('#toast')));
const COPYFAIL = '복사가 막혔어요. 내용을 직접 선택해 복사해 주세요';
async function toClip(text, btn) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = document.createElement('textarea'); t.value = text; btn.after(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok;
  }
}
async function copy(btn) {
  const k = btn.dataset.copy; let text = k === 'mine' ? mineText() : k === 'tidy' ? DATA.tidy : k === 'gas' ? GAS : k === 'gashtml' ? GAS_HTML : k === 'gasask' ? GAS_ASK : k === 'buddy' ? '지금 만든 화면에 우리 캐릭터를 넣어줘.\n\n' + BUDDY_ASK : k.startsWith('a_') ? DATA.adds[ui.site][+k.slice(2)][1] + '\n지금 있는 기능과 내 기록은 그대로 두고 이것만 더해줘. 파일을 통째로 다시 쓰지 말고 고칠 곳만 바꿔줘.' : DATA.prompts.find(p => p.id === k).text;
  if (!text) return toast('업무 이름을 하나 이상 적어 주세요');
  const my = k === 'p1' ? names().map((n, i) => n && n + (mine[i].what ? ` (${mine[i].what})` : '')).filter(Boolean) : [];
  if (my.length) text = text.replace('\n\n[캐릭터]', () => '\n\n[내 프로젝트] 1번은 묻지 말고, 처음 화면의 이름 쓰는 칸에 이대로 미리 채워줘\n' + my.map((n, i) => i + 1 + '. ' + n).join('\n') + '\n\n[캐릭터]');
  toast(await toClip(text, btn) ? (my.length ? '내 프로젝트 이름까지 넣어 복사했어요. ' : '복사했어요. ') + (k === 'gas' ? 'Apps Script의 Code.gs에 붙여넣으세요' : k === 'gashtml' ? 'Apps Script의 index에 붙여넣으세요' : k === 'gasask' ? '1차 실습에서 쓰던 클로드 대화창에 붙여넣으세요' : '클로드 대화창에 붙여넣으세요') : COPYFAIL);
}

// ── 연결
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (e.target === dlg && !form) return dlg.close();
  if (!b) return;
  const d = b.dataset;
  if (d.site) { ui.site = d.site; keep(UI, ui); drawAdds(); $(`[data-site="${d.site}"]`).focus(); }
  else if (d.go) goStep(+d.go);
  else if (d.move) goStep(ui.step + +d.move);
  else if ('moreRow' in d) { rows = Math.min(5, rows + 1); drawMine(); $('#m-name-' + (rows - 1)).focus(); }
  else if (d.wv) { ui.wv = d.wv; if (d.wm) ui.month = +d.wm; drawWork(); $(`#work ${d.to ? `[data-to="${d.to}"]:not(:disabled)` : `.wvs [data-wv="${d.wv}"]`}`)?.focus({preventScroll: true}); }
  else if (d.wk) setWeek(d.wk, +d.w);
  else if (d.month) { ui.month = +d.month; drawWork(); $(`[data-month="${d.month}"]`).focus({preventScroll: true}); }
  else if (d.own) { if (d.own === 'off') setOwn(false); else if (d.own === 'on' && names().some(Boolean)) setOwn(true); else openOwn(); }
  else if (d.kind || d.cell || d.dropjob || 'morejob' in d || 'claude' in d) askClick(d);
  else if (d.ask) openAsk(d.ask);
  else if (d.view) { ui.view = d.view; if (d.at) ui.co = d.at; drawWork(); if (b.closest('#work')) scrollTo(0, 0); }
  else if ('co' in d) { ui.co = ui.co === d.co ? '' : d.co; drawWork(); $(`.btn[data-co="${d.co}"]`)?.focus({preventScroll: true}); }
  else if (d.mark) markPlace(d.id, +d.mark);
  else if (d.names) addNames(d.names);
  else if (d.left) copyLeft(d.left, b);
  else if ('owner' in d) { ui.owner = d.owner; drawWork(); }
  else if ('cat' in d) { ui.cat = d.cat; drawFaq(); }
  else if (d.open) openProject(d.open);
  else if (d.add === 'projects' && ui.own) openAsk(ui.owner || (DATA.people.find(needAsk) || DATA.people[0]).id);
  else if (d.add) openForm(d.add, '', d.room ? {room: d.room} : undefined);
  else if (d.card) openCard(d.card);
  else if (d.heart) heart(d.heart);
  else if (d.lay) editLayout(d);
  else if (d.board) boardAction(d.board);
  else if (d.year) { ui.byear = d.year; drawBoard(); $(`[data-year="${d.year}"]`).focus({preventScroll: true}); }
  else if ('news' in d) openNews();
  else if ('readall' in d) { see(...news().map(x => x.id)); drawBoard(); dlg.close(); toast('모두 읽음으로 바꿨어요'); }
  else if (d.edit) openForm(d.edit, d.id);
  else if (d.del) remove(d.del, d.id);
  else if (d.say) say(b);
  else if (d.solve) { const x = items('faqs').find(v => v.id === d.solve); openForm('log', '', newLog(x)); }
  else if (d.log) logAction(d);
  else if (d.faq) { ui.faq = d.faq; drawFaq(); }
  else if (d.peek) openPrompt(d.peek);
  else if (d.copy) copy(b);
  else if (d.reset) { const old = local; local = {...blank(), ...Object.fromEntries(Object.entries(old).filter(([k]) => /^(my|ex)/.test(k) || BOARD.includes(k)))}; keep(LS, local); draw(); toast('처음 예시로 되돌렸어요', () => { local = old; keep(LS, local); draw(); toast('내 입력을 되살렸어요'); }); }
  else if ('close' in d) dlg.close();
  keep(UI, ui);
});
$('#workQ').addEventListener('input', drawWork);
$('#work').addEventListener('change', e => { if (e.target.dataset.num) setCount(e.target); });
dlg.addEventListener('input', e => { if (form?.kind === 'ask') askInput(e.target); });
$('#faqQ').addEventListener('input', drawFaq);
document.addEventListener('input', e => { if (e.target.id === 'boardQ') drawBoard(); });
$('#board').addEventListener('input', showName);
$('#board').addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'gate') enter(e.target); });
dlg.addEventListener('change', e => { if (e.target.dataset.plan) return takePlans(e.target); if (e.target.id === 'f-room') openForm('cards', form.id, formValues()); }); // 칸마다 쓰는 칸이 다르다
$('#me').addEventListener('input', e => { me[e.target.dataset.me] = e.target.value.trim(); keep('archive-me', me); drawFaq(); });
addEventListener('hashchange', route);
$('#mine').addEventListener('input', e => { const i = +e.target.dataset.mine; mine[i] = {...mine[i], [e.target.name]: e.target.value.trim()}; keep('archive-mine', mine); });
const wide = a => a.replace('0 0 280 220', '-40 32 360 168').replace(' slice', '');
$('#ex-work').insertAdjacentHTML('afterbegin', miniOffice()); $('#ex-faq').insertAdjacentHTML('afterbegin', wide(ART.p2)); $('#ex-board').insertAdjacentHTML('afterbegin', wide(ART.p3));
ART.p4 = `<svg viewBox="-40 32 360 168"><image href="books/shelf.webp" x="-40" y="32" width="360" height="168" preserveAspectRatio="xMidYMid slice"/></svg>`;
$('#ex-qna').insertAdjacentHTML('afterbegin', ART.p4);
$('#tidy').textContent = DATA.tidy;
applyPeople(); drawMine(); drawSteps(); drawDrafts(); drawAdds();
// 슬라이드가 같은 사이트 안에 있으면(slides/) 이 화면에서 바로 넘겨 본다. 따로 있으면 링크로 연다
const SLIDES_HERE = !/^https:/.test(SLIDES_URL);
$('#slide').innerHTML = `<div class="shead"><h2>발표 슬라이드</h2><a class="btn main" target="_blank" rel="noopener" href="${esc(SLIDES_URL)}">${SLIDES_HERE ? '크게 보기' : '슬라이드 열기'}</a></div>` + (SLIDES_HERE ? '<div class="sbox"></div>' : '<p class="muted">새 탭에서 열려요. 방향키나 클릭으로 넘겨 보세요.</p>');
// 인트로 영상 소리가 다른 화면에서 나지 않게, 이 칸을 열 때만 불러온다
function showSlides(on) {
  const b = $('.sbox'); if (!b || on === !!b.firstChild) return;
  if (!on) return b.replaceChildren();
  const f = document.createElement('iframe'); f.src = SLIDES_URL; f.title = '발표 슬라이드'; f.allow = 'autoplay; fullscreen; clipboard-write'; f.onload = () => f.contentWindow.focus(); b.append(f);
}
draw(); route(); connect().catch(boardOpen);

// 새 버전이 게시되어도 쓰던 양식은 되살린다
const hot = window.claude?.hot;
hot?.snapshot?.(() => form ? {...form, values: formValues()} : {});
const back = s => { if (s?.kind === 'ask') { ask = s.values; openAsk(ask.id, true); } else if (s?.kind === 'own') openOwn(); else if (s?.kind) openForm(s.kind, s.id, s.values); };
hot?.ready ? hot.ready(back) : back(hot?.data);
