/* 부채처럼 펼쳐지는 유리 카드. 이 연수를 위해 새로 만들었다.
   fan(자리, 카드 목록, 이름)으로 만든다. 카드: {tag, title, blurb, art(SVG), buttons(HTML)}
   가운데에서 떨어진 정도(--d)만 여기서 정하고, 놓이는 자리와 움직임은 style.css가 맡는다. */
function fan(host, list, label) {
  const n = list.length;
  let now = 0;
  host.innerHTML = `<div class="fan" tabindex="0" role="region" aria-roledescription="카드 넘기기" aria-label="${esc(label)}">${list.map((c, i) =>
    `<article class="leaf tone${i % 6}"><div class="leaf-in"><div class="leaf-art" aria-hidden="true">${c.art || ''}</div><span class="leaf-tag">${esc(c.tag)}</span><h3>${esc(c.title)}</h3><p>${esc(c.blurb)}</p><div class="leaf-btns">${c.buttons}</div></div></article>`).join('')}</div>
    <div class="fan-bar"><button type="button" class="btn" aria-label="이전 카드">←</button><p aria-live="polite"></p><button type="button" class="btn" aria-label="다음 카드">→</button></div>`;
  const stage = host.querySelector('.fan'), leaves = [...stage.children], [before, after] = host.querySelectorAll('.fan-bar button');

  // 가운데 카드에서 몇 칸 떨어졌는지. 끝과 처음은 이어진다
  const gap = (i, at) => { const d = (((i - at) % n) + n) % n; return d > n / 2 ? d - n : d; };
  function place(at, live) {
    leaves.forEach((el, i) => {
      const d = gap(i, at), old = parseFloat(el.style.getPropertyValue('--d'));
      const across = Math.abs(d - old) > n / 2; // 반대쪽 끝으로 옮겨 가는 카드는 날아가지 않고 새로 나타난다
      el.classList.toggle('still', live || across);
      el.style.setProperty('--d', d.toFixed(3));
      el.style.setProperty('--a', Math.abs(d).toFixed(3));
      el.style.zIndex = 10 - Math.round(Math.abs(d) * 2);
      el.classList.toggle('away', Math.abs(d) > 2.4);
      if (across && !live) el.animate({opacity: [0, 1]}, 350);
    });
  }
  function show(i) {
    now = ((i % n) + n) % n;
    place(now);
    leaves.forEach((el, k) => { el.classList.toggle('front', k === now); el.firstElementChild.inert = k !== now; });
    host.querySelector('.fan-bar p').textContent = `${now + 1} / ${n}  ${list[now].title}`;
  }
  before.onclick = () => show(now - 1);
  after.onclick = () => show(now + 1);
  stage.addEventListener('keydown', e => {
    const step = {ArrowLeft: -1, ArrowRight: 1}[e.key];
    if (step) { e.preventDefault(); show(now + step); }
  });

  // 끌어서 넘기기
  let from = null, moved = false;
  stage.addEventListener('pointerdown', e => { if (e.button === 0) { from = e.clientX; moved = false; } });
  stage.addEventListener('pointermove', e => {
    if (from === null) return;
    const dx = e.clientX - from;
    if (!moved && Math.abs(dx) < 8) return;
    if (!moved) { moved = true; stage.setPointerCapture(e.pointerId); }
    place(now - Math.max(-1.5, Math.min(1.5, dx / 240)), true);
  });
  const drop = e => {
    if (from === null) return;
    const dx = e.clientX - from; from = null;
    if (moved) show(e.type === 'pointerup' && Math.abs(dx) > 50 ? now - Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / 240)) : now);
  };
  stage.addEventListener('pointerup', drop);
  stage.addEventListener('pointercancel', drop);
  stage.addEventListener('pointerleave', e => { if (!moved) from = null; });
  stage.addEventListener('click', e => {
    if (moved) { moved = false; e.stopPropagation(); return; }
    const i = leaves.indexOf(e.target.closest('.leaf'));
    if (i >= 0 && i !== now) show(i); // 옆 카드를 누르면 앞으로 온다
  });
  show(0);
}
