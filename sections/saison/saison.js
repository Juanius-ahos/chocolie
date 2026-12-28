/* Lab, Noël 2026: the decor around the four cards. parts.js still runs the fan and the turn; this adds
   - snow: two transparent canvases (many small flakes behind, a few large soft ones in front), drifting on a slow
     wind, parted by the mouse; it only runs while the section is on screen; reduced motion gets a still scatter;
   - ornaments hanging from the top edge, each swinging at its own pace (a longer string swings slower), and a
     harder swing when the mouse brushes one (or a finger taps it);
   - large faint snowflakes turning very slowly, gold sparkles that twinkle;
   - snow resting on each card's top edge, settling as the section arrives. */
(() => {
  'use strict';
  const sec = document.querySelector('.saison2');
  if (!sec) return;
  const C = window.CHOC || {}, G = window.gsap, reduce = !!C.reduce, phone = C.phone || (() => false);
  const layer = sec.querySelector('.xmas');
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- shapes ---------- */
  const ARM = 'M0 0V-44M0-27l-12-11M0-27l12-11M0-13l-8-8M0-13l8-8';
  const flakeSvg = w => `<svg viewBox="-50 -50 100 100" focusable="false"><g fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${
    [0, 60, 120, 180, 240, 300].map(a => `<path transform="rotate(${a})" d="${ARM}"/>`).join('')}</g></svg>`;
  const sparkSvg = '<svg viewBox="0 0 20 20" focusable="false"><path fill="currentColor" d="M10 0c.9 6.4 2.7 8.2 10 10-7.3 1.8-9.1 3.6-10 10-.9-6.4-2.7-8.2-10-10 7.3-1.8 9.1-3.6 10-10Z"/></svg>';
  const COL = {
    gold:  ['#f0d48f', '#c99a3d', '#7a5718'],
    cream: ['#ffffff', '#f3e7d8', '#c2ab90'],
    choc:  ['#c0703f', '#8f3d16', '#461b07']
  };
  let uid = 0;
  const bauble = (d, kind) => {
    const [hi, mid, lo] = COL[kind], id = 'b' + (++uid), r = d / 2, cw = d * 0.34, ch = d * 0.16, cy = 7 + ch + r - 1.5;
    let band = '';
    if (kind === 'choc') {   // a drizzle of white chocolate, like the Snow Bomb
      const pts = []; for (let i = 0; i <= 8; i++) pts.push(`${(r - r * 0.92) + i * (r * 1.84 / 8)},${cy - r * 0.08 + (i % 2 ? r * 0.16 : -r * 0.16)}`);
      band = `<polyline points="${pts.join(' ')}" fill="none" stroke="#f6ecdf" stroke-width="${Math.max(1.4, d * 0.035)}" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>`;
    } else if (kind !== 'gold') {   // a gold ring around the middle
      band = `<ellipse cx="${r}" cy="${cy}" rx="${r * 0.985}" ry="${r * 0.2}" fill="none" stroke="#d9b45e" stroke-width="${Math.max(1.4, d * 0.05)}"/>`;
    }
    return `<svg width="${d}" height="${cy + r}" viewBox="0 0 ${d} ${cy + r}" focusable="false">
      <defs><radialGradient id="${id}" cx="34%" cy="30%" r="78%"><stop offset="0" stop-color="${hi}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient>
      <linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="#7a5718"/><stop offset=".35" stop-color="#ecd08a"/><stop offset=".6" stop-color="#a87b2b"/><stop offset=".85" stop-color="#e2c27a"/><stop offset="1" stop-color="#7a5718"/></linearGradient></defs>
      <circle cx="${r}" cy="3.4" r="3" fill="none" stroke="#c99a3d" stroke-width="1.3"/>
      <rect x="${r - cw / 2}" y="6" width="${cw}" height="${ch}" rx="1.4" fill="url(#${id}c)"/>
      <circle cx="${r}" cy="${cy}" r="${r}" fill="url(#${id})"/>${band}
      <ellipse cx="${r * 0.66}" cy="${cy - r * 0.42}" rx="${r * 0.24}" ry="${r * 0.13}" transform="rotate(-38 ${r * 0.66} ${cy - r * 0.42})" fill="#fff" opacity=".6"/>
    </svg>`;
  };

  /* ---------- where things go: x and y as a share of the section, sizes for a 1440 px wide screen ---------- */
  const WIDE = {
    orn: [[15, .12, 58, 'gold'], [22.5, .21, 40, 'cream'], [30, .07, 70, 'choc'], [50, .15, 46, 'choc'], [66, .05, 36, 'gold'], [73, .18, 62, 'cream'], [81, .1, 44, 'choc']],
    flakes: [[-5, 58, 380, 1], [84, -10, 300, 1], [42, 70, 190, .9]],
    sparks: [[8, 20, 14], [38, 12, 11], [44, 36, 16], [61, 30, 12], [92, 24, 15], [6, 86, 12], [35, 80, 16], [92, 80, 11]]
  };
  // a phone: the title is on the left of one short row, the ornaments hang beside it from under the bar
  const PHONE = {
    orn: [[59, .09, 30, 'cream'], [75, .13, 44, 'choc'], [91, .1, 34, 'gold']],
    flakes: [[-22, 60, 230, 1], [68, 34, 150, .9]],
    sparks: [[49, 17, 9], [95, 21, 10], [3.5, 60, 10], [96, 72, 9]]
  };
  const NARROW = {
    orn: [[64, .1, 34, 'gold'], [79, .15, 44, 'choc'], [92, .08, 30, 'cream']],
    flakes: [[-22, 60, 230, 1], [68, 34, 150, .9]],
    sparks: [[58, 6, 10], [90, 32, 12], [8, 62, 10], [86, 96, 11]]
  };
  let lastW = 0, lastH = 0, tweens = [];
  function build() {
    if (sec.clientWidth === lastW && sec.clientHeight === lastH) return;
    lastW = sec.clientWidth; lastH = sec.clientHeight;
    const narrow = lastW < 700 || phone();
    tweens.forEach(t => t.kill()); tweens = [];
    layer.querySelectorAll('.orn,.big-flake,.spark').forEach(n => n.remove());
    const set = phone() ? PHONE : narrow ? NARROW : WIDE, W = sec.clientWidth, H = sec.clientHeight;
    const k = Math.max(0.75, Math.min(1.3, W / 1440)) * (narrow ? 1.25 : 1);
    set.flakes.forEach(([x, y, s, o]) => {
      const el = document.createElement('div');
      el.className = 'big-flake';
      el.style.cssText = `left:${x}%;top:${y}%;width:${s * k}px;height:${s * k}px;opacity:${o}`;
      el.innerHTML = flakeSvg(2.2);
      layer.appendChild(el);
      if (G && !reduce) tweens.push(G.to(el, { rotation: 360, duration: rnd(140, 220), ease: 'none', repeat: -1 }));
    });
    set.sparks.forEach(([x, y, s]) => {
      const el = document.createElement('div');
      el.className = 'spark';
      el.style.cssText = `left:${x}%;top:${y}%;--s:${s * k}px`;
      el.innerHTML = sparkSvg;
      layer.appendChild(el);
      if (G && !reduce) tweens.push(G.fromTo(el, { scale: 0.45, opacity: 0.35 }, { scale: 1, opacity: 1, duration: rnd(1.2, 2.2), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: rnd(0, 2) }));
    });
    /* An ornament never sits on the logo, the menu, Commander, the words or the cards. One whose thread would cross
       the logo (it shows through the letters) moves to its right and the next keep clear of it; one behind the menu
       hangs just below it; one with too little room above the words or the cards gets a shorter thread, or is left out. */
    const S = sec.getBoundingClientRect();
    const rel = r => ({ l: r.left - S.left, r: r.right - S.left, t: r.top - S.top, b: r.bottom - S.top });
    const bar = document.querySelector('.bar, .top'), barTop = bar ? bar.getBoundingClientRect().top : 0;
    // the header is fixed: it lies over the top of the section when the section reaches the top of the screen
    const head = n => { const r = n.getBoundingClientRect(); return { l: r.left - S.left, r: r.right - S.left, t: r.top - barTop, b: r.bottom - barTop }; };
    const marks = bar ? (phone() ? [bar] : [...bar.querySelectorAll('a, nav, button')])   // a phone's bar is one solid pill
      .filter(n => n.offsetWidth && n.offsetHeight).map(head) : [];
    const mark = bar && bar.querySelector('.mark'), logo = mark && mark.offsetWidth ? head(mark) : null;
    const boxes = [...sec.querySelectorAll('.saison__txt > *')].map(n => { const g = document.createRange(); g.selectNodeContents(n); return rel(g.getBoundingClientRect()); });
    // the top of the cards once the fan is open, snow included (parts.js: cards centred in .fan, a 2x2 cluster under 560 px)
    const fan = sec.querySelector('.fan'), card = sec.querySelector('.fan__card:not(.is-open)');
    if (fan && card) {
      const f = rel(fan.getBoundingClientRect());
      const cw = card.offsetWidth, n = fan.children.length, cols = n > 4 && !phone() ? 3 : fan.clientWidth < 560 || phone() ? 2 : 0, rows = cols && Math.ceil(n / cols);
      boxes.push({ ...f, t: (f.t + f.b) / 2 - (cols ? card.offsetHeight * ((rows - 1) * 0.52 + 0.5) + cw * 0.16 : cw * 0.86) });
    }
    let prev = null;
    set.orn.forEach(([x, len, d, kind], i) => {
      const D = Math.round(d * k), tall = 5.5 + D * 1.16;   // the drawing's height, loop to the bottom of the ball
      let X = x / 100 * W, L = Math.round(len * H);
      if (logo && X > logo.l - 16 && X < logo.r + 16) X = logo.r + 16;
      if (prev) X = Math.max(X, prev.X + (prev.D + D) / 2 + 6);
      const l = X - D / 2 - 14, r = X + D / 2 + 14;
      const onHead = () => marks.filter(m => l < m.r && m.l < r && L < m.b + 10 && m.t - 10 < L + tall);
      onHead().forEach(m => { L = Math.max(L, m.b + 10); });
      const floor = Math.min(...boxes.filter(b => l < b.r && b.l < r).map(b => b.t - 14));
      if (L + tall > floor) L = Math.floor(floor - tall - (phone() ? 0 : [0, 24, 10][i % 3]));
      if (L < 8 || onHead().length) return;
      prev = { X, D };
      const el = document.createElement('div');
      el.className = 'orn';
      el.style.cssText = `left:${X}px;margin-left:${-D / 2}px`;
      el.innerHTML = `<div class="orn__k"><i class="orn__str" style="height:${L}px"></i>${bauble(D, kind)}</div>`;
      layer.appendChild(el);
      if (!G || reduce) return;
      const a = rnd(1.6, 3.2), T = 1.6 + Math.sqrt(L + D) * 0.09;
      const swing = G.fromTo(el, { rotation: -a }, { rotation: a, duration: T, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      swing.progress(Math.random());
      tweens.push(swing);
      const kick = el.firstElementChild, ball = el.querySelector('svg');
      const push = dir => {
        G.killTweensOf(kick);
        G.timeline().to(kick, { rotation: dir * rnd(9, 14), duration: 0.32, ease: 'power2.out' })
          .to(kick, { rotation: 0, duration: 2.6, ease: 'elastic.out(1, 0.28)' });
      };
      // a rotation to the right (clockwise) swings the ball to the left, so a push to the right is a negative angle
      ball.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') push(e.movementX >= 0 ? -1 : 1); });
      ball.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') push(Math.random() < 0.5 ? -1 : 1); });
    });
    if (!running) tweens.forEach(t => t.pause());
  }

  /* ---------- snow ---------- */
  const back = sec.querySelector('.snow--back'), front = sec.querySelector('.snow--front');
  const cb = back.getContext('2d'), cf = front.getContext('2d');
  /* White snow on a cream page: each flake carries its own soft warm shade, baked once into two small pictures (a round
     one and a six-armed crystal), so the canvas only ever copies them. */
  const bake = paint => {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = 128;
    g.translate(64, 64); g.shadowColor = 'rgba(124,76,44,.55)'; g.shadowBlur = 14; g.shadowOffsetY = 5;
    paint(g);
    return c;
  };
  const round = bake(g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 36, 0, 7); g.fill(); });
  const crystal = bake(g => {
    g.strokeStyle = '#fff'; g.lineWidth = 7.5; g.lineCap = g.lineJoin = 'round';
    const p = new Path2D(), arm = new Path2D('M0 0V-44M0-27l-12-11M0-27l12-11');
    for (let a = 0; a < 360; a += 60) p.addPath(arm, new DOMMatrix().rotate(a));
    g.stroke(p);
  });
  let W = 0, H = 0, flakes = [], mx = -1e4, my = -1e4, running = false, last = 0, clock = 0;
  const flake = (isFront, y) => {
    const z = isFront ? rnd(0.8, 1) : Math.pow(Math.random(), 1.6) * 0.75;
    const r = isFront ? rnd(5, 8.5) : 1.5 + z * 3.6, star = isFront ? Math.random() < 0.6 : r > 3.6 && Math.random() < 0.4;
    return { front: isFront, z, x: rnd(-20, W + 20), y: y == null ? rnd(-40, -8) : y,
      r: star ? r * (isFront ? 1.45 : 2) : r, star, spin: rnd(-0.5, 0.5), vy: isFront ? rnd(55, 85) : 16 + z * 60,
      amp: 6 + z * 20, fq: rnd(0.4, 1.1), ph: rnd(0, 6.28), a: isFront ? rnd(0.85, 1) : 0.6 + z * 0.5, px: 0 };
  };
  function size() {
    const r = sec.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const nw = Math.round(r.width), nh = Math.round(r.height);
    if (nw === W && nh === H) return;
    W = nw; H = nh;
    for (const [c, g] of [[back, cb], [front, cf]]) { c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
    const narrow = W < 700 || phone(), n = Math.round(W * H / (narrow ? 5200 : 5600)), nf = narrow ? 4 : 9;
    flakes = [];
    for (let i = 0; i < n; i++) flakes.push(flake(false, rnd(0, H)));
    for (let i = 0; i < nf; i++) flakes.push(flake(true, rnd(0, H)));
  }
  function draw() {
    cb.clearRect(0, 0, W, H); cf.clearRect(0, 0, W, H);
    for (const f of flakes) {
      const g = f.front ? cf : cb, x = f.x + Math.sin(clock * f.fq + f.ph) * f.amp + f.px, s = f.r * 3.6;
      g.globalAlpha = Math.min(1, f.a);
      if (f.star) {
        g.save(); g.translate(x, f.y); g.rotate(f.ph + clock * f.spin);
        g.drawImage(crystal, -s / 2, -s / 2, s, s); g.restore();
      } else g.drawImage(round, x - s / 2, f.y - s / 2, s, s);
    }
  }
  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t; clock += dt;
    const wind = 10 * Math.sin(clock * 0.13) + 5 * Math.sin(clock * 0.37);
    for (const f of flakes) {
      f.y += f.vy * dt;
      f.x += wind * (0.4 + f.z) * dt;
      const dx = f.x + f.px - mx, dy = f.y - my, d2 = dx * dx + dy * dy;
      if (d2 < 12100) { const d = Math.sqrt(d2) || 1; f.px += (dx / d) * (1 - d / 110) * 260 * dt; }
      f.px *= 1 - Math.min(1, 1.6 * dt);
      if (f.y > H + 12) { Object.assign(f, flake(f.front)); }
      if (f.x < -40) f.x += W + 80; else if (f.x > W + 40) f.x -= W + 80;
    }
    draw();
    requestAnimationFrame(frame);
  }
  // off screen everything rests, the ornaments and the sparkles too: a phone would go on drawing them behind the landing
  const start = () => { if (running || reduce) return; running = true; last = 0; tweens.forEach(t => t.resume()); requestAnimationFrame(frame); };
  const stop = () => { running = false; tweens.forEach(t => t.pause()); };
  sec.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = sec.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }, { passive: true });
  sec.addEventListener('pointerleave', () => { mx = my = -1e4; });

  /* ---------- snow on the cards ---------- */
  const caps = [...sec.querySelectorAll('.fan__inner')].map(inner => {
    const s = document.createElement('span');
    s.className = 'fan__snow';
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<i></i>';
    inner.appendChild(s);
    return s.firstChild;
  });

  const ready = () => {
    build(); size();
    if (reduce) draw();
    let near = false, menu = false;
    const weigh = () => (near && !menu ? start() : stop());
    new IntersectionObserver(es => es.forEach(e => { near = e.isIntersecting; weigh(); }), { rootMargin: '120px 0px' }).observe(sec);
    addEventListener('menu', e => { menu = e.detail; weigh(); });   // it also rests behind the open menu (menu.js)
    let to = 0;
    new ResizeObserver(() => { clearTimeout(to); to = setTimeout(() => { build(); size(); if (reduce) draw(); }, 120); }).observe(sec);
    if (G && !reduce && window.ScrollTrigger) {
      G.set(caps, { scaleY: 0.15, opacity: 0 });
      ScrollTrigger.create({ trigger: sec, start: 'top 55%', once: true,
        onEnter: () => G.to(caps, { scaleY: 1, opacity: 1, duration: 1.6, ease: 'fondant', stagger: 0.18 }) });
    }
  };
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready, { once: true });
})();
