/* 우리 팀 보드의 두 화면.
   내 정보: 엑셀 명단을 붙여넣어 두면, 선생님은 이름으로 찾아 자기 줄만 본다. sheets 에 {title, note, head[], rows["탭으로 나눈 한 줄"]}
   제출하기: 받을 항목을 만들어 두면 답이 표로 모인다. forms 에 {title, note, due, all, fields[{q, t, opts}]}, answers 에 {form, by, v[]}를 한 사람 한 건씩. */
const ASKTYPE = [['text', '짧은 글'], ['long', '긴 글'], ['pick', '하나 고르기'], ['date', '날짜'], ['num', '숫자']];
let seek = {name: '', school: '', go: false}, tryNames = [];
const bare = s => String(s ?? '').replace(/\s/g, ''), schoolKey = s => bare(s).replace(/등?학교$/, '');
const cells = r => String(r).split('\t');
const byYear = l => l.filter(x => yearNow() === 'all' || yearOf(x) === yearNow());
const colName = h => { const i = h.findIndex(x => /이름|성명|교사명/.test(x)); return i; }, colSchool = h => h.findIndex(x => /소속|학교/.test(x));

// ── 내 정보
function findMe(x) {
  const n = colName(x.head), s = colSchool(x.head), all = x.rows.map(cells).filter(r => bare(r[n]) === bare(seek.name));
  const same = seek.school && s >= 0 ? all.filter(r => schoolKey(r[s]) === schoolKey(seek.school)) : all;
  const clash = s >= 0 && new Set(same.map(r => schoolKey(r[s]))).size > 1; // 같은 이름이 다른 학교에도 있으면 보여 주지 않고 되묻는다
  return {x, rows: clash ? [] : same, clash};
}
function drawInfo(box, fresh) {
  const l = byYear(latest(items('sheets')));
  if (fresh) {
    seek = ui.bex ? {name: '', school: '', go: false} : {name: ui.nick || '', school: ui.school || '', go: !!ui.nick};
    box.innerHTML = `<section class="pane finder"><h2>이름을 적으면 내 정보만 보여요</h2><form id="seek"><label>이름<input id="seekName" maxlength="20" autocomplete="off" value="${esc(seek.name)}" placeholder="김하늘"></label><label>소속교<input id="seekSchool" maxlength="20" autocomplete="off" value="${esc(seek.school)}" placeholder="같은 이름이 있을 때만"></label><button class="pb ink">${ico('find')}찾기</button></form>${ui.bex ? `<p class="tryit">눌러 보세요 ${tryNames.map(n => `<button type="button" data-try="${n}">${n}</button>`).join('')}</p>` : ''}</section><div id="found" aria-live="polite"></div><section id="sheets"></section>`;
  }
  const f = seek.go && seek.name ? l.map(findMe) : null, got = f?.filter(r => r.rows.length) || [], key = JSON.stringify([seek, got]);
  const out = $('#found');
  if (out.dataset.k !== key) {
    out.dataset.k = key;
    out.innerHTML = !f ? '' : got.length ? `<div class="mycards">${got.map(({x, rows}, i) => rows.map(r => `<article class="pane mycard" style="--i:${i}"><h3>${esc(x.title)}</h3>${x.note ? `<p>${esc(x.note)}</p>` : ''}<dl>${x.head.map((h, k) => r[k] && k !== colName(x.head) ? `<div><dt>${esc(h)}</dt><dd>${esc(r[k])}</dd></div>` : '').join('')}</dl></article>`).join('')).join('')}</div>`
      : `<p class="pane none">${f.some(r => r.clash) ? '같은 이름의 선생님이 있어요. 소속교도 적어 주세요.' : l.length ? `“${esc(seek.name)}” 이름은 명단에 없어요. 띄어쓰기와 소속교를 확인해 주세요.` : '아직 올린 명단이 없어요.'}</p>`;
    if (f?.some(r => r.clash) && !got.length) $('#seekSchool').focus();
  }
  $('#sheets').innerHTML = `<h2>올린 명단</h2>${l.map(x => `<div class="srow"><span><b>${esc(x.title)}</b><small>${x.rows.length}명 · ${esc(x.by)} · ${when(x.at)}</small></span><button data-edit="sheets" data-id="${esc(x.id)}">고치기</button><button data-del="sheets" data-id="${esc(x.id)}">삭제</button></div>`).join('') || '<p class="hint">“명단 올리기”를 눌러 엑셀 표를 붙여넣어 보세요</p>'}`;
}
function sheetForm(x) {
  return `<label class="full">명단 이름<input name="title" maxlength="60" required value="${esc(x.title)}" placeholder="예: 원어민 수업 연수 배정"></label><label class="full">안내 한 줄<input name="note" maxlength="160" value="${esc(x.note)}" placeholder="예: 시작 10분 전까지 와 주세요"></label>
  <label class="full">엑셀 표 붙여넣기<textarea name="table" id="f-table" rows="7" required spellcheck="false" placeholder="엑셀에서 첫 줄 제목까지 함께 복사해 붙여넣으세요">${esc(x.table ?? (x.head ? [x.head.join('\t'), ...x.rows].join('\n') : ''))}</textarea></label><p class="full filepick"><label class="btn">엑셀 파일에서 가져오기<input type="file" id="sheetFile" accept=".xlsx,.xls,.csv"></label><span id="tableSay"></span></p>`;
}
function readTable(t) {
  const rows = String(t || '').split(/\r?\n/).map(r => cells(r).map(c => c.trim())).filter(r => r.some(Boolean)), head = rows.shift() || [];
  while (head.length && !head.at(-1)) head.pop();
  return {head, rows: rows.map(r => head.map((_, i) => r[i] || '').join('\t'))};
}
function sayTable() {
  const el = $('#tableSay'); if (!el) return;
  const {head, rows} = readTable($('#f-table').value);
  el.textContent = !head.length ? '' : colName(head) < 0 ? '첫 줄에 “이름” 칸이 있어야 해요' : `${rows.length}명, ${head.length}칸을 읽었어요`;
}
const loadJs = src => document.querySelector(`script[src="${src}"]`)?._ok || (() => { const s = document.createElement('script'); s.src = src; s._ok = new Promise((ok, no) => { s.onload = ok; s.onerror = () => { s.remove(); no(); }; }); document.head.append(s); return s._ok; })();
async function pickSheet(file) {
  if (!file) return;
  try {
    const buf = await file.arrayBuffer(); let t;
    await loadJs('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
    if (/\.csv$/i.test(file.name)) { try { t = new TextDecoder('utf-8', {fatal: true}).decode(buf); } catch { t = new TextDecoder('euc-kr').decode(buf); } } // 한글 엑셀이 만든 csv는 euc-kr이 많다
    const wb = t ? XLSX.read(t, {type: 'string', raw: true}) : XLSX.read(buf), rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {header: 1, raw: false, defval: ''});
    const top = Math.max(0, rows.findIndex(r => colName(r.map(String)) >= 0)); // 위쪽 제목 줄은 건너뛴다
    $('#f-table').value = rows.slice(top).map(r => r.map(c => String(c).replace(/\s*[\t\n]\s*/g, ' ')).join('\t')).join('\n'); sayTable();
    if (!$('#form [name=title]').value) $('#form [name=title]').value = file.name.replace(/\.\w+$/, '').slice(0, 60);
  } catch { toast('파일을 읽지 못했어요. 엑셀에서 복사해 붙여넣어 주세요'); }
}

