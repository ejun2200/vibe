/* 우리 팀 보드: 소속교_이름과 비밀번호로 들어와, 연도마다 글을 쌓는다.
   layout/main 에 보드 이름과 칸, cards 에 글(year로 연도 구분), comments 에 댓글, hearts 에 하트를 한 건씩 둔다. sheets, forms, answers 는 forms.js 를 본다.
   그래서 여럿이 동시에 써도 서로 덮어쓰지 않는다. "예시 보기"(ui.bex)는 ex로 시작하는 곳에 따로 둔다. */
const BOARD = ['layout', 'cards', 'comments', 'hearts', 'sheets', 'forms', 'answers'];
const TYPES = [['post', '글'], ['qr', '설문 QR'], ['due', '마감일'], ['ask', '질문']];
const HINT = {post: '알리고 싶은 내용이나 링크를 올려요', qr: '설문 주소를 넣으면 QR이 나와요', due: '마감일과 서식 링크를 함께 올려요', ask: '궁금한 것을 묻고 댓글로 답해요'};
const ROOMS = [['r1', '교육청 전달사항', 'post'], ['r2', '설문조사 QR', 'qr'], ['r3', '제출 마감일과 서식', 'due'], ['r4', '질문', 'ask'], ['r5', '답변', 'post'], ['r6', '도움자료', 'post']].map(([id, name, type], i) => ({id, name, type, color: i}));
const ROOMHINT = {r1: '교육청에서 온 소식을 올려요', r5: '자주 묻는 것의 답을 모아 둬요', r6: '도움이 되는 자료와 링크를 올려요'};
const store = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const ME = store('archive-id', '') || 'v' + Math.random().toString(36).slice(2, 12);
let seen = store('archive-seen2', ['x1', 'x2', 'x4', 'x5', 'x6', 'x7', 'x9', 'x10', 'x11', 'x12', 'y1', 'y2', 'y4']), boardReady = false, draft = null;
const see = (...ids) => { seen = [...new Set([...seen, ...ids])]; keep('archive-seen2', seen); };
const isNew = x => !x.old && !seen.includes(x.id);
const layout = () => { const l = items('layout').find(x => x.id === 'main') || {}; return {title: '우리 팀 보드', intro: '', ...l, rooms: Array.isArray(l.rooms) && l.rooms.length ? l.rooms : ROOMS}; };
const roomOf = id => layout().rooms.find(r => r.id === id);
const newId = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const when = at => { const d = new Date(at), n = new Date(); return isNaN(d) ? '' : d.toDateString() === n.toDateString() ? '오늘' : `${d.getMonth() + 1}월 ${d.getDate()}일`; };
const latest = l => [...l].sort((a, b) => String(b.at).localeCompare(String(a.at)));
const talk = id => latest(items('comments').filter(c => c.card === id)).reverse();
const hearts = id => items('hearts').filter(h => h.card === id);
const who = x => `<b class="role">${esc(x.by || '이름 없음')}</b> · ${when(x.at)}`;
// 12월에 쓰는 글은 다음 해 일을 준비하는 글로 본다
const workYear = d => String(d.getFullYear() + (d.getMonth() === 11 ? 1 : 0)), NOW = workYear(new Date());
const yearOf = x => /^\d{4}$/.test(x.year) ? x.year : isNaN(new Date(x.at)) ? NOW : workYear(new Date(x.at));
// 예시는 글이 쌓인 모습을 보여 주려고 2027년 10월로 둔다
const today = () => { const d = new Date(); if (ui.bex) d.setFullYear(2027, 9, 14); return d; }, nowYear = () => ui.bex ? '2027' : NOW;
const leftOf = due => dayLeft(due) - (ui.bex ? dayLeft('2027-10-14') : 0), likes = x => hearts(x.id).length + (x.likes || 0);
const years = () => [...new Set([NOW, String(NOW - 1), ...items('cards').map(yearOf)])].sort().reverse();
const yearNow = () => ui.byear === 'all' || years().includes(ui.byear) ? ui.byear : nowYear();
const fresh = on => on ? '<i class="new">새 글</i>' : '';

