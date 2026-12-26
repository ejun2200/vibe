/* 프로젝트 다섯 개를 캐릭터 다섯으로 보여 주는 픽셀 사무실과 벽 일정표. 그림은 모두 여기서 네모로 직접 그린다. */
const INK = '#1f2a5c', WING = '#2b2f3f';
const SHIRT = {A: '#2b66c4', B: '#c04a27', C: '#2f7d35', D: '#b27a0c', E: '#7446b0'};
const rect = ([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
// 테두리가 있는 덩어리(solid)는 한 칸 크게 먼저 칠하고, 그 위에 색과 무늬(detail)를 얹는다
const pixels = (solid, detail = []) => solid.map(([x, y, w, h]) => rect([x - 1, y - 1, w + 2, h + 2, INK])).join('') + solid.map(rect).join('') + detail.map(rect).join('');

const EXAMPLE = DATA.people; // 예시 프로젝트 다섯 개. 내 프로젝트로 볼 때는 app.js가 DATA.people을 바꾼다
const plate = s => Math.min(8.4, 46 / [...s].reduce((n, c) => n + (/[ -~·…]/.test(c) ? .6 : .95), 0)).toFixed(1); // 긴 이름은 글씨를 줄여 이름표에 맞춘다
document.body.insertAdjacentHTML('afterbegin', BUDDY_SVG);
const MOOD = ['calm', 'work', 'busy'];
const buddy = (id, mood, at, xmas) => `<use href="#${xmas ? 'xmas' : 'buddy'}-${MOOD[mood]}" ${at} style="--tie:${SHIRT[id] || INK}"/>`;
const face = id => `<svg class="face" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${buddy(id, 1, 'width="32" height="42"')}</svg>`;
// 책상 위 소품: 말하기 마이크, 로봇, 헤드폰, 깃발, 지구본
const PROP = {
  A: () => pixels([[52, 36, 2, 4, '#5a648c'], [50, 39, 6, 1, '#5a648c'], [51, 30, 4, 6, '#aab4cc']], [[51, 32, 4, 1, '#7f8ab0']]),
  B: () => pixels([[53, 30, 1, 3, '#aab4cc'], [49, 33, 9, 7, '#dfe7f5']], [[51, 35, 2, 2, '#2b66c4'], [54, 35, 2, 2, '#2b66c4'], [51, 38, 5, 1, INK], [53, 30, 1, 1, '#e8604c']]),
  C: () => pixels([[50, 31, 8, 2, '#3a4468'], [49, 33, 3, 7, '#58b368'], [56, 33, 3, 7, '#58b368']]),
  D: () => pixels([[51, 27, 1, 13, '#cf9552'], [52, 27, 7, 5, '#e8604c']], [[54, 29, 2, 1, '#fff']]),
  E: () => pixels([[52, 38, 4, 2, '#b9824a'], [50, 30, 8, 7, '#4aa8e0']], [[51, 31, 3, 3, '#58b368'], [55, 33, 2, 3, '#58b368']])
};
// 12월에는 잎사귀 대신 산타 모자를 쓴다. 잎사귀는 모자 테두리의 장식으로 남긴다
const LEAF = /<path fill="#(?:16803a|4fc95f|8be38c|2f9e49)"[^>]*>/g;
document.body.insertAdjacentHTML('afterbegin', BUDDY_SVG.replace(LEAF, '').replaceAll('buddy-', 'xmas-'));
const santa = () => {
  const red = '#dd3b33', line = (y, a, b, c) => [16 + a, y - 1, b - a, 1, c];
  const cone = [[-5, 11, 17], [-4, 8, 19], [-3, 6, 21], [-2, 4, 22], [-1, 3, 23], [0, 3, 24], [1, 3, 6], [1, 8, 24], [2, 7, 25], [3, 7, 25], [4, 6, 26]].map(([y, a, b]) => line(y, a, b, red));
  const pom = [[1, 2, 5], [2, 1, 6], [3, 1, 6], [4, 1, 6], [5, 2, 5]].map(([y, a, b]) => line(y, a, b, '#fff'));
  const brim = [[5, 7, 25], [6, 5, 27], [7, 5, 27], [8, 6, 26]].map(([y, a, b]) => line(y, a, b, '#fff'));
  return pixels([...cone, ...brim, ...pom], [
    line(-3, 14, 18, '#f27a70'), line(-2, 17, 20, '#f27a70'), line(-1, 19, 21, '#f27a70'), line(0, 8, 11, '#b52a25'), line(1, 8, 10, '#b52a25'), line(-1, 9, 12, '#b52a25'),
    line(8, 9, 12, '#dbe5f2'), line(8, 16, 20, '#dbe5f2'), line(4, 2, 4, '#dbe5f2'),
    line(5, 19, 22, '#2f9e49'), line(6, 18, 21, '#4fc95f'), line(5, 23, 25, '#4fc95f'), line(6, 23, 26, '#2f9e49'), line(6, 21, 23, '#dd3b33'), line(7, 21, 23, '#dd3b33')]);
};
// mood 0: 이 달엔 일이 없음, 1: 하나, 2: 둘 이상이라 바쁨
function worker(p, mood, papers, xmas) {
  const c = SHIRT[p.id] || INK;
  const pile = Array.from({length: Math.min(papers, 5)}, (_, i) => [7 + i % 2, 38 - i * 3, 11, 2, i % 2 ? '#e8f0fb' : '#fff']);
  return `<svg viewBox="0 0 64 60" style="overflow:visible" shape-rendering="crispEdges" aria-hidden="true">
  <g class="head">${buddy(p.id, mood, 'x="16" y="-1" width="32" height="42"', xmas)}${xmas ? santa() : ''}</g>
  ${pixels([[24, 32, 17, 9, c]], [[31, 35, 3, 3, '#fff'], [24, 32, 17, 1, 'rgba(255,255,255,.45)']])}
  <g class="hand l">${pixels([[20, 38, 3, 3, WING]])}</g><g class="hand r">${pixels([[42, 38, 3, 3, WING]])}</g>
  ${pixels([[2, 42, 60, 3, '#eabf82'], [4, 46, 56, 11, '#cf9552']], [[7, 47, 50, 9, '#fff']])}
  <text x="32" y="54.2" text-anchor="middle" font-family="Jua,sans-serif" font-size="${plate(p.short)}" fill="${c}">${esc(p.short)}</text>
  ${papers ? pixels(pile) : pixels([[8, 36, 6, 5, '#f2b632']], [[15, 37, 2, 3, INK]]) + `<g class="steam">${rect([9, 31, 1, 2, '#fff'])}${rect([12, 29, 1, 3, '#fff'])}</g>`}${PROP[p.id]?.() || ''}
  </svg>`;
}

// 창밖은 시기에 따라 바뀐다
const tree = (x, c, d) => [[x + 5, 46, 3, 8, '#8a5a34'], [x, 34, 13, 9, c], [x + 2, 30, 9, 16, c], [x + 3, 33, 3, 2, d], [x + 8, 38, 3, 2, d]];
const snow = [[96, 20], [112, 30], [126, 18], [150, 26], [168, 16], [182, 32], [200, 22], [214, 28], [138, 38], [192, 40]].map(([x, y]) => [x, y, 2, 2, '#fff']);
const OUT = [
  [[88, 12, 144, 42, '#b9dcf2'], [88, 47, 144, 7, '#fff'], ...tree(104, '#dcebf5', '#fff'), ...tree(198, '#dcebf5', '#fff'), ...snow],
  [[88, 12, 144, 42, '#a9ddf7'], [88, 48, 144, 6, '#69b85c'], ...tree(98, '#f7a9bd', '#fff'), ...tree(120, '#f9bccb', '#fff'), ...tree(200, '#f7a9bd', '#fff'), [172, 21, 18, 4, '#fff'], [176, 18, 9, 3, '#fff'], [134, 17, 12, 3, '#fff']],
  [[88, 12, 144, 42, '#6fcbf3'], [88, 38, 144, 10, '#2f8fd0'], [88, 48, 144, 6, '#f6dc9a'], [204, 17, 10, 10, '#ffd23e'], [202, 19, 14, 6, '#ffd23e'], [104, 42, 10, 1, '#fff'], [176, 41, 12, 1, '#fff'], [120, 34, 12, 3, '#e8604c'], [125, 27, 1, 7, INK], [126, 28, 5, 5, '#fff']],
  [[88, 12, 144, 42, '#bfe3f2'], [88, 48, 144, 6, '#c99a4a'], ...tree(98, '#e07a2c', '#f2b632'), ...tree(122, '#d2452f', '#f08a4b'), ...tree(202, '#eda52f', '#f9d25e'), [174, 20, 16, 4, '#fff']],
  [[88, 12, 144, 42, '#26346f'], [88, 47, 144, 7, '#eaf3fb'], ...tree(196, '#23804a', '#f2b632'), ...tree(104, '#23804a', '#e8604c'), [142, 17, 8, 8, '#fff3bf']]
];
// 달마다 창밖 풍경: 눈, 봄꽃, 바다, 단풍, 겨울밤
const VIEW = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4];
// 12월: 꼬마전구, 내리는 눈, 트리와 선물
function xmasRoom() {
  const bulb = ['#e8604c', '#f2b632', '#4fc95f', '#4aa8e0'], T = '#23804a';
  const lights = Array.from({length: 27}, (_, i) => `<g class="bulb" style="--w:${i % 4 * -.4}s">${rect([3 + i * 12, 3 + i % 2, 4, 4, bulb[i % 4]])}</g>`).join('');
  const orn = [[17, 122, 0], [23, 127, 1], [13, 133, 3], [25, 136, 0], [18, 139, 1], [10, 146, 0], [27, 147, 3], [20, 149, 1], [14, 152, 2]].map(([x, y, k]) => [x, y, 2, 2, bulb[k]]);
  const gift = (x, y, w, h, c, k) => pixels([[x, y, w, h, c]], [[x + w / 2 - 1, y, 2, h, k], [x, y + 3, w, 2, k], [x + w / 2 - 3, y - 2, 2, 2, k], [x + w / 2 + 1, y - 2, 2, 2, k]]);
  return `${rect([0, 2, 320, 1, INK])}${lights}<g class="snow">${snow.map(rect).join('')}</g>
  ${pixels([[17, 156, 6, 7, '#8a5a34'], [17, 114, 6, 7, T], [13, 121, 14, 8, T], [10, 129, 20, 10, T], [6, 139, 28, 17, T]], [[17, 121, 6, 1, T], [13, 129, 14, 1, T], [10, 139, 20, 1, T], [9, 144, 9, 1, '#4fc95f'], [20, 134, 7, 1, '#4fc95f'], ...orn])}
  ${pixels([[17, 109, 6, 4, '#ffd23e'], [19, 107, 2, 8, '#ffd23e']], [[17, 109, 6, 4, '#ffd23e']])}
  ${gift(38, 152, 14, 11, '#d8372f', '#ffd23e')}${gift(276, 150, 16, 13, '#2b66c4', '#fff')}${gift(296, 154, 12, 9, '#f2b632', '#d8372f')}`;
}
function room(month) {
  const season = VIEW[month - 1];
  const books = [[256, 0], [262, 1], [268, 2], [276, 3], [284, 4], [290, 1]].map(([x, k]) => [x, 24, 5, 13, Object.values(SHIRT)[k]]);
  const tiles = Array.from({length: 40}, (_, i) => [(i % 10) * 32 + (Math.floor(i / 10) % 2) * 16, 102 + Math.floor(i / 10) * 19, 16, 19, '#dfbd8c']);
  return `<svg class="room" viewBox="0 0 320 176" shape-rendering="crispEdges" aria-hidden="true">
  ${[[0, 0, 320, 98, '#fbeccd'], [0, 98, 320, 4, '#b9824a'], [0, 102, 320, 74, '#e8cb9d'], ...tiles].map(rect).join('')}
  ${pixels([[84, 8, 152, 50, '#fff']], [...OUT[season], [158, 12, 3, 42, '#fff'], [84, 58, 152, 1, INK], [80, 59, 160, 4, '#d9a35f'], [80, 63, 160, 1, INK]])}
  ${pixels([[18, 14, 18, 18, '#fff']], [[26, 17, 2, 7, INK], [26, 23, 5, 2, '#b8402f']])}
  ${pixels([[46, 12, 24, 22, '#fff']], [[46, 12, 24, 5, '#b8402f']])}<text x="58" y="31" text-anchor="middle" font-family="Jua,sans-serif" font-size="13" fill="${INK}">${month}</text>
  ${pixels([[250, 38, 52, 3, '#b9824a'], ...books])}
  ${teamSign(249, 6)}
  ${month === 12 ? xmasRoom() : pixels([[12, 146, 14, 16, '#b8402f']]) + pixels([[9, 128, 7, 16, '#389150'], [16, 120, 6, 24, '#58b368'], [22, 130, 7, 14, '#389150']])}
  </svg>`;
}
const SPOT = [[7, 46], [128, 46], [249, 46], [67, 108], [189, 108]]; // 책상 자리(320×176 기준)

const ownerChips = () => `<div class="row faces"><button class="chip" data-owner="" aria-pressed="${!ui.owner}">모두</button>${DATA.people.map(p => `<button class="chip" data-owner="${p.id}" style="${color(p.id)}" aria-pressed="${ui.owner === p.id}">${face(p.id)}${esc(p.short)}</button>`).join('')}</div>`;

function drawOffice(all, q) {
  const s = ui.month, xmas = s === 12, inS = x => monthsOf(x).includes(s), own = x => !ui.owner || x.owner === ui.owner, find = x => hit(q, x.name);
  const col = items('collects').filter(x => !isDone(x)).sort(byDue);
  const job = x => `<button data-open="${esc(x.id)}" style="${color(x.owner)}">${face(x.owner)}<span><b>${esc(x.name)}${mineTag(x)}</b><small>${esc(projName(x.owner))} · ${monthText(x)}${x.due ? ' · 마감 ' + esc(x.due) : ''}</small></span></button>`;
  const due = x => `<button class="due" data-view="collect" data-at="${esc(x.id)}" style="${color(x.owner)}">${face(x.owner)}<span><b>${esc(x.name)} 마감${mineTag(x)}</b><small>${esc(projName(x.owner))} · ${dueText(x.due)} · ${esc(x.got)}/${esc(x.all)}곳</small></span></button>`;
  const jobs = all.filter(own).filter(q ? find : inS), dues = col.filter(own).filter(q ? find : x => dueIn(x, s));
  const who = DATA.people.find(p => p.id === ui.owner);
  $('#work').innerHTML = `<div class="pick"><b class="year">${YEAR}년</b><div class="seasons" role="group" aria-label="달 고르기">${MONTHS.map(m => `<button data-month="${m}" aria-pressed="${m === s}">${m}월</button>`).join('')}</div></div>
  <div class="office${xmas ? ' xmas' : ''}">${room(s)}${DATA.people.map((p, i) => {
    const w = all.filter(x => x.owner === p.id && inS(x)), c = col.filter(x => x.owner === p.id && dueIn(x, s)), n = w.length + c.length, mood = Math.min(2, n);
    const say = needAsk(p) ? '어떤 일인가요?' : c.length ? `${+c[0].due.slice(8)}일 마감!` : [xmas ? '메리 크리스마스' : '쉬는 달', '집중', '바빠요!'][mood];
    return `<button class="desk${i === 2 ? ' last' : ''} m${mood}${ui.owner === p.id ? ' on' : ''}" ${needAsk(p) ? `data-ask="${p.id}"` : `data-owner="${ui.owner === p.id ? '' : p.id}" aria-pressed="${ui.owner === p.id}"`} aria-label="${esc(p.name)}, ${s}월 할 일 ${n}건" style="left:${SPOT[i][0] / 3.2}%;top:${SPOT[i][1] / 1.76}%;--w:${i * -.13}s">${worker(p, mood, n, xmas)}<span class="talk${c.length ? ' red' : ''}">${say}</span></button>`;
  }).join('')}</div>
  <h2 class="now">${q ? '찾은 일' : `${YEAR}년 ${s}월${who ? ', ' + esc(who.name) : '에 할 일'}`} <span>${jobs.length + dues.length}건</span></h2>
  <div class="jobs">${dues.map(due).join('') + jobs.map(job).join('') || `<p class="empty">${q ? '맞는 일이 없어요.' : ui.own && !all.length ? '캐릭터를 눌러 어떤 일인지 알려 주세요.' : '이 달에는 할 일이 없어요.'}</p>`}</div>`;
}

// 첫 화면 그림은 철과 상관없이 기본 사무실
const miniOffice = () => `<div class="mini">${room(4)}${EXAMPLE.map((p, i) => `<span style="left:${SPOT[i][0] / 3.2}%;top:${SPOT[i][1] / 1.76}%">${worker(p, [1, 2, 1, 1, 0][i], [2, 4, 1, 2, 0][i])}</span>`).join('')}</div>`;
