/* 새 프로젝트에 "어떤 일인가요?"를 묻는 창. 고르면 할 일이 줄로 나오고, 달을 눌러 칠하면 그대로 벽 일정표가 된다. 달은 미리 정하지 않는다.
   계획서 파일을 올리면 plan.js가 할 일과 시기를 찾아 줄을 채운다. */
const JOBS = {
  '행사·캠프': ['운영 계획 세우기', '참가 신청 받기', '행사 열기', '결과 정리하기'],
  '연수': ['연수 계획 세우기', '강사 섭외하기', '연수 열기', '만족도 정리하기'],
  '공모·심사': ['공모 계획 세우기', '신청서 받기', '심사하기', '결과 알리기'],
  '평가': ['평가 계획 세우기', '학교에 안내하기', '평가 실시하기', '결과 정리하기'],
  '국제교류': ['교류 일정 정하기', '참가 학교 모으기', '교류 활동하기', '보고서 쓰기'],
  '자료 개발': ['개발 계획 세우기', '집필하기', '검토하기', '학교에 나누기']
};
const slot = id => 'ABCDE'.indexOf(id);
const jobsOf = id => items('projects').filter(x => x.owner === id);
const needAsk = p => ui.own && !jobsOf(p.id).length;
let ask = null; // {id, what, rows: [{id, name, months, hint}], gone: []}
function openAsk(id, keepDraft) {
  const p = DATA.people.find(v => v.id === id) || DATA.people[0];
  if (!keepDraft) {
    const rows = jobsOf(p.id).map(x => ({id: x.id, name: x.name, months: monthsOf(x), weeks: x.weeks || {}}));
    ask = {id: p.id, what: mine[slot(p.id)]?.what || '', rows, gone: []};
  }
  const rest = DATA.people.filter(v => v.id !== p.id && needAsk(v));
  show(`<form id="form" class="ask" style="${color(p.id)}"><div class="askq">${face(p.id)}<h2 id="dlgTitle"><small>${esc(p.name)}</small>어떤 일인가요?</h2></div>
  ${ask.src ? `<div class="got" role="status"><p><b>${esc(ask.src.name)}</b>${ask.src.n ? `할 일 ${ask.src.n}개를 찾았어요. 다른 곳만 고쳐 주세요.` : '날짜가 적힌 할 일을 찾지 못했어요.'}</p><div class="row"><button type="button" class="btn${ask.src.n ? '' : ' main'}" data-claude ${sampler ? '' : 'hidden'}>클로드로 다시 찾기</button><label class="btn">다른 파일<input type="file" data-plan="ask" accept="${PLAN_TYPES}"></label></div>${sampler ? '<small>“클로드로 다시 찾기”를 누를 때만 계획서 글이 클로드로 전송돼요.</small>' : ''}</div>` : dropBox('ask')}
  <h3>${ask.rows.length ? '어떤 일' : '계획서가 없다면'}</h3>
  <div class="row kinds">${Object.keys(JOBS).map(k => `<button type="button" class="chip" data-kind="${k}" aria-pressed="${ask.what === k}">${k}</button>`).join('')}${ask.rows.length ? '' : '<button type="button" class="chip" data-morejob>직접 쓰기</button>'}</div>
  ${ask.rows.length ? `<input class="search" id="askWhat" maxlength="30" value="${esc(ask.what)}" placeholder="한 줄로 써도 돼요. 예: 원어민 교사 지원" aria-label="어떤 일인지 한 줄로">
  <h3>언제 하나요? <small>달을 눌러 칠해 주세요</small></h3>
  <div class="paint">${ask.rows.map((r, i) => `<div class="jr"><input class="search" data-job="${i}" maxlength="80" value="${esc(r.name)}" placeholder="할 일" aria-label="${i + 1}번째 할 일"><button type="button" class="px" data-dropjob="${i}" aria-label="${i + 1}번째 줄 빼기">×</button><div>${MONTHS.map(m => `<button type="button" data-cell="${i}" data-m="${m}" aria-pressed="${r.months.includes(m)}" aria-label="${m}월">${m}</button>`).join('')}</div></div>`).join('')}</div>
  <button type="button" class="btn" data-morejob>할 일 한 줄 더</button>` : ''}
  <div class="row askend"><button class="btn main">${rest.length ? '저장하고 다음 프로젝트' : '저장하고 일정표 보기'}</button><button type="button" class="btn" data-close>나중에</button></div></form>`);
  form = {kind: 'ask', id: p.id};
}
function askClick(d) {
  if ('claude' in d) return byClaude();
  if (d.kind) {
    ask.what = d.kind;
    const kept = ask.rows.filter(r => r.id || r.months.length || r.name && !r.hint);
    ask.rows = [...kept, ...JOBS[d.kind].filter(n => !kept.some(r => r.name === n)).map(name => ({name, months: [], hint: true}))];
  } else if (d.cell) {
    const r = ask.rows[+d.cell], m = +d.m;
    r.months = MONTHS.filter(v => (v === m) !== r.months.includes(v));
    return $(`[data-cell="${d.cell}"][data-m="${m}"]`).setAttribute('aria-pressed', r.months.includes(m));
  } else if (d.dropjob) {
    const [r] = ask.rows.splice(+d.dropjob, 1); if (r.id) ask.gone.push(r.id);
  } else ask.rows.push({name: '', months: []});
  const top = dlg.scrollTop; openAsk(ask.id, true); dlg.scrollTop = top;
  if ('morejob' in d) $(`[data-job="${ask.rows.length - 1}"]`).focus(); else if (d.kind) $(`[data-kind="${d.kind}"]`).focus({preventScroll: true});
}
function askInput(el) {
  if (el.id === 'askWhat') { ask.what = el.value; $$('[data-kind]').forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === el.value)); }
  else if (el.dataset.job) Object.assign(ask.rows[+el.dataset.job], {name: el.value, hint: false});
}
async function saveAsk() {
  const rows = ask.rows.map(r => ({...r, name: r.name.trim()}));
  const bad = rows.find(r => r.name ? !r.months.length && !r.hint : r.months.length || r.id); // 달을 고르지 않은 추천 줄은 넣지 않는다
  if (bad) return toast(bad.name ? `“${bad.name}” 하는 달을 눌러 주세요` : '칠한 줄에 할 일을 적어 주세요');
  const i = slot(ask.id), old = Object.fromEntries(jobsOf(ask.id).map(x => [x.id, x])), add = rows.filter(r => r.name && r.months.length);
  if (!add.length && !ask.what.trim() && !ask.gone.length) return toast('계획서를 올리거나 할 일을 적어 주세요');
  mine[i] = {...mine[i], what: mask(ask.what.trim())};
  let ok = keep('archive-mine', mine);
  for (const id of ask.gone) ok = await save('projects', {id, deleted: true}) && ok;
  for (const [k, r] of add.entries()) ok = await save('projects', {stage: '', tip: '', due: '', linkName: '', link: '', ...old[r.id], owner: ask.id, name: r.name, months: r.months, weeks: Object.fromEntries(Object.entries(r.weeks || {}).filter(([m]) => r.months.includes(+m))), when: '', id: r.id || 'n' + Date.now().toString(36) + k + Math.random().toString(36).slice(2, 5)}) && ok;
  if (!ok) return toast('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요');
  const from = ask.id; applyPeople(); ui.view = 'wall'; ui.wv = 'year'; ui.owner = ''; keep(UI, ui); draw();
  const next = DATA.people.find(p => slot(p.id) > slot(from) && needAsk(p));
  if (next) return openAsk(next.id);
  dlg.close(); toast('일정표에 붙였어요');
}