// ── 비밀번호: 글자 그대로 두지 않고, 되돌릴 수 없게 바꾼 값만 저장한다
async function seal(pass, salt) {
  const e = new TextEncoder(), key = await crypto.subtle.importKey('raw', e.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return [...new Uint8Array(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: e.encode(salt), iterations: 200000}, key, 256))].map(b => b.toString(16).padStart(2, '0')).join('');
}
// 처음 비밀번호는 0000. "보드 꾸미기"에서 바꾸면 그때부터 바꾼 값으로만 열린다
const FIRST = '0000', keyNow = () => layout().pass || 'first';
const locked = () => !ui.bex && (!ui.by || store('archive-key', '') !== keyNow());
let door = false; // "입장하기"를 눌렀는지
const gate = () => !boardReady ? '<p class="empty">보드를 불러오고 있어요.</p>' : `<form class="gate" id="gate"><a class="gback" href="#start">← 돌아가기</a><svg viewBox="0 0 32 42" width="96" height="126" shape-rendering="crispEdges" style="--tie:#2b66c4" aria-hidden="true"><use href="#buddy-calm"/></svg>${door
  ? `<h1>${esc(layout().title)}</h1><div class="two"><label>소속교<input name="school" maxlength="12" required placeholder="예: 가람초" value="${esc(ui.school)}"></label><label>이름<input name="nick" maxlength="10" required placeholder="예: 김하늘" value="${esc(ui.nick)}"></label></div>
  <p class="muted" id="asName"></p><label>비밀번호<input name="pass" type="password" maxlength="40" required autocomplete="off"></label><button class="btn main">들어가기</button>`
  : `<h1>${esc(layout().title)}</h1><p class="muted">${esc(layout().intro) || '해마다 함께 쌓는 우리 게시판'}</p><button type="button" class="btn main" data-board="door">입장하기</button><button type="button" class="link" data-board="ex">예시 보기</button>`}</form>`;
const asName = f => [f.school, f.nick].map(i => i.value.trim().replace(/[\s_]+/g, '')).join('_');
function showName() { const f = $('#gate'); if (f?.school) $('#asName').textContent = f.school.value.trim() && f.nick.value.trim() ? asName(f) + ' 으로 들어가요' : '글에 소속교_이름으로 표시돼요'; }
async function enter(f) {
  if (!f.school) return boardAction('door');
  const l = layout(), btn = f.querySelector('.main'), pass = f.pass.value.trim(), name = asName(f);
  if (/^_|_$/.test(name)) return toast('소속교와 이름을 적어 주세요');
  btn.disabled = true;
  try {
    if (l.pass ? await seal(pass, l.salt) !== l.pass : pass !== FIRST) { f.pass.value = ''; f.pass.focus(); return toast('비밀번호가 달라요'); }
    ui.by = name; [ui.school, ui.nick] = name.split('_'); door = false; ui.bview = items('cards').length ? 'dash' : 'deck';
    keep('archive-key', keyNow()); keep(UI, ui); drawBoard(); status(); scrollTo({top: 0, behavior: 'instant'});
  } catch { toast('이 브라우저에서는 비밀번호를 확인할 수 없어요'); } finally { btn.disabled = false; }
}