// ── 제출하기
const answersOf = id => items('answers').filter(a => a.form === id), meNow = () => ui.bex ? '예시_나' : ui.by;
const ansId = id => id + '-' + [...meNow()].map(c => c.codePointAt(0).toString(36)).join(''); // 같은 사람이 다시 내면 앞의 답을 고친다
const myAns = id => items('answers').find(a => a.id === ansId(id));
function drawSend(box, fresh) {
  const l = byYear(items('forms')).sort((a, b) => (a.due ? leftOf(a.due) < 0 : 0) - (b.due ? leftOf(b.due) < 0 : 0) || String(a.due || '9').localeCompare(String(b.due || '9')));
  box.innerHTML = `<div class="sends${fresh ? ' land' : ''}">${l.map((x, i) => {
    const n = answersOf(x.id).length, all = +x.all || 0, late = x.due && leftOf(x.due) < 0, mine = myAns(x.id);
    return `<article class="pane sendc" style="--i:${i}"><p class="from">${dueTag(x) || '언제든 낼 수 있어요'}</p><h2>${esc(x.title)}</h2><p class="tx">${esc(x.note)}</p><div class="prog"><b>${n}명</b> 냈어요${all ? `<span>대상 ${all}명</span><i style="--v:${Math.min(1, n / all)}"></i>` : ''}</div><div class="acts3"><button class="pb ${mine || late ? '' : 'ink'}" data-send="${esc(x.id)}" ${late ? 'disabled' : ''}>${late ? '마감했어요' : mine ? '낸 답 고치기' : '제출하기'}</button><button class="pb" data-gather="${esc(x.id)}">모인 답 보기</button></div></article>`;
  }).join('') || '<p class="pane none">아직 받는 것이 없어요. “양식 만들기”로 시작해 보세요.</p>'}</div>`;
}
const askRow = (f = {}) => `<div class="arow"><input name="q" maxlength="60" value="${esc(f.q)}" placeholder="받을 항목 (예: 희망 날짜)" aria-label="받을 항목"><select name="t" aria-label="답하는 방법">${opts(ASKTYPE, f.t || 'text')}</select><button type="button" class="btn del" data-askdel aria-label="항목 빼기">✕</button><input name="opts" maxlength="300" value="${esc(f.opts)}" placeholder="보기를 / 로 나눠 적기 (예: 오전 / 오후)" aria-label="보기" ${f.t === 'pick' ? '' : 'hidden'}></div>`;
const formFields = x => `<label class="full">무엇을 받나요?<input name="title" maxlength="80" required value="${esc(x.title)}" placeholder="예: 원어민 수업 희망 날짜"></label><label class="full">안내<input name="note" maxlength="200" value="${esc(x.note)}"></label><label>마감일 (없으면 비워 두기)<input type="date" name="due" value="${esc(x.due)}"></label><label>받을 사람 수 (알 때만)<input type="number" min="1" max="9999" name="all" value="${esc(x.all)}"></label><h3 class="full">받을 항목</h3><p class="full muted">소속교와 이름은 자동으로 들어가요.</p><div class="full" id="asks">${(x.fields?.length ? x.fields : [{}]).map(askRow).join('')}</div><button type="button" class="btn" data-askadd>＋ 항목 추가</button>`;
const answerForm = x => { const v = x.v || myAns(x.id)?.v || []; return `<p class="full muted">${esc(x.note)}</p>` + x.fields.map((f, i) => { const at = `name="a${i}" required`; return `<label class="full">${esc(f.q)}${f.t === 'long' ? `<textarea ${at} rows="3" maxlength="1000">${esc(v[i])}</textarea>` : f.t === 'pick' ? `<select ${at}><option value="">골라 주세요</option>${opts(String(f.opts || '').split('/').map(o => o.trim()).filter(Boolean).map(o => [o, o]), v[i])}</select>` : `<input ${at} ${f.t === 'date' ? 'type="date"' : f.t === 'num' ? 'type="number" step="any"' : 'maxlength="200"'} value="${esc(v[i])}">`}</label>`; }).join(''); };
const SHEETKIND = ['sheets', 'forms', 'answers'];
function openSheet(kind, id, values) {
  const src = items(kind === 'answers' ? 'forms' : kind).find(x => x.id === id); if (id && !src) return;
  const x = {...src, ...values}, note = kind === 'sheets' ? '연수에서는 지어낸 명단만 넣어 주세요. 화면에는 본인 줄만 나오지만, 명단은 통째로 이 보드에 저장돼요.' : kind === 'answers' ? '낸 답은 이 보드에 들어온 분들이 볼 수 있어요.' : '주민등록번호나 계좌번호 같은 정보는 받지 마세요.';
  show(`<form id="form"><h2 id="dlgTitle">${kind === 'sheets' ? id ? '명단 고치기' : '명단 올리기' : kind === 'forms' ? id ? '양식 고치기' : '양식 만들기' : esc(x.title)}</h2><div class="fields">${kind === 'sheets' ? sheetForm(x) : kind === 'forms' ? formFields(x) : answerForm(x)}</div><p class="note">${note}</p><div class="row" style="margin-top:18px"><button class="btn main">${kind === 'answers' ? '제출' : '저장'}</button><button type="button" class="btn" data-close>취소</button>${id && kind === 'forms' ? `<button type="button" class="btn del" data-del="forms" data-id="${esc(id)}">삭제</button>` : ''}</div></form>`);
  form = {kind, id}; sayTable();
}
function sheetValues() {
  const d = new FormData($('#form')), g = k => String(d.get(k) || '').trim();
  if (form.kind === 'sheets') return {title: g('title'), note: g('note'), table: g('table')};
  if (form.kind === 'answers') return {v: [...d].filter(([k]) => /^a\d+$/.test(k)).map(([, v]) => v.trim())};
  return {title: g('title'), note: g('note'), due: g('due'), all: g('all'), fields: $$('#asks .arow').map(r => Object.fromEntries(['q', 't', 'opts'].map(k => [k, r.querySelector(`[name=${k}]`).value.trim()]))).filter(f => f.q)};
}
async function saveSheet(btn) {
  const {kind, id} = form, {table, ...v} = sheetValues();
  if (kind === 'sheets') { const t = readTable(table); if (colName(t.head) < 0) return toast('첫 줄에 “이름” 칸이 있어야 해요'); if (!t.rows.length) return toast('제목 아래에 명단이 있어야 해요'); if (table.length > 4e5) return toast('명단이 너무 커요. 꼭 필요한 칸만 남겨 주세요'); Object.assign(v, t); }
  if (kind === 'forms') { if (!v.fields.length) return toast('받을 항목을 하나 이상 적어 주세요'); if (v.fields.some(f => f.t === 'pick' && !f.opts.split('/').some(o => o.trim()))) return toast('고를 보기를 적어 주세요'); }
  btn.disabled = true;
  const old = kind === 'answers' ? null : items(kind).find(x => x.id === id), y = yearNow() === 'all' ? nowYear() : yearNow();
  const msg = await save(kind, {at: today().toISOString(), by: meNow(), year: y, ...old, ...v, ...(kind === 'answers' ? {form: id} : {}), id: kind === 'answers' ? ansId(id) : old ? id : newId()});
  btn.disabled = false;
  if (!msg) return toast('저장하지 못했어요. 잠시 뒤 다시 눌러 주세요');
  dlg.close(); draw(); toast(kind === 'answers' ? '제출했어요. 마감 전까지 고칠 수 있어요' : msg);
}
const gathered = x => [['소속교', '이름', ...x.fields.map(f => f.q), '낸 날'], ...answersOf(x.id).sort((a, b) => String(a.by).localeCompare(String(b.by), 'ko')).map(a => { const [s, ...n] = String(a.by).split('_'); return [s, n.join('_'), ...x.fields.map((_, i) => a.v?.[i] || ''), when(a.at)]; })];
function openGather(id) {
  const x = items('forms').find(f => f.id === id); if (!x) return; const [head, ...rows] = gathered(x);
  const picks = x.fields.map((f, i) => f.t === 'pick' ? `<div class="tally"><b>${esc(f.q)}</b>${f.opts.split('/').map(o => o.trim()).filter(Boolean).map(o => { const n = rows.filter(r => r[i + 2] === o).length; return `<p><span>${esc(o)}</span><i><u style="width:${rows.length ? n / rows.length * 100 : 0}%"></u></i><em>${n}명</em></p>`; }).join('')}</div>` : '').join('');
  show(`<div class="gatherd"><h2 id="dlgTitle">${esc(x.title)}</h2><p class="muted">${rows.length}명이 냈어요${+x.all ? `, 대상 ${esc(x.all)}명` : ''}</p>${picks}<div class="scroll"><table><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div><div class="row"><button class="btn main" data-tsv="${esc(id)}">엑셀에 붙여넣을 표 복사</button><button class="btn" data-edit="forms" data-id="${esc(id)}">양식 고치기</button>${closeBtn}</div></div>`);
}

