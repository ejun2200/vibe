/* 벽 일정표를 달력으로 보여 준다. 한 해는 달마다 한 칸, 월별은 주마다 한 줄. 막대 색이 프로젝트다. */
const weeksOf = (x, m) => (Array.isArray(x.weeks?.[m]) ? x.weeks[m] : []).map(Number).filter(w => w >= 1 && w <= weeksIn(m).length);
const lane = x => DATA.people.findIndex(p => p.id === x.owner); // 막대는 늘 프로젝트 순서로 쌓아 색 자리가 바뀌지 않게 한다
const calBar = (x, cls = '', at = '', more = '') => `<button class="cb ${cls}" data-open="${esc(x.id)}" style="${color(x.owner)}${at}" ${more}>${esc(x.name)}</button>`;
const calDue = (x, at = '') => `<button class="cb due${isDone(x) ? ' ok' : ''}" data-view="collect" data-at="${esc(x.id)}" style="${color(x.owner)}${at}" aria-label="${dueText(x.due)} ${esc(x.name)} ${isDone(x) ? '다 받음' : '마감'}"><b>${isDone(x) ? '✓' : +x.due.slice(8) + '일'}</b><span>${esc(x.name)}${isDone(x) ? '' : ' 마감'}</span></button>`;
const calFind = (all, q) => {
  const mine1 = x => (!ui.owner || x.owner === ui.owner) && hit(q, x.name);
  return [all.filter(mine1).sort((a, b) => lane(a) - lane(b)), items('collects').filter(mine1).sort(byDue)];
};
const calHead = month => `<div class="chead">${month ? `<h2>${YEAR}년 <b>${month}월</b></h2><div class="cgo"><button class="btn" data-wv="month" data-wm="${month - 1}" data-to="prev" aria-label="이전 달" ${month === 1 ? 'disabled' : ''}>◀</button><button class="btn" data-wv="month" data-wm="${month + 1}" data-to="next" aria-label="다음 달" ${month === 12 ? 'disabled' : ''}>▶</button></div>` : `<h2><b>${YEAR}년</b></h2>`}<div class="seg wvs" role="group" aria-label="일정표 보기"><button data-wv="year" aria-pressed="${!month}">한 해</button><button data-wv="month" aria-pressed="${!!month}">월별</button></div></div>${ownerChips()}`;
// 할 일이 아직 없는 내 프로젝트는 달력 위에서 물어본다
const calAsk = () => DATA.people.filter(p => needAsk(p) && (!ui.owner || ui.owner === p.id)).map(p => `<button class="cask" data-ask="${p.id}" style="${color(p.id)}">${face(p.id)}<b>${esc(p.short)}</b> 어떤 일인가요? <span>할 일 넣기</span></button>`).join('');

function drawWall(all, q) {
  const [jobs, dues] = calFind(all, q), MAX = 5;
  const of = m => [...dues.filter(x => dueIn(x, m)).map(x => [x, 1]), ...jobs.filter(x => monthsOf(x).includes(m)).map(x => [x, 0])];
  const left = m => of(m).filter(([x, d]) => !d || !isDone(x)).length, top = Math.max(...MONTHS.map(left)), now = new Date();
  $('#work').innerHTML = `${calHead(0)}${calAsk()}<div class="cyear">${MONTHS.map(m => {
    const l = of(m), n = left(m), cut = l.length > MAX ? MAX - 1 : MAX;
    return `<section class="cm${n && n === top && top > 1 ? ' top' : ''}${now.getFullYear() === YEAR && now.getMonth() + 1 === m ? ' now' : ''}"><button class="cmh" data-wv="month" data-wm="${m}" aria-label="${m}월을 주마다 보기, ${n}가지"><b>${m}월</b><em>${n ? n + '가지' : ''}</em></button>${l.slice(0, cut).map(([x, d]) => d ? calDue(x) : calBar(x)).join('')}${l.length > cut ? `<button class="cmore" data-wv="month" data-wm="${m}">+${l.length - cut}가지 더</button>` : ''}</section>`;
  }).join('')}</div>${jobs.length + dues.length ? '' : `<p class="empty">${q ? '맞는 업무가 없어요.' : '아직 넣은 업무가 없어요.'}</p>`}`;
}

