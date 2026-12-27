// 작품 나누기: 클로드 공유 링크를 구글 시트(Apps Script)에 모아 카드로 보여 준다. 주소는 data.js의 WORKS_URL
const WLINK = /https:\/\/claude\.ai\/(?:code\/)?(?:public\/)?(?:artifacts?|share)\/[A-Za-z0-9_\-\/]+(?:\?[A-Za-z0-9_\-=&%.]*)?/;
const TIES = ['#2b66c4', '#c04a27', '#2f7d35', '#956400', '#7446b0'];
let works = null, worksT = 0, worksSeen = '', worksBusy = false;
async function worksCall(body) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 25000);
  try {
    const r = await fetch(WORKS_URL, body ? {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(body), signal: stop.signal} : {signal: stop.signal});
    const v = await r.json(); if (v.error) throw Object.assign(Error(v.error), {said: true}); return v;
  } finally { clearTimeout(t); }
}
const worksMine = () => read('works-mine', {});
function drawWorks() {
  const form = $('#wform'), list = $('#wlist'), key = JSON.stringify([works, worksMine()]);
  if (!works || key === worksSeen) return; worksSeen = key;
  form.hidden = !works.open;
  $('#wsay').textContent = works.open ? '' : works.shown ? '작품 받기가 끝났어요. 올라온 작품은 볼 수 있어요.' : '지금은 작품 나누기를 닫아 두었어요.';
  $('#wcount').textContent = works.items.length ? `모인 작품 ${works.items.length}개` : '';
  const mine = worksMine(), tie = s => TIES[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % TIES.length];
  list.innerHTML = works.items.map(x => `<article><svg viewBox="0 0 32 42" width="64" height="84" shape-rendering="crispEdges" style="--tie:${tie(x.id)}" aria-hidden="true"><use href="#buddy-work"/></svg><div><h2>${esc(x.title)}</h2><div class="row"><a class="btn main" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">열어 보기</a>${mine[x.id] ? `<button type="button" class="btn del" data-wdel="${esc(x.id)}">지우기</button>` : ''}</div></div></article>`).join('') || (works.open ? '<p class="empty">첫 작품을 올려 주세요</p>' : '');
}
async function loadWorks() {
  if (worksBusy || document.hidden) return; worksBusy = true;
  try { const v = await worksCall(); if (worksBusy) { works = v; drawWorks(); } }
  catch { if (!works) $('#wsay').innerHTML = '작품을 불러오지 못했어요. 인터넷 연결을 확인해 주세요. <button type="button" class="btn" data-wagain>다시 불러오기</button>'; }
  finally { worksBusy = false; }
}
function showWorks(on) {
  clearInterval(worksT); if (!on) return;
  // 클로드 안에서 열면 구글 시트에 닿지 못한다. 연수 사이트로 보낸다
  if (window.claude) return $('#wsay').innerHTML = `<a class="btn main" href="${esc(SITE_URL)}#share" target="_blank" rel="noopener">작품 나누기 열기</a>`;
  if (!WORKS_URL) return $('#wsay').textContent = '연수 날 열려요.';
  if (!works) $('#wsay').textContent = '불러오는 중이에요.';
  loadWorks(); worksT = setInterval(loadWorks, 15000);
}
$('#wform').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, b = f.querySelector('.main'), url = (f.url.value.match(WLINK) || [])[0], err = $('#werr');
  err.textContent = !url ? '클로드에서 공유를 누르고 복사한 claude.ai 링크를 붙여넣어 주세요' : '';
  if (!url) return f.url.focus();
  b.disabled = true; b.textContent = '올리는 중';
  try {
    const v = await worksCall({act: 'add', title: f.title2.value, url, ...(works.code && {name: '참가자', code: '0000'})}); // 뒤의 둘은 예전 시트 코드에만 필요하다

    keep('works-mine', {...worksMine(), [v.mine.id]: v.mine.key});
    works = v; worksBusy = false; f.url.value = f.title2.value = ''; drawWorks(); toast('작품을 올렸어요');
  } catch (x) { err.textContent = x.said ? x.message : '올라갔는지 확인하지 못했어요. 아래 목록을 보고 없으면 다시 눌러 주세요'; if (!x.said) loadWorks(); }
  b.disabled = false; b.textContent = '올리기';
});
document.addEventListener('click', async e => {
  if (e.target.closest('[data-wagain]')) return $('#wsay').textContent = '불러오는 중이에요.', loadWorks();
  const b = e.target.closest('[data-wdel]'); if (!b) return;
  if (b.textContent === '지우기') return b.textContent = '정말 지우기';
  b.disabled = true; const id = b.dataset.wdel, m = worksMine();
  try { works = await worksCall({act: 'del', id, key: m[id]}); delete m[id]; keep('works-mine', m); drawWorks(); toast('지웠어요'); }
  catch (x) { b.disabled = false; b.textContent = '지우기'; toast(x.said ? x.message : '지우지 못했어요. 다시 눌러 주세요'); }
});

// 클로드 안에서는 구글 시트에 닿지 못하므로 메뉴가 곧바로 연수 사이트의 입력 칸을 연다
if (window.claude) $$('a[href="#share"]').forEach(a => { a.href = SITE_URL + '#share'; a.target = '_blank'; a.rel = 'noopener'; });
start();

// 새 버전이 게시되어도 쓰던 양식은 되살린다
const hot = window.claude?.hot;
hot?.snapshot?.(() => form ? {...form, values: formValues()} : {});
const back = s => { if (s?.kind === 'ask') { ask = s.values; openAsk(ask.id, true); } else if (s?.kind === 'own') openOwn(); else if (s?.kind) openForm(s.kind, s.id, s.values); };
hot?.ready ? hot.ready(back) : back(hot?.data);