// ── 연결
document.addEventListener('submit', e => { if (e.target.id !== 'seek') return; e.preventDefault(); e.stopImmediatePropagation(); seek = {name: $('#seekName').value.trim(), school: $('#seekSchool').value.trim(), go: true}; if (!seek.name) return toast('이름을 적어 주세요'); drawBoard(); }, true);
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.try) { $('#seekName').value = d.try; $('#seekSchool').value = ''; seek = {name: d.try, school: '', go: true}; drawBoard(); }
  else if (d.send) openSheet('answers', d.send);
  else if (d.gather) openGather(d.gather);
  else if ('askadd' in d) { if ($$('#asks .arow').length > 11) return toast('항목은 열두 개까지예요'); $('#asks').insertAdjacentHTML('beforeend', askRow()); $('#asks').lastElementChild.querySelector('input').focus(); }
  else if ('askdel' in d) { if ($$('#asks .arow').length > 1) b.closest('.arow').remove(); }
  else if (d.tsv) { const x = items('forms').find(f => f.id === d.tsv); toast(await toClip(gathered(x).map(r => r.map(c => { c = String(c).replace(/[\t\r\n]+/g, ' '); return /^[=+\-@]/.test(c) ? "'" + c : c; }).join('\t')).join('\n'), b) ? '복사했어요. 엑셀에 붙여넣으세요' : COPYFAIL); }
});
document.addEventListener('change', e => { if (e.target.id === 'sheetFile') pickSheet(e.target.files[0]); else if (e.target.name === 't' && e.target.closest('.arow')) e.target.closest('.arow').querySelector('[name=opts]').hidden = e.target.value !== 'pick'; });
document.addEventListener('input', e => { if (e.target.id === 'f-table') sayTable(); });