// ── 계획서 파일
const PLAN_TYPES = '.hwpx,.hwp,.pdf,.docx,.xlsx,.txt,.md,.csv';
const dropBox = to => `<label class="drop"><input type="file" data-plan="${to}" accept="${PLAN_TYPES}" ${to === 'own' ? 'multiple' : ''}><b>${to === 'own' ? '계획서로 한 번에 시작하기' : '계획서 올리기'}</b><span>한글, PDF, 워드, 엑셀${to === 'own' ? '. 파일 하나가 프로젝트 하나' : ''}</span><small>파일은 이 컴퓨터 안에서만 읽어요</small></label>`;
let sampler = null, planLines = null;
window.claude?.use?.('sample').then(s => { sampler = s; if (form?.kind === 'ask' && ask.src) openAsk(ask.id, true); }, () => {});
const planTitle = n => n.normalize('NFC').replace(/\.[^.]+$/, '').replace(/20\d\d\s*(?:학년도|년도?)?/g, '').replace(/^\s*(?:[(\[][^)\]]*[)\]]\s*|[\d._-]+\s*)+/, '').replace(/_/g, ' ').replace(/\s*(?:세부|추진|운영|기본)*\s*계획서?(?:\(?안\)?)?.*$/, '').replace(/\s+/g, ' ').trim().slice(0, 30);
const planFail = e => ({lock: '암호가 걸린 파일이에요. 암호를 풀고 다시 올려 주세요', dist: '배포용 한글 문서는 읽지 못해요. PDF로 저장해 올려 주세요', kind: '한글, PDF, 워드, 엑셀 파일만 읽을 수 있어요', big: '30MB보다 작은 파일을 올려 주세요'})[e?.message] || '이 파일을 읽지 못했어요. PDF로 저장해 다시 올려 주세요';
const loadPlan = f => f.size > 30 * 2 ** 20 ? Promise.reject(Error('big')) : readPlan(f);
function fillRows(jobs) { ask.rows = [...ask.rows.filter(r => r.id || !r.plan && r.name && r.months.length), ...jobs.filter(j => !ask.rows.some(r => r.id && r.name === j.name)).map(j => ({...j, plan: true}))]; }
async function takePlans(el) {
  const files = [...el.files], box = el.closest('label'), f0 = form; if (!files.length) return;
  box.classList.add('reading'); box.querySelector('b') && (box.querySelector('b').textContent = '읽는 중');
  if (el.dataset.plan === 'own') return startPlans(files, f0);
  try {
    const lines = await loadPlan(files[0]); if (form !== f0) return;
    const jobs = findJobs(lines); planLines = lines; fillRows(jobs);
    ask.src = {name: files[0].name.normalize('NFC'), n: jobs.length}; if (!ask.what) ask.what = planTitle(files[0].name) || '';
  } catch (e) { if (form !== f0) return; toast(planFail(e)); }
  openAsk(ask.id, true);
}
// 파일 여러 개로 한 번에 시작하기: 빈자리에 차례로 넣는다
async function startPlans(files, f0) {
  const v = [...new FormData($('#form')).entries()].filter(([k]) => /^n\d$/.test(k)).map(([, x]) => x.trim()), free = [0, 1, 2, 3, 4].filter(i => !v[i] && !names()[i]), done = []; let bad = null;
  if (!free.length) { openOwn(); return toast('캐릭터 다섯이 모두 일을 맡고 있어요'); }
  for (const f of files.slice(0, free.length)) try { done.push({name: planTitle(f.name) || '새 프로젝트', jobs: findJobs(await loadPlan(f))}); } catch (e) { bad = e; }
  if (form !== f0) return;
  if (!done.length) { openOwn(); return toast(planFail(bad)); }
  v.forEach((name, i) => { if (name) mine[i] = {...mine[i], name}; });
  done.forEach((p, k) => mine[free[k]] = {...mine[free[k]], name: p.name});
  let ok = keep('archive-mine', mine); ui.own = true; applyPeople();
  for (const [k, p] of done.entries()) for (const [n, j] of p.jobs.entries()) ok = await save('projects', {...j, owner: 'ABCDE'[free[k]], stage: '', tip: '', due: '', linkName: '', link: '', when: '', id: 'n' + Date.now().toString(36) + k + '-' + n}) && ok;
  rows = Math.max(rows, names().findLastIndex(Boolean) + 1); ui.view = 'wall'; ui.wv = 'year'; dlg.close(); drawMine(); setOwn(true);
  const sum = done.reduce((s, p) => s + p.jobs.length, 0), left = files.length - done.length;
  toast(!ok ? '저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요' : `계획서 ${done.length}개에서 할 일 ${sum}개를 붙였어요${left ? `. ${left}개는 넣지 못했어요` : ''}`);
}
async function byClaude() {
  const b = $('[data-claude]'), f0 = form; if (!planLines || !sampler) return;
  b.disabled = true; b.textContent = '클로드가 읽는 중';
  try {
    const r = await askClaude(sampler, planLines); if (form !== f0) return;
    if (r.jobs.length) { fillRows(r.jobs); ask.src.n = r.jobs.length; if (r.what) ask.what = r.what; } else toast('클로드도 날짜가 적힌 할 일을 찾지 못했어요');
  } catch (e) { if (form !== f0) return; if (e?.code === 'not_granted') sampler = null; toast(e?.code === 'rate_limited' ? '지금은 사용량이 많아요. 잠시 뒤 다시 눌러 주세요' : '클로드에게 묻지 못했어요. 찾은 것만 고쳐 써 주세요'); }
  openAsk(ask.id, true);
}
for (const t of ['dragover', 'drop']) dlg.addEventListener(t, e => { const box = e.target.closest('.drop'); if (!box) return; e.preventDefault(); if (t === 'drop' && e.dataTransfer.files.length) { const el = box.querySelector('input'); el.files = e.dataTransfer.files; takePlans(el); } });