// ── 화면
function news() {
  const card = id => items('cards').find(x => x.id === id);
  return latest([...items('cards').filter(x => isNew(x) && roomOf(x.room)).map(x => ({...x, card: x.id, say: roomOf(x.room).name})), ...items('comments').filter(c => isNew(c) && card(c.card)).map(c => ({...c, title: card(c.card).title, say: '새 댓글'}))]);
}
const dueTag = x => { if (!/^\d{4}-\d\d-\d\d$/.test(x.due)) return ''; const n = leftOf(x.due); return `<span class="dday${n < 0 ? ' past' : n <= 7 ? ' soon' : ''}"><b>${n < 0 ? '마감' : n ? 'D-' + n : '오늘'}</b> ${dueText(x.due)}까지</span>`; };
function drawBoard() {
  if ($('#s-example-board').hidden) return;
  dress();
  if (!locked()) { delete $('#board').dataset.k; return paintBoard(); }
  const l = layout(), k = [boardReady, door, l.pass, l.title].join();
  if ($('#board').dataset.k !== k || !$('#gate')) { $('#board').innerHTML = gate(); $('#board').dataset.k = k; showName(); }
}
function openNews() {
  const l = news();
  show(`<h2 id="dlgTitle">새 소식</h2>${l.length ? `<div class="newslist">${l.map(x => `<button data-card="${esc(x.card)}"><small>${esc(x.say)} · ${esc(x.by)} · ${when(x.at)}</small><b>${esc(x.title)}</b></button>`).join('')}</div>` : '<p class="empty">모두 읽었어요.</p>'}<div class="row">${l.length ? '<button class="btn main" data-readall>모두 읽음</button>' : ''}${closeBtn}</div>`);
}
function cardFields(x, inp, area) {
  const l = layout(), r = roomOf(x.room) || l.rooms[0], t = r.type, link = 'type="url" maxlength="600" pattern="https://.*" placeholder="https://" title="https://로 시작하는 주소를 넣어 주세요"';
  return `<label class="full">어느 칸에<select id="f-room" name="room">${opts(l.rooms.map(v => [v.id, v.name]), r.id)}</select></label>` + inp('title', t === 'ask' ? '무엇이 궁금한가요?' : t === 'qr' ? '설문 이름' : t === 'due' ? '제출할 것' : '제목', 1, 'required maxlength="100"')
    + (t === 'due' ? inp('due', '마감일', 0, 'type="date" required') : '') + (t === 'ask' ? '' : inp('link', t === 'qr' ? '설문 주소 (QR로 바꿔 드려요)' : t === 'due' ? '서식 링크' : '링크', t !== 'due', link + (t === 'qr' ? ' required' : ''))) + area('text', t === 'due' ? '내는 방법' : '내용');
}
function openCard(id, values) {
  const x = items('cards').find(p => p.id === id); if (!x) return;
  const c = talk(id), r = roomOf(x.room) || ROOMS[0]; see(id, ...c.map(v => v.id)); drawBoard();
  show(`<p class="from">${yearOf(x)}년 · ${who(x)}</p><h2 id="dlgTitle">${esc(x.title)}</h2>${r.type === 'due' ? dueTag(x) : ''}<p class="long">${esc(x.text)}</p>${r.type === 'qr' && https(x.link) ? `<div class="bigqr">${qrSvg(x.link)}</div>` : ''}
  <div class="row">${https(x.link) ? `<a class="btn main" target="_blank" rel="noopener" href="${esc(x.link)}">바로 열기</a>` : ''}<button class="btn" data-edit="cards" data-id="${esc(id)}">고치기</button><button class="btn del" data-del="cards" data-id="${esc(id)}">삭제</button>${closeBtn}</div>
  <div class="thread"><h3>${r.type === 'ask' ? '답변' : '댓글'} ${c.length}</h3>${c.map(v => `<div class="msg"><div><small>${who(v)}</small><p>${esc(v.text)}</p></div><button class="fix" data-del="comments" data-id="${esc(v.id)}" aria-label="이 댓글 삭제">삭제</button></div>`).join('')}</div>
  <form id="form"><div class="fields"><label class="full">${r.type === 'ask' ? '답변 쓰기' : '댓글 쓰기'}<textarea id="f-text" name="text" rows="2" maxlength="1000" required>${esc(values?.text)}</textarea></label></div><div class="row"><button class="btn main">남기기</button></div></form>`);
  form = {kind: 'comments', id};
}
async function saveBoard(btn) {
  const {kind, id} = form, v = formValues(), by = ui.bex ? '예시_나' : ui.by, type = kind === 'cards' && roomOf(v.room)?.type;
  if (!(v.text || v.title)) return toast('빈칸을 채워 주세요');
  btn.disabled = true;
  const old = kind === 'cards' && id ? items(kind).find(x => x.id === id) : null, nid = old ? id : newId();
  see(nid); // 내가 쓴 글은 새 소식에 넣지 않는다
  const msg = await save(kind, {at: today().toISOString(), by, ...(kind === 'cards' ? {year: yearNow() === 'all' ? nowYear() : yearNow()} : {}), ...old, ...v, ...(kind === 'comments' ? {card: id} : {}), id: nid});
  btn.disabled = false;
  if (!msg) return toast('저장하지 못했어요. 잠시 뒤 다시 눌러 주세요');
  draw(); kind === 'comments' ? openCard(id) : dlg.close();
  toast(type === 'qr' && !qrSvg(v.link) ? '저장했어요. 주소가 너무 길어 QR은 만들지 못했어요' : msg);
}
async function heart(id) {
  const hid = id + '-' + ME, on = items('hearts').some(h => h.id === hid);
  keep('archive-id', ME);
  if (!await save('hearts', on ? {id: hid, deleted: true} : {id: hid, card: id, who: ME})) return toast('저장하지 못했어요');
  drawBoard(); $(`[data-heart="${CSS.escape(id)}"]`)?.focus({preventScroll: true});
}

