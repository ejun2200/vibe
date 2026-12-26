/* 해결한 민원 처리 기록. 민원 기록은 남에게 보이면 안 되므로 공유 저장소에 보내지 않고 이 브라우저에만 둔다. */
const LOG = 'archive-log', WAYS = [['전화', '#2b66c4'], ['국민신문고', '#e2643f'], ['방문·기타', '#2f9d6a']];
const wayColor = w => (WAYS.find(x => x[0] === w) || WAYS[2])[1];
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const calls = x => [{date: x.date, way: x.way, memo: x.memo}, ...(x.more || [])]; // 첫 연락부터 차례로
const lastDay = x => calls(x).reduce((d, c) => c.date > d ? c.date : d, '');
const newLog = x => ({date: ymd(new Date()), way: ui.way || '전화', cat: x?.cat || '', ask: x?.gist || x?.ask || '', memo: ''});
let logs = [];
try { logs = JSON.parse(localStorage.getItem(LOG)) || []; } catch {}
if (!Array.isArray(logs)) logs = [];

function logFields(x, inp, area) {
  return inp('date', '받은 날', 0, `type="date" required max="${ymd(new Date())}"`) + `<label>받은 방법<select name="way">${opts(WAYS.map(w => [w[0], w[0]]), x.way)}</select></label>` + inp('cat', '키워드', 1, 'required maxlength="20"') + inp('ask', '민원 요지', 1, 'required maxlength="120"') + area('memo', '어떻게 답했나요');
}
function saveLog() {
  const raw = formValues(), rec = {...mask(raw), id: 'l' + Date.now().toString(36)}, next = [...logs, rec];
  if (!keep(LOG, next)) return toast('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요');
  logs = next; ui.way = rec.way; keep(UI, ui); dlg.close(); drawLog(); toast(JSON.stringify(mask(raw)) === JSON.stringify(raw) ? '처리 기록에 남겼어요' : '개인정보처럼 보이는 부분은 ○○○로 가렸어요');
}
const moreTitle = id => `${calls(logs.find(x => x.id === id)).length + 1}차 연락 기록`;
const moreFields = (x, inp, area) => inp('date', '받은 날', 0, `type="date" required max="${ymd(new Date())}"`) + `<label>받은 방법<select name="way">${opts(WAYS.map(w => [w[0], w[0]]), x.way)}</select></label>` + area('memo', '이번에는 무엇을 물었고, 어떻게 답했나요');
function setLogs(list, done) {
  const old = logs, next = mask(list);
  if (!keep(LOG, next)) return toast('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요');
  logs = next; if (dlg.open) dlg.close(); drawLog();
  toast(done, () => { logs = old; keep(LOG, logs); drawLog(); toast('되돌렸어요'); });
}
function saveMore(id) {
  const v = formValues(), n = calls(logs.find(x => x.id === id)).length + 1;
  setLogs(logs.map(x => x.id === id ? {...x, more: [...(x.more || []), v].sort((a, b) => a.date.localeCompare(b.date))} : x), n + '차 연락을 이어 적었어요');
}
async function logAction(d) {
  if (d.log === 'add') return openForm('log', '');
  if (d.log === 'more') return openForm('more', d.id, {date: ymd(new Date()), way: calls(logs.find(x => x.id === d.id)).at(-1).way, memo: ''});
  if (d.log === 'cut') return setLogs(logs.map(x => x.id === d.id ? {...x, more: x.more.filter((_, i) => i !== +d.n)} : x), '연락 기록을 지웠어요');
  if (d.log === 'del') return setLogs(logs.filter(x => x.id !== d.id), '민원 기록을 지웠어요');
  const cell = v => { v = String(v ?? '').replace(/[\t\r\n]+/g, ' '); return /^[=+\-@]/.test(v) ? "'" + v : v; }; // 엑셀이 수식으로 읽지 않게
  const text = [['키워드', '요지', '차수', '받은 날', '받은 방법', '답한 내용'], ...sorted(logs).flatMap(x => calls(x).map((c, i) => [x.cat, x.ask, i + 1 + '차', c.date, c.way, c.memo]))].map(r => r.map(cell).join('\t')).join('\n');
  toast(await toClip(text, document.querySelector('[data-log=copy]')) ? '표로 복사했어요. 엑셀에 붙여넣으세요' : COPYFAIL);
}
const sorted = l => [...l].sort((a, b) => lastDay(b).localeCompare(lastDay(a)) || b.id.localeCompare(a.id));

