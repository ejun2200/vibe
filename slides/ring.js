// 기다리는 동안 보는 예시: 12월 연수에서 만든 회전 캐러셀(ring.js)을 슬라이드 크기에 맞춘 것
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Pastel pink, lavender and butter yellow, each card a long run through
  // four soft tones with its own light on top.
  const LOOKS = [
    { tones: ['#fde4ec', '#f9cada', '#f3b1c8', '#ea9bb9'], angle: 168, glow: '#f3b1c8',
      light: 'linear-gradient(64deg, transparent 30%, rgba(255,255,255,0.42) 48%, transparent 64%)' },
    { tones: ['#efe6fc', '#ddcdf7', '#c9b3ef', '#b69fe6'], angle: 205, glow: '#c9b3ef',
      light: 'linear-gradient(20deg, rgba(255,255,255,0.45) 0%, transparent 40%)' },
    { tones: ['#fff7d9', '#feebad', '#fadd88', '#f4cd72'], angle: 180, glow: '#fadd88',
      light: 'linear-gradient(180deg, transparent 50%, rgba(255,255,255,0.4) 78%, transparent 100%)' },
    { tones: ['#fcd9e7', '#f0caf0', '#dbc1f4', '#c8b6f0'], angle: 145, glow: '#e4c3f2',
      light: 'linear-gradient(325deg, rgba(255,255,255,0.4) 0%, transparent 46%)' },
    { tones: ['#fff2cc', '#fde0c8', '#f9cad3', '#f1b6d3'], angle: 190, glow: '#f9cad3',
      light: 'linear-gradient(232deg, transparent 18%, rgba(255,255,255,0.38) 34%, transparent 50%)' },
    { tones: ['#ebe2fc', '#f1def2', '#fae6cd', '#fbeaa9'], angle: 160, glow: '#f1def2',
      light: 'linear-gradient(110deg, rgba(255,255,255,0.4) 0%, transparent 42%)' },
  ];

  /* where a card stands at distance a from the front, in half-card steps */
  const PATH = {
    x: [0, 0.56, 1.02, 1.36, 1.62, 1.78],
    z: [0, -0.28, -0.62, -1.0, -1.35, -1.6],
    turn: [0, 34, 56, 72, 82, 88],
    fade: [1, 1, 1, 0.97, 0.85, 0],
    stretch: [1, 1, 1, 1.06, 1.18, 1.3],
  };
  const along = (p, a) => {
    const u = Math.max(0, Math.min(p.length - 1, a * 2));
    const i = Math.min(p.length - 2, Math.floor(u)), t = u - i;
    const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  };
  const wrap = (v, k) => ((v % k) + k) % k;
  const bezier = (x1, y1, x2, y2) => {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t, sy = t => ((ay * t + by) * t + cy) * t;
    return x => {
      let lo = 0, hi = 1, t = x;
      for (let k = 0; k < 24; k++) { const v = sx(t); if (Math.abs(v - x) < 1e-5) break; v < x ? (lo = t) : (hi = t); t = (lo + hi) / 2; }
      return sy(t);
    };
  };
  const SPIN = bezier(0.08, 0.82, 0.17, 1);
  const SETTLE = bezier(0.2, 0.8, 0.2, 1);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = k => String(k).padStart(2, '0');
  const ARROW = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

  const doCopy = it => copy('g_' + it.key); // deck.js 의 복사

  let paletteAt = 0;

  const makeRing = (host, sec) => {
    const real = sec.items.map(c => ({ ...c, look: LOOKS[paletteAt++ % LOOKS.length] }));
    const m = real.length;
    // A ring needs at least five places to read as a ring: short sections
    // repeat their cards around it.
    const reps = Math.max(1, Math.ceil(5 / m));
    const items = Array.from({ length: m * reps }, (_, k) => ({ ...real[k % m], ri: k % m }));
    const n = items.length;

    const stage = document.createElement('div');
    stage.className = 'ring-stage';
    stage.setAttribute('role', 'region');
    stage.setAttribute('aria-roledescription', 'carousel');
    stage.setAttribute('aria-label', sec.name + ' 예시');
    stage.innerHTML = '<div class="ring-band t" aria-hidden="true"></div><div class="ring-band b" aria-hidden="true"></div><div class="ring-axis"></div>';
    const bar = document.createElement('div');
    bar.className = 'ring-bar';
    bar.innerHTML = `<p aria-live="polite"><span class="cnt"></span><span class="cur"></span></p>
      <div class="arrows">
        <button type="button" class="abtn prev" aria-label="이전 예시" style="--to:-140%;--from:140%"><span class="trk" aria-hidden="true">${ARROW('M19 12H5M12 19l-7-7 7-7')}${ARROW('M19 12H5M12 19l-7-7 7-7')}</span></button>
        <button type="button" class="abtn next" aria-label="다음 예시" style="--to:140%;--from:-140%"><span class="trk" aria-hidden="true">${ARROW('M5 12h14M12 5l7 7-7 7')}${ARROW('M5 12h14M12 5l7 7-7 7')}</span></button>
      </div>`;
    host.append(stage, bar);

    const axis = stage.querySelector('.ring-axis');
    const bands = stage.querySelectorAll('.ring-band');
    const cnt = bar.querySelector('.cnt'), cur = bar.querySelector('.cur');

    const cards = items.map((it, i) => {
      const el = document.createElement('article');
      el.className = 'rcard';
      const [a, b, c, d] = it.look.tones;
      // A see-through pastel wash, no grain, no highlight streak.
      const t = h => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},0.72)`;
      el.style.backgroundImage = `linear-gradient(${it.look.angle}deg, ${t(a)} 0%, ${t(b)} 34%, ${t(c)} 68%, ${t(d)} 100%)`;
      const dots = Array.from({ length: m }, (_, k) => `<i class="${k === it.ri ? 'on' : ''}"></i>`).join('');
      el.innerHTML = `<img class="rprev" src="img/ex/${esc(it.key)}.jpg" alt="" loading="lazy" decoding="async" draggable="false" onerror="this.remove()"><div class="in">
        <div class="hd"><span class="rtag">${esc(it.tag)}</span><span class="rdots" aria-hidden="true">${dots}</span></div>
        <div class="mid">
          <h3 class="rttl">${esc(it.title)}</h3>
          <p class="rblurb">${esc(it.blurb)}</p>
          ${it.note ? `<p class="rnote">${esc(it.note)}</p>` : ''}
        </div>
        <div class="rbtns">
          <a class="rbtn open" href="${esc(it.href)}" target="_blank" rel="noopener">열어 보기 ↗</a>
          <button class="rbtn copy" type="button">프롬프트 복사</button>
        </div></div>`;
      // On a side card the buttons just bring that card to the front.
      el.querySelector('.rbtn.copy').addEventListener('click', e => { if (i !== front) return; e.stopPropagation(); doCopy(it); });
      el.querySelector('.rbtn.open').addEventListener('click', e => { if (i !== front || drag.moved) { e.preventDefault(); return; } e.stopPropagation(); });
      el.addEventListener('click', () => pick(i));
      axis.appendChild(el);
      return el;
    });

    /* ---- sizing ---- */
    let W = 280, H = 364;
    const fit = () => {
      W = 330; H = 404; // 1280×720 화면에 맞춘 크기
      stage.style.height = H + 44 + 'px';
      stage.style.perspective = W * 3.4 + 'px';
      stage.style.setProperty('--w', W + 'px');
      render(true);
    };

    /* ---- the one number every card follows ---- */
    let pos = 0, vel = 0, lastPos = 0, lastT = performance.now(), front = -1, anim = null;
    const render = force => {
      const now = performance.now(), dt = Math.max(1, now - lastT);
      vel = vel * 0.6 + ((pos - lastPos) / dt) * 1000 * 0.4; lastPos = pos; lastT = now;
      cards.forEach((el, i) => {
        const q = wrap(i - pos + n / 2, n) - n / 2, a = Math.abs(q), s = q < 0 ? -1 : 1;
        const x = s * along(PATH.x, a) * W, z = along(PATH.z, a) * W;
        el.style.width = W + 'px'; el.style.height = H + 'px';
        el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(2)}px, 0, ${z.toFixed(2)}px) rotateY(${(-s * along(PATH.turn, a)).toFixed(2)}deg) scaleX(${along(PATH.stretch, a).toFixed(4)})`;
        el.style.opacity = Math.max(0, Math.min(1, along(PATH.fade, a)));
        el.style.zIndex = 100 - Math.round(a * 10);
        const blur = Math.min(5, Math.abs(vel) * (0.35 + a) * 1.1);
        el.style.filter = blur < 0.35 ? 'none' : `blur(${blur.toFixed(2)}px)`;
      });
      const f = wrap(Math.round(pos), n);
      if (f !== front || force === true) {
        front = f;
        cards.forEach((el, i) => {
          const on = i === f;
          el.classList.toggle('front', on);
          el.setAttribute('aria-hidden', on ? 'false' : 'true');
          el.querySelectorAll('.rbtn').forEach(b => (b.tabIndex = on ? 0 : -1));
        });
        bands.forEach(b => (b.style.color = items[f].look.glow));
        cnt.textContent = `${pad(items[f].ri + 1)} / ${pad(m)}`;
        cur.textContent = `${items[f].tag} · ${items[f].title}`;
      }
    };
    const tick = () => { render(); if (!anim && Math.abs(vel) > 0.01) requestAnimationFrame(tick); };

    const animateTo = (to, dur, ease) => {
      if (reduce) { pos = to; anim = null; vel = 0; render(); return; }
      const from = pos, t0 = performance.now(), me = {};
      anim = me;
      const loop = () => {
        if (anim !== me) return;
        const k = Math.min(1, (performance.now() - t0) / dur);
        pos = from + (to - from) * ease(k);
        if (k >= 1) anim = null;
        render();
        requestAnimationFrame(anim === me ? loop : tick);
      };
      requestAnimationFrame(loop);
    };
    const goTo = to => animateTo(to, 1500, SPIN);
    const step = d => goTo(Math.round(pos) + d);
    const pick = i => {
      if (drag.moved || i === front) return;
      touched();
      let d = wrap(i - Math.round(pos), n);
      if (d > n / 2) d -= n;
      if (d !== 0) goTo(Math.round(pos) + d);
    };

    /* ---- autoplay: only while seen, not held, and never again once the
       visitor has turned this ring themselves ---- */
    let inView = false, held = false, user = false, timer = null;
    const sync = () => {
      clearInterval(timer); timer = null;
      if (!reduce && inView && !held && !user) timer = setInterval(() => step(1), 4200);
    };
    const touched = () => { user = true; sync(); };
    new IntersectionObserver(([e]) => { inView = e.intersectionRatio >= 0.5; sync(); }, { threshold: [0, 0.5, 1] }).observe(stage);

    /* ---- drag ---- */
    const drag = { on: false, x: 0, start: 0, moved: false };
    stage.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      anim = null;
      Object.assign(drag, { on: true, x: e.clientX, start: pos, moved: false });
      held = true; sync();
    });
    stage.addEventListener('pointermove', e => {
      if (!drag.on) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5 && !drag.moved) { drag.moved = true; touched(); try { stage.setPointerCapture(e.pointerId); } catch (_) {} }
      if (drag.moved) { pos = drag.start - dx / (W * 1.1); render(); }
    });
    const up = () => {
      if (!drag.on) return;
      drag.on = false; held = false; sync();
      if (!drag.moved) { if (!anim && pos !== Math.round(pos)) animateTo(Math.round(pos), 600, SETTLE); return; }
      animateTo(Math.round(pos + Math.max(-2, Math.min(2, vel * 0.18))), 900, SETTLE);
      setTimeout(() => (drag.moved = false), 0);
    };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { held = true; sync(); } });
    stage.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !drag.on) { held = false; sync(); } });
    bar.querySelector('.prev').addEventListener('click', () => { touched(); step(-1); });
    bar.querySelector('.next').addEventListener('click', () => { touched(); step(1); });

    new ResizeObserver(fit).observe(stage);
    fit();
  };

  const hosts = [...document.querySelectorAll('#rings > div')], tabs = [...document.querySelectorAll('#rtabs button')];
  hosts.forEach((h, i) => makeRing(h, EXAMPLES[i]));
  tabs.forEach((b, i) => b.addEventListener('click', () => {
    hosts.forEach((h, j) => (h.hidden = j !== i));
    tabs.forEach((x, j) => x.setAttribute('aria-pressed', j === i));
  }));
})();