// ── 보드 꾸미기: 이름, 소개, 칸 이름과 종류, 색, 순서
function readDraft() {
  if ($('#layoutRows')) { const f = new FormData($('#form')); draft.title = f.get('title').trim(); draft.intro = f.get('intro').trim(); draft.rooms = draft.rooms.map((r, i) => ({...r, name: f.get('n' + i).trim(), type: f.get('t' + i)})); }
  return draft;
}
function openLayout(values) {
  draft = values || draft || structuredClone((({title, intro, rooms}) => ({title, intro, rooms}))(layout()));
  const last = draft.rooms.length - 1;
  show(`<form id="form"><h2 id="dlgTitle">보드 꾸미기</h2><div class="fields"><label class="full">보드 이름<input name="title" value="${esc(draft.title)}" maxlength="40" required></label><label class="full">한 줄 소개<input name="intro" value="${esc(draft.intro)}" maxlength="80" placeholder="예: 매달 셋째 주에 만나요"></label></div>
  <h3>칸</h3><div id="layoutRows">${draft.rooms.map((r, i) => `<div class="lrow"><input name="n${i}" value="${esc(r.name)}" maxlength="20" required aria-label="${i + 1}번째 칸 이름"><select name="t${i}" aria-label="${i + 1}번째 칸 종류">${opts(TYPES, r.type)}</select><button type="button" class="btn" data-lay="up" data-i="${i}" ${i ? '' : 'disabled'} aria-label="위로">↑</button><button type="button" class="btn" data-lay="down" data-i="${i}" ${i < last ? '' : 'disabled'} aria-label="아래로">↓</button><button type="button" class="btn del" data-lay="del" data-i="${i}" aria-label="${esc(r.name)} 칸 빼기">✕</button></div>`).join('')}</div>
  <button type="button" class="btn" data-lay="add">＋ 칸 추가</button><div class="fields"><label class="full">새 비밀번호 (처음은 0000, 바꿀 때만 적어요)<input name="pass" type="password" minlength="4" maxlength="40" autocomplete="off"></label></div><div class="row"><button class="btn main">저장</button><button type="button" class="btn" data-close>취소</button></div></form>`);
  form = {kind: 'layout'};
}
function editLayout(d) {
  readDraft(); const i = +d.i, l = draft.rooms;
  if (d.lay === 'add') { if (l.length > 11) return toast('칸은 열두 개까지 만들 수 있어요'); l.push({id: newId(), name: '', type: 'post', color: [0, 1, 2, 3, 4, 5].sort((a, b) => l.filter(r => r.color === a).length - l.filter(r => r.color === b).length)[0]}); }
  else if (d.lay === 'del') { const n = items('cards').filter(x => x.room === l[i].id).length; if (n) return toast(`이 칸에 글이 ${n}개 있어요. 먼저 옮기거나 지워 주세요`); if (l.length === 1) return toast('칸은 하나 이상 있어야 해요'); l.splice(i, 1); }
  else { const j = i + (d.lay === 'up' ? -1 : 1); [l[i], l[j]] = [l[j], l[i]]; }
  openLayout(draft); if (d.lay === 'add') $(`[name=n${l.length - 1}]`).focus();
}
async function saveLayout(btn) {
  const pass = new FormData($('#form')).get('pass').trim(), {id, mine, ...old} = layout();
  btn.disabled = true;
  const next = {...old, ...readDraft(), id: 'main'};
  try { if (pass) { next.salt = newId(); next.pass = await seal(pass, next.salt); } } catch { btn.disabled = false; return toast('비밀번호를 바꾸지 못했어요'); }
  const msg = await save('layout', next); btn.disabled = false;
  if (!msg) return toast('저장하지 못했어요. 잠시 뒤 다시 눌러 주세요');
  if (pass) keep('archive-key', next.pass);
  dlg.close(); draw(); toast(pass ? '저장했어요. 새 비밀번호를 함께 쓰는 분들께 알려 주세요' : msg);
}
function boardAction(k) {
  if (k === 'home') { ui.bex = false; location.hash = '#start'; return; }
  if (k === 'theme') return flipTheme($('#cb [data-board=theme]'));
  if (k === 'tone') { const n = TONES[(TONES.findIndex(t => t[0] === ui.tone) + 1 || 1) % TONES.length]; ui.tone = n[0]; keep(UI, ui); dress(); return toast('색: ' + n[1]); }
  if (VIEWS[k]) { ui.bview = k; keep(UI, ui); drawBoard(); $(`#cbTabs [data-board=${k}]`)?.focus({preventScroll: true}); return scrollTo({top: 0, behavior: calm ? 'instant' : 'smooth'}); }
  if (k === 'edit') { draft = null; return openLayout(); }
  if (k === 'lock') { try { localStorage.removeItem('archive-key'); } catch {} }
  else if (k !== 'door') { ui.bex = k === 'ex'; ui.byear = ''; if (ui.bex) ui.bview = 'dash'; }
  $('#board').innerHTML = '';
  door = k === 'door';
  keep(UI, ui); drawBoard(); status(); scrollTo({top: 0, behavior: 'instant'});
  if (door) { const f = $('#gate'); (f.school.value ? f.nick.value ? f.pass : f.nick : f.school).focus(); }
}