function drawMonth(all, q) {
  const m = ui.month, wk = weeksIn(m), [a, b] = calFind(all, q), jobs = a.filter(x => monthsOf(x).includes(m)), dues = b.filter(x => dueIn(x, m));
  const last = new Date(YEAR, m, 0).getDate(), lead = (new Date(YEAR, m - 1, 1).getDay() + 6) % 7, now = new Date(), free = jobs.filter(x => !weeksOf(x, m).length);
  const rows = Array.from({length: Math.ceil((lead + last) / 7)}, (_, r) => Array.from({length: 7}, (_, i) => { const d = r * 7 + i - lead + 1; return d > 0 && d <= last ? d : 0; }));
  const count = w => jobs.filter(x => weeksOf(x, m).includes(w)).length + dues.filter(x => !isDone(x) && weekOf(m, +x.due.slice(8)) === w).length, top = Math.max(...wk.map((_, i) => count(i + 1)));
  const row = days => {
    const w = wk.findIndex(([s]) => days.slice(0, 5).includes(s)) + 1, on = w ? jobs.filter(x => weeksOf(x, m).includes(w)) : [], due = dues.filter(x => days.includes(+x.due.slice(8))), n = w && count(w);
    const from = days.findIndex(Boolean) + 1, to = Math.min(5, days.findLastIndex(Boolean) + 1);
    return `<div class="cw${w ? '' : ' off'}" ${w ? `data-week="${w}"` : ''}><div class="cno">${w ? `<b>${w}주</b>${n ? `<em class="${n === top && top > 1 ? 'top' : ''}">${n}가지</em>` : ''}` : ''}</div><div class="cdays">${days.map((d, i) => `<i class="${d ? '' : 'out'}${i > 4 ? ' we' : ''}${d && now.getFullYear() === YEAR && now.getMonth() + 1 === m && now.getDate() === d ? ' now' : ''}">${d || ''}</i>`).join('')}</div><div class="cbars">${on.map(x => calBar(x, (weeksOf(x, m).includes(w - 1) ? 'l ' : '') + (weeksOf(x, m).includes(w + 1) ? 'r' : ''), `;grid-column:${from}/${to + 1}`, ui.own ? `draggable="true" data-from="${w}"` : '')).join('')}${due.map(x => calDue(x, `;grid-column:${days.indexOf(+x.due.slice(8)) + 1}`)).join('')}</div></div>`;
  };
  $('#work').innerHTML = `${calHead(m)}${calAsk()}${free.length ? `<div class="cfree"><b>주를 정하지 않은 일</b>${free.map(x => calBar(x, '', '', ui.own ? 'draggable="true" data-from="0"' : '')).join('')}</div>` : ''}
  <div class="cal"><div class="cwd"><i></i>${[...'월화수목금토일'].map((d, i) => `<b class="${i > 4 ? 'we' : ''}">${d}</b>`).join('')}</div>${rows.map(row).join('')}</div>${jobs.length + dues.length ? ui.own && jobs.length ? '<p class="wkey">막대를 끌어 다른 주로 옮기거나, 눌러서 하는 주를 골라요.</p>' : '' : `<p class="empty">${q ? '맞는 업무가 없어요.' : '이 달에는 할 일이 없어요.'}</p>`}`;
}

// 업무를 눌렀을 때 뜨는 창에서 하는 주를 고른다 (내 프로젝트의 월별 보기에서만)
const weekPick = x => ui.own && ui.view === 'wall' && ui.wv === 'month' && monthsOf(x).includes(ui.month) ? `<h3 class="wph">${ui.month}월에 하는 주</h3><div class="wpick">${weeksIn(ui.month).map(([a, b], i) => `<button type="button" data-wk="${esc(x.id)}" data-w="${i + 1}" aria-pressed="${weeksOf(x, ui.month).includes(i + 1)}">${i + 1}주<small>${a === b ? a : a + '~' + b}일</small></button>`).join('')}</div>` : '';
async function putWeeks(id, change) {
  const x = items('projects').find(v => v.id === id), m = ui.month; if (!x) return false;
  const next = [...new Set(change(weeksOf(x, m)))].sort((a, b) => a - b);
  if (!await save('projects', {...x, months: monthsOf(x), weeks: {...x.weeks, [m]: next}})) { toast('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요'); return false; }
  drawWork(); return true;
}
async function setWeek(id, w) {
  if (!await putWeeks(id, on => on.includes(w) ? on.filter(v => v !== w) : [...on, w])) return;
  if (dlg.open) { const x = items('projects').find(v => v.id === id); $$('.wpick button').forEach(b => b.setAttribute('aria-pressed', weeksOf(x, ui.month).includes(+b.dataset.w))); }
}

// 끌어서 다른 주로 옮기기
let dragJob = null;
const weekAt = e => dragJob && e.target.closest?.('#work [data-week]'), clearOver = keep1 => $$('.cw.over').forEach(x => x !== keep1 && x.classList.remove('over'));
document.addEventListener('dragstart', e => { const b = e.target.closest?.('.cb[data-from]'); if (!b) return; dragJob = {id: b.dataset.open, from: +b.dataset.from}; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', b.textContent); $('#peek').hidden = true; });
document.addEventListener('dragover', e => { const w = weekAt(e); clearOver(w); if (w) { e.preventDefault(); w.classList.add('over'); } });
document.addEventListener('drop', e => { const w = weekAt(e); if (!w) return; e.preventDefault(); const {id, from} = dragJob, to = +w.dataset.week; dragJob = null; clearOver(); if (to !== from) putWeeks(id, on => [...on.filter(v => v !== from), to]); });
document.addEventListener('dragend', () => { dragJob = null; clearOver(); });

// 마우스를 올리면 자세한 내용을 미리 보여 준다
document.body.insertAdjacentHTML('beforeend', '<div id="peek" hidden></div>');
document.addEventListener('pointerover', e => {
  const b = e.pointerType === 'mouse' && !dragJob && e.target.closest('#work .cb'), p = $('#peek'); if (!b) return p.hidden = true;
  const d = b.dataset, x = items(d.open ? 'projects' : 'collects').find(v => v.id === (d.open || d.at)); if (!x) return;
  p.style.cssText = color(x.owner);
  p.innerHTML = `<p>${face(x.owner)}${esc(projName(x.owner))}</p><b>${esc(x.name)}</b>${d.open ? `<dl><dt>시기</dt><dd>${monthText(x)}</dd>${x.stage ? `<dt>단계</dt><dd>${esc(x.stage)}</dd>` : ''}${x.tip ? `<dt>팁</dt><dd>${esc(x.tip)}</dd>` : ''}</dl>` : `<dl><dt>마감</dt><dd>${dueText(x.due)}</dd><dt>받은 곳</dt><dd>${esc(x.got)}/${esc(x.all)}곳</dd></dl>`}`;
  p.hidden = false; const r = b.getBoundingClientRect(), h = p.offsetHeight;
  p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 12)) + 'px'; p.style.top = (r.bottom + h + 14 > innerHeight ? Math.max(8, r.top - h - 8) : r.bottom + 8) + 'px';
});
addEventListener('scroll', () => $('#peek').hidden = true, {passive: true});
document.addEventListener('click', () => $('#peek').hidden = true, true);