// ── 예시: 선생님 100명의 가상 명단과 가상 제출. 이름과 내용은 모두 지어낸 것이다
(() => {
  let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)];
  const LAST = '김이박최정강조윤장임한오서신권황안송류홍', FIRST = ['하늘', '도윤', '서연', '지우', '민준', '예린', '현우', '수아', '태경', '유진', '가온', '은서', '재희', '다온', '승아', '이안', '나래', '보미', '시우', '혜원'], SCH = ['가람초', '나래중', '가온중', '다솜초', '한빛중', '새봄초', '마루고', '늘품초', '해솔중', '바른고'];
  const P = [['가람초', '김하늘'], ['해솔중', '김하늘']]; const used = new Set(['김하늘']);
  while (P.length < 100) { const n = pick([...LAST]) + pick(FIRST); if (!used.has(n)) { used.add(n); P.push([SCH[P.length % 10], n]); } }
  const SES = [['11월 4일(목) 14:00', '가 연수실', '수업 설계'], ['11월 5일(금) 14:00', '나 연수실', '함께 가르치기'], ['11월 11일(목) 14:00', '가 연수실', '말하기 평가']];
  DATA.sheets = [
    {id: 's1', year: '2027', title: '원어민 협력수업 연수 배정', note: '시작 10분 전까지 와 주세요.', by: '교육청_박○○', at: '2027-10-12T10:00:00+09:00', head: ['소속교', '이름', '연수 날짜', '장소', '반', '자리', '점심'], rows: P.map(([a, b], i) => [a, b, ...SES[i % 3], 'ABCDE'[Math.floor(i / 3) % 5] + (i % 8 + 1), rnd() < .8 ? '신청함' : '신청 안 함'].join('\t'))},
    {id: 's2', year: '2027', title: '교원 영어 연수 이수 현황', note: '다르게 나오면 질문 칸에 남겨 주세요.', by: '교육청_박○○', at: '2027-10-07T10:00:00+09:00', head: ['소속교', '이름', '들은 시간', '남은 시간', '이수'], rows: P.filter((_, i) => i % 4 !== 3).map(([a, b]) => { const h = 6 + Math.floor(rnd() * 5) * 6; return [a, b, h + '시간', Math.max(0, 30 - h) + '시간', h >= 30 ? '이수했어요' : '진행 중'].join('\t'); })}];
  tryNames = [P[4][1], P[17][1], '김하늘'];
  const day = ['11월 18일 오후', '11월 19일 오전', '11월 25일 오후'];
  DATA.forms = [
    {id: 'f1', year: '2027', title: '겨울 영어캠프 강사 희망 조사', note: '되는 날을 하나만 골라 주세요. 1분이면 끝나요.', due: '2027-10-22', all: '40', by: '교육청_박○○', at: '2027-10-11T09:00:00+09:00', fields: [{q: '희망 날짜', t: 'pick', opts: day.join(' / ')}, {q: '맡고 싶은 수업', t: 'pick', opts: '말하기 / 읽기 / 놀이'}, {q: '필요한 준비물', t: 'text', opts: ''}]},
    {id: 'f2', year: '2027', title: '원어민 선생님 시간표 확인', note: '우리 학교에 오시는 요일과 시간을 적어 주세요.', due: '2027-10-29', all: '25', by: '교육청_박○○', at: '2027-10-13T09:00:00+09:00', fields: [{q: '요일', t: 'pick', opts: '월 / 화 / 수 / 목 / 금'}, {q: '주당 시간', t: 'num', opts: ''}]}];
  DATA.answers = [...P.slice(10, 37).map(([a, b], i) => ({id: 'f1-' + i, form: 'f1', by: a + '_' + b, at: `2027-10-${11 + i % 3}T11:00:00+09:00`, v: [pick(day), pick(['말하기', '말하기', '읽기', '놀이']), pick(['없음', '그림 카드', '스피커', '색연필', '없음'])]})), ...P.slice(40, 49).map(([a, b], i) => ({id: 'f2-' + i, form: 'f2', by: a + '_' + b, at: '2027-10-14T09:00:00+09:00', v: [pick(['월', '화', '수', '목', '금']), String(8 + Math.floor(rnd() * 5) * 2)]}))];
})();