function drawLog() {
  const on = ['log', 'tpl'].includes(ui.faq) ? ui.faq : 'find', $1 = s => document.querySelector(s);
  document.querySelectorAll('[data-faq]').forEach(b => b.setAttribute('aria-pressed', b.dataset.faq === on));
  $1('#logN').textContent = logs.length + '건';
  $1('#faq-find').hidden = on !== 'find'; $1('#faq-tpl').hidden = on !== 'tpl';
  $1('#me').hidden = $1('#s-example-faq .save').hidden = on === 'log';
  const box = document.querySelector('#faq-log'); box.hidden = on !== 'log';
  const all = logs.flatMap(calls), now = new Date(), again = logs.filter(x => calls(x).length > 1).length;
  const months = Array.from({length: 6}, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1); return {key: ymd(d).slice(0, 7), name: d.getMonth() + 1 + '월'}; });
  months.forEach(m => { const r = all.filter(x => x.date.startsWith(m.key)); m.n = r.length; m.by = WAYS.map(([w, c]) => [w, c, r.filter(x => x.way === w).length]); });
  const top = Math.max(1, ...months.map(m => m.n)), cats = {};
  logs.forEach(x => cats[x.cat] = (cats[x.cat] || 0) + 1);
  let rank = Object.entries(cats).sort((a, b) => b[1] - a[1]);
  if (rank.length > 7) rank = [...rank.slice(0, 6), ['그 밖의 키워드', rank.slice(6).reduce((s, x) => s + x[1], 0)]];
  const most = Math.max(1, ...rank.map(x => x[1])), day = d => esc(d.slice(2).replace(/-/g, '. '));
  const card = x => { const c = calls(x); return `<article class="case"><div class="ch"><span class="cat">${esc(x.cat)}</span><h3>${esc(x.ask)}</h3>${c.length > 1 ? `<span class="again">${c.length}번 연락</span>` : ''}</div>
   <ol>${c.map((k, i) => `<li style="--c:${wayColor(k.way)}"><b>${i + 1}차</b><div><small>${day(k.date)} · ${esc(k.way)}</small><p>${k.memo ? esc(k.memo) : '<span class="muted">적은 내용이 없어요</span>'}</p></div>${i ? `<button class="fix" data-log="cut" data-id="${esc(x.id)}" data-n="${i - 1}" aria-label="${i + 1}차 지우기">지우기</button>` : ''}</li>`).join('')}</ol>
   <div class="cf"><button class="btn main" data-log="more" data-id="${esc(x.id)}">또 연락 왔어요 (${c.length + 1}차)</button><button class="fix" data-log="del" data-id="${esc(x.id)}">이 민원 삭제</button></div></article>`; };
  box.innerHTML = `<div class="tiles"><div class="glass"><span>전체 민원</span><b>${logs.length}건</b></div><div class="glass"><span>이번 달 연락</span><b>${months[5].n}번</b></div><div class="glass"><span>다시 온 민원</span><b>${again}건</b></div></div>
  <div class="row logtop"><p class="muted">이 브라우저에만 저장돼요.</p><div class="row">${logs.length ? '<button class="btn" data-log="copy">엑셀용 표로 복사</button>' : ''}<button class="btn main" data-log="add">새 민원 기록</button></div></div>` + (!logs.length ? `<div class="nolog"><svg viewBox="0 0 32 42" width="96" height="126" shape-rendering="crispEdges" aria-hidden="true"><use href="#buddy-calm"/></svg><p><b>아직 기록이 없어요</b>민원을 해결하면 여기에 남겨 두세요. 같은 분이 또 연락하면 2차, 3차로 이어 적을 수 있어요.</p></div>` : `<div class="cases">${sorted(logs).map(card).join('')}</div>
  <div class="charts"><div class="glass"><h3>최근 6개월 연락 횟수</h3><div class="key">${WAYS.map(([w, c]) => `<span><i style="--c:${c}"></i>${w}</span>`).join('')}</div>
   <div class="cols6">${months.map(m => { const text = m.by.map(([w, , n]) => `${w} ${n}번`); return `<div class="mon" tabindex="0" role="img" aria-label="${m.name} ${m.n}번, ${text.join(', ')}"><b>${m.n}</b>${m.by.filter(b => b[2]).reverse().map(([, c, n]) => `<i style="--c:${c};height:${n / top * 170}px"></i>`).join('')}<span class="tip">${m.name}\n${text.join('\n')}</span></div>`; }).join('')}</div>
   <div class="mons" aria-hidden="true">${months.map(m => `<span>${m.name}</span>`).join('')}</div></div>
  <div class="glass"><h3>키워드별 민원 건수</h3><div style="margin-top:14px">${rank.map(([c, n]) => `<div class="hb"><span>${esc(c)}</span><span><i style="width:${n / most * 100}%"></i></span><b>${n}건</b></div>`).join('')}</div></div></div>`);
}
