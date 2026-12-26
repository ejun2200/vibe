/* 취합 마감: 받을 자료마다 어디가 냈고 어디가 안 냈는지 눌러서 표시한다. 학교 이름을 넣지 않으면 수만 적는다. */
const dayLeft = due => { const [y, m, d] = String(due).split('-').map(Number), n = new Date(); return Math.round((new Date(y, m - 1, d) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); };
const dueText = due => { const [y, m, d] = String(due).split('-').map(Number); return `${m}/${d}(${'일월화수목금토'[new Date(y, m - 1, d).getDay()] || '?'})`; };
const isDone = x => +x.all > 0 && +x.got >= +x.all;
const dueIn = (x, month) => String(x.due).startsWith(`${YEAR}-${String(month).padStart(2, '0')}`);
const byDue = (a, b) => isDone(a) - isDone(b) || String(a.due).localeCompare(String(b.due));
const projName = id => DATA.people.find(p => p.id === id)?.name || '기타';
// 받을 곳: list는 [{n: 이름, ok: 냈는지}]. all과 got은 늘 list에서 다시 센다
const placesOf = x => Array.isArray(x.list) ? x.list : [];
const counted = (x, list) => ({...x, list, all: list.length, got: list.filter(p => p.ok).length});
const toNames = t => [...new Set(String(t || '').split(/[\n,;\t]+/).map(s => s.trim().slice(0, 30)).filter(Boolean))].slice(0, 700);
// 숫자 하나만 쓰면 수로, 아니면 이름으로 받는다. 이미 표시한 곳은 그대로 둔다
function withPlaces(x, text) {
  const t = String(text || '').trim(), n = /^(\d{1,4})\s*(곳|개교|교|개)?$/.exec(t);
  if (n) return {...x, list: [], all: +n[1], got: Math.min(+x.got || 0, +n[1])};
  const ok = new Set(placesOf(x).filter(p => p.ok).map(p => p.n));
  return counted(x, toNames(t).map(s => ({n: s, ok: ok.has(s)})));
}

function drawCollect(q) {
  const all = items('collects').filter(x => (!ui.owner || x.owner === ui.owner) && hit(q, x.name, placesOf(x).map(p => p.n).join(' '))).sort(byDue);
  if (ui.co === undefined) ui.co = all.find(x => !isDone(x) && placesOf(x).length)?.id || '';
  const group = (x, ok) => {
    const l = placesOf(x).map((p, i) => ({...p, i})).filter(p => !!p.ok === ok);
    return `<section class="pl${ok ? ' ok' : ''}"><h3>${ok ? '낸 곳' : '안 낸 곳'} <b>${l.length}</b>${!ok && l.length ? `<button class="btn" data-left="${esc(x.id)}">안 낸 곳 복사</button>` : ''}</h3><div>${l.map(p => `<button data-mark="${p.i}" data-id="${esc(x.id)}" aria-pressed="${ok}">${ok ? '✓ ' : ''}${esc(p.n)}</button>`).join('') || `<p>${ok ? '아직 없어요.' : '모두 냈어요.'}</p>`}</div></section>`;
  };
  const panel = x => `<div class="cx">${placesOf(x).length ? `<p class="muted">학교를 누르면 자리가 바뀌어요.</p><div class="pls">${group(x, false)}${group(x, true)}</div>`
    : `<label for="names-${esc(x.id)}">어디가 냈는지도 볼까요? 받을 곳 이름을 붙여넣어 주세요.</label><textarea id="names-${esc(x.id)}" rows="3" placeholder="예: 가온초, 나래중, 다솜고"></textarea><button class="btn main" data-names="${esc(x.id)}">이름 넣기</button>`}<button class="btn" data-edit="collects" data-id="${esc(x.id)}">고치기</button></div>`;
  const row = x => {
    const n = dayLeft(x.due), done = isDone(x), pct = Math.min(100, Math.round(100 * x.got / x.all) || 0), on = ui.co === x.id;
    const tag = done ? '완료' : n < 0 ? `${-n}일 지남` : n === 0 ? '오늘 마감' : 'D-' + n;
    const num = (k, label) => `<input type="number" inputmode="numeric" min="${k === 'all' ? 1 : 0}" max="9999" value="${esc(x[k])}" data-num="${k}" data-id="${esc(x.id)}" aria-label="${esc(x.name)}, ${label}">`;
    return `<article class="col${done ? ' done' : ''}${on ? ' on' : ''}" style="${color(x.owner)}">${face(x.owner)}
    <button class="ct" data-co="${esc(x.id)}" aria-expanded="${on}"><b>${esc(x.name)}${mineTag(x)}</b><small>${esc(projName(x.owner))} · ${esc(x.how)}</small></button>
    <div class="cd"><b class="${done ? '' : n < 0 ? 'late' : n <= 14 ? 'soon' : ''}">${tag}</b><small>${dueText(x.due)}</small></div>
    <div class="cp"><div class="gauge" role="img" aria-label="${esc(x.all)}곳 가운데 ${esc(x.got)}곳 제출"><i style="width:${pct}%"></i></div>${placesOf(x).length ? `<small><b>${esc(x.all)}곳 중 ${esc(x.got)}곳</b> 냈어요</small>` : `<small class="nums">${num('all', '받을 곳 수')}곳 중 ${num('got', '받은 곳 수')}곳 냈어요</small>`}</div>
    <button class="btn" data-co="${esc(x.id)}" aria-expanded="${on}" aria-label="${esc(x.name)}, ${on ? '접기' : '어디가 냈는지 보기'}">${on ? '접기' : '어디가 냈나'}</button>${on ? panel(x) : ''}</article>`;
  };
  $('#work').innerHTML = `${ownerChips()}<div class="cols-list">${all.map(row).join('') || `<p class="empty">${ui.own && !q ? '“취합 추가”를 눌러 받을 자료를 넣어 보세요.' : '맞는 취합이 없어요.'}</p>`}</div>`;
}
const collectOf = id => items('collects').find(v => v.id === id);
async function putCollect(next, old, text, undo = true) {
  const msg = await save('collects', next);
  drawWork();
  toast(msg ? text : '저장하지 못했어요. 잠시 뒤 다시 눌러 주세요', msg && undo && (async () => { await save('collects', old); drawWork(); toast('되돌렸어요'); }));
}
async function markPlace(id, i) {
  const x = collectOf(id), p = x && placesOf(x)[i]; if (!p) return;
  await putCollect(counted(x, placesOf(x).map((v, k) => k === i ? {...v, ok: !v.ok} : v)), x, `${p.n}: ${p.ok ? '안 냄' : '냈어요'}`, false);
  $(`[data-mark="${i}"][data-id="${id}"]`)?.focus({preventScroll: true});
}
async function setCount(el) {
  const x = collectOf(el.dataset.id), k = el.dataset.num; if (!x) return;
  const v = Math.max(k === 'all' ? 1 : 0, Math.min(9999, Math.floor(+el.value) || 0)), next = {...x, [k]: v};
  next.got = Math.min(+next.got || 0, +next.all);
  await putCollect(next, x, `${x.name}: ${next.all}곳 중 ${next.got}곳`);
}
async function addNames(id) {
  const x = collectOf(id), t = $('#names-' + id).value; if (!x) return;
  const next = withPlaces(x, t);
  if (!next.list.length) return toast('받을 곳 이름을 적어 주세요');
  await putCollect(next, x, `${next.all}곳을 넣었어요. 낸 곳을 눌러 주세요`);
}
async function copyLeft(id, btn) {
  const x = collectOf(id), l = placesOf(x).filter(p => !p.ok).map(p => p.n);
  toast(await toClip(`${x.name} 아직 안 낸 곳 (${l.length}곳)\n${l.join(', ')}`, btn) ? `안 낸 ${l.length}곳을 복사했어요` : COPYFAIL);
}
const collectFields = (x, inp) => inp('name', '받을 자료', 1, 'required maxlength="80" placeholder="예: 여름 캠프 참가 신청서"')
  + `<label>프로젝트<select id="f-owner" name="owner">${opts(DATA.people.map(p => [p.id, p.name]), x.owner)}</select></label><label>받는 방법<select id="f-how" name="how">${opts(['공문', '교데통', '기타'].map(v => [v, v]), x.how)}</select></label>`
  + inp('due', '마감일', 1, 'type="date" required')
  + `<label class="full">받을 곳 (이름을 붙여넣거나, 수만 써도 돼요)<textarea id="f-places" name="places" rows="4" required placeholder="예: 가온초, 나래중, 다솜고&#10;또는 40">${esc(x.places ?? (placesOf(x).map(p => p.n).join(', ') || x.all || ''))}</textarea></label>`;
