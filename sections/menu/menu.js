/* The phone menu opens and closes the way the glaze runs over the Commander button (nappe.js), as large as the screen:
   a wavy front of chocolate with drips at different speeds runs down, its tail follows, and what the tail leaves behind
   is the menu on the way in and the page on the way out. Ghady, 2026-12-14: "the menu should open like the same
   transition as the chocolate melt".
   How it stays light on a phone: the pour is one path on a canvas, and the cream page is uncovered by a window that
   slides down while its content slides back up by the same amount, so nothing is masked or laid out again on the way.
   That window ends in a straight line; the chocolate is always there to hide it. */
(() => {
  'use strict';
  const gsap = window.gsap, C = window.CHOC || {}, d = document;
  const btn = d.querySelector('.menu-btn'), sheet = d.getElementById('menu');
  if (!btn || !sheet || !sheet.showModal) return;
  const $ = s => sheet.querySelector(s);
  const pan = $('.sheet__pan'), page = $('.sheet__in'), cv = $('.sheet__choc'), glaze = $('.sheet__glaze'), top = $('.sheet__top'), cross = $('.sheet__close');
  if (!pan || !page || !cv || !glaze || !top) return;
  const words = [...sheet.querySelectorAll('.sheet__in li, .sheet__foot')], head = [...top.children].reverse(), ctx = cv.getContext('2d'), calm = C.reduce || !gsap;

  /* ---------- the wave: points across the screen, arch, drip, arch, drip ---------- */
  const WIDTH = [1, .8, 1.22, .9, 1.12, .78, 1.26, .94], LONG = [1, .1, .42, .78, 0, .9, .25, .55];   // each drip's share of the width, and its length: the longest runs first
  const DARK = '#8a3d17';   // the top bar of the sheet has it too (menu.css)
  let W = 0, H = 0, s = 1, xs = [], lead = [], rest = [], k = 1;
  const F = [], T = [];   // the front and the tail of the pour
  const measure = () => {
    const w = sheet.clientWidth, h = sheet.clientHeight;
    if (w === W && h === H) return;
    W = w; H = h; k = Math.min(1.5, Math.max(1, W / 430));
    const n = Math.max(6, Math.round(W / (58 * k))), shares = Array.from({ length: n }, (_, i) => WIDTH[i % 8]), one = W / shares.reduce((a, b) => a + b);
    const base = top.offsetTop + top.offsetHeight + 5 * k;
    xs = [-26 * k, 0]; lead = [.3, .1]; let x = 0;
    shares.forEach((share, i) => { xs.push(x + share * one * .5, x + share * one); lead.push(.25 + .75 * LONG[i % 8], .12 * (i % 3)); x += share * one; });
    xs.push(W + 26 * k); lead.push(.4);
    rest = lead.map(f => base + (f < .25 ? 14 * f : 9 + 27 * f) * k);
    glazed();
  };
  /* a long drip keeps a round tip: the longer it hangs, the wider its curve stays at the tip before the sides turn up */
  const curve = (ys, back) => {
    const z = xs.length - 1, out = [];
    for (let q = 0; q < z; q++) {
      const a = back ? z - q : q, b = back ? a - 1 : a + 1, dx = xs[b] - xs[a], m = dx * (.48 + .3 * Math.min(1, Math.max(0, (Math.abs((ys[b] - ys[a]) / dx) - .9) / 2.6)));
      out.push([xs[a] + m, ys[a], xs[b] - m, ys[b], xs[b], ys[b]]);
    }
    return out;
  };
  /* the light on a drip: a streak down its left side */
  const streaks = ys => xs.slice(2, -1).filter((_, j) => !(j % 2)).map((x0, j) => {
    const i = 2 + 2 * j, x = x0 - (xs[i + 1] - x0) * .36, hang = Math.max(0, ys[i] - Math.min(ys[i - 1], ys[i + 1])), y = ys[i] - Math.min(24 * k, 9 * k + hang * .25), l = Math.min(60 * k, 5 * k + hang * .42);
    return [x, y - l, x - 1.6 * k, y - l * .4, x + 2 * k, y];
  });

  /* the glaze that stays, with the same light as the pour so one takes over from the other unseen */
  const glazed = () => {
    const f = v => v.toFixed(1), z = xs.length - 1, low = Math.max(...rest) + 30, wave = `M${f(xs[0])} ${f(rest[0])}${curve(rest).map(c => 'C' + c.map(f).join(' ')).join('')}`;
    const body = `${wave}V-60H${f(xs[0])}Z`;   // up past the top of the screen, or its own shadow would draw a line across the header
    glaze.setAttribute('viewBox', `0 0 ${W} ${low}`); glaze.style.height = low + 'px';
    glaze.innerHTML = `<defs><clipPath id="mc"><path d="${body}"/></clipPath><filter id="mb" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="${f(2.2 * k)}"/></filter></defs>
      <path fill="${DARK}" d="${body}"/>
      <g clip-path="url(#mc)" fill="none" stroke-linecap="round"><path d="${wave}" stroke="rgb(58 20 4)" stroke-opacity=".42" stroke-width="${f(13 * k)}" filter="url(#mb)"/>
      <path d="${wave}" transform="translate(0 ${f(-10.5 * k)})" stroke="rgb(255 206 170)" stroke-opacity=".34" stroke-width="${f(3.6 * k)}"/>
      <path d="${streaks(rest).map(c => `M${f(c[0])} ${f(c[1])}Q${c.slice(2).map(f).join(' ')}`).join('')}" stroke="rgb(255 236 218)" stroke-opacity=".62" stroke-width="${f(4.2 * k)}"/></g>`;
  };

  /* ---------- one frame of the pour ---------- */
  let way = 0;   // 1 opening, -1 closing
  const trace = (ys, back) => curve(ys, back).forEach(c => ctx.bezierCurveTo(...c));
  const band = (a, b) => { const z = xs.length - 1; ctx.beginPath(); ctx.moveTo(xs[0], a[0]); trace(a); ctx.lineTo(xs[z], b[z]); trace(b, true); ctx.closePath(); };
  const draw = () => {
    const tail = Math.max(...T), front = Math.min(...F), cut = way > 0 && tail <= Math.max(...rest) + .5 ? 0 : Math.max(0, (tail + front) / 2);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.fillStyle = DARK;
    band(way > 0 ? xs.map(() => -60) : T, F); ctx.fill();
    // the light on it: a rim above the edge, a streak down each drip. Drawn only where there is chocolate
    ctx.globalCompositeOperation = 'source-atop'; ctx.lineCap = 'round';
    const rim = (ys, dy, w, c) => { ctx.save(); ctx.translate(0, dy); ctx.beginPath(); ctx.moveTo(xs[0], ys[0]); trace(ys); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); ctx.restore(); };
    rim(F, 0, 15 * k, 'rgba(58,20,4,.16)'); rim(F, 0, 9 * k, 'rgba(58,20,4,.2)'); rim(F, -10.5 * k, 3.6 * k, 'rgba(255,206,170,.34)');
    ctx.strokeStyle = 'rgba(255,236,218,.62)'; ctx.lineWidth = 4.2 * k; ctx.beginPath();
    for (const c of streaks(F)) { ctx.moveTo(c[0], c[1]); ctx.quadraticCurveTo(c[2], c[3], c[4], c[5]); }
    ctx.stroke();
    if (way > 0 && cut) { ctx.globalCompositeOperation = 'destination-out'; band(rest, T); ctx.fill(); ctx.globalCompositeOperation = 'source-atop'; }
    if (way < 0 || cut) rim(T, 5 * k, 3.4 * k, 'rgba(255,206,170,.42)');   // its tail is a thick edge that catches the light from above
    ctx.globalCompositeOperation = 'source-over';
    const y = way > 0 ? Math.min(0, cut - H) : Math.min(H, cut);
    pan.style.transform = `translate3d(0,${y}px,0)`; page.style.transform = `translate3d(0,${-y}px,0)`;
  };

  /* ---------- open, close ---------- */
  let state = 'closed', want = false, tl = null, keyed = false;
  const canvas = on => {
    cv.style.visibility = on ? 'visible' : 'hidden';
    if (on) { s = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.2e6 / (W * H))); cv.width = Math.round(W * s); cv.height = Math.round(H * s); }
    else cv.width = cv.height = 1;   // its memory goes back while the menu rests
  };
  const run = (from, to, at, dur, spread) => from.forEach((v, i) => { const a = to === F ? F : T; a[i] = v; tl.to(a, { [i]: H + 60 * k, duration: dur - lead[i] * spread, ease: 'power1.in' }, at + (1 - lead[i]) * .04); });
  const settled = () => { pan.style.transform = page.style.transform = ''; canvas(false); sheet.classList.remove('is-pouring'); tl = null; };
  const said = open => { btn.setAttribute('aria-expanded', String(open)); if (C.lenis) open ? C.lenis.stop() : C.lenis.start(); };
  /* nothing moves behind the menu: its clips wait, and so does what listens to 'menu' (the snow). The phone draws the pour
     and nothing else, and the landing's film goes on where it was instead of playing to nobody */
  let clips = [];
  const behind = still => {
    if (still) { clips = [...d.querySelectorAll('video')].filter(v => !v.paused); clips.forEach(v => v.pause()); }
    else { clips.forEach(v => { const p = v.play(); p && p.catch(() => {}); }); clips = []; }
    dispatchEvent(new CustomEvent('menu', { detail: still }));
  };

  const open = () => {
    state = 'opening'; said(true); behind(true);
    sheet.showModal(); if (!keyed) sheet.focus({ preventScroll: true }); measure();   // a finger needs no ring on the first link
    if (calm) { sheet.classList.add('is-open'); state = 'open'; return; }
    sheet.classList.add('is-pouring');
    way = 1; canvas(true); xs.forEach((_, i) => { F[i] = -60 * k; T[i] = rest[i]; }); draw();
    gsap.set([glaze, top], { visibility: 'hidden' });
    tl = gsap.timeline({ paused: true, onUpdate: draw, onComplete: () => { settled(); state = 'open'; measure(); go(); } });   // measured again: the phone may have been turned meanwhile
    run(xs.map(() => -60 * k), F, 0, .58, .07);
    run(rest, T, .3, .52, .05);
    tl.set(top, { visibility: 'visible' }, .3).fromTo(glaze, { autoAlpha: 0 }, { autoAlpha: 1, duration: .1, ease: 'none' }, .29)
      .fromTo(head, { autoAlpha: 0, y: -10 * k }, { autoAlpha: 1, y: 0, duration: .45, ease: 'power3.out', stagger: .05 }, .32)
      .fromTo(words, { y: -46 * k }, { y: 0, duration: .72, ease: 'power3.out', stagger: .04 }, .36)
      .add(() => { sheet.classList.add('is-open'); if (keyed) cross.focus({ preventScroll: true }); }, .38);
    // the menu is laid out for the first time here: the pour starts once that is done, or its first frames would be lost
    requestAnimationFrame(() => requestAnimationFrame(() => tl && tl.play()));
  };
  const shut = () => { sheet.classList.remove('is-open', 'is-pouring'); state = 'closed'; if (sheet.open) sheet.close(); behind(false); };
  const close = () => {
    state = 'closing'; said(false); measure();
    if (calm) { shut(); return; }
    sheet.classList.add('is-pouring'); sheet.classList.remove('is-open');
    way = -1; canvas(true); xs.forEach((_, i) => { F[i] = rest[i]; T[i] = -60 * k; }); draw();
    tl = gsap.timeline({ onUpdate: draw, onComplete: () => { settled(); shut(); gsap.set(words, { clearProps: 'transform' }); go(); } });
    run(rest, F, 0, .54, .07);
    run(xs.map(() => -60 * k), T, .2, .56, .05);
    tl.to([glaze, ...head], { autoAlpha: 0, duration: .1, ease: 'none' }, 0).set(top, { visibility: 'hidden' }, .1)
      .to(words, { y: 30 * k, duration: .5, ease: 'power1.in', stagger: .02 }, 0);
  };
  /* a tap while it is still pouring is kept: the pour hurries to its end, then the other way starts */
  const go = () => {
    if (tl) { tl.timeScale(2.6); return; }
    if (want && state === 'closed') open(); else if (!want && state === 'open') close();
  };
  const ask = v => { if (v !== want) { want = v; go(); } };

  btn.addEventListener('click', e => { keyed = !e.detail; ask(true); });
  cross.addEventListener('click', () => ask(!want));
  sheet.addEventListener('cancel', e => { e.preventDefault(); ask(false); });
  // a second Escape closes a dialog whatever the page says
  sheet.addEventListener('close', () => { if (state === 'closed' || sheet.open) return; if (tl) tl.kill(); settled(); want = false; said(false); shut(); });
  /* a link to another page leaves the menu as it is, the page goes with it. WhatsApp and Instagram open beside it, so it closes */
  sheet.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (cross.contains(e.target)) return;
    if (state === 'opening' || state === 'closing') {
      // the corner where Menu and Fermer sit answers all the way through the pour, also while neither is drawn there yet
      const r = btn.getBoundingClientRect(), there = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      if (state === 'closing') e.preventDefault();   // a menu on its way out leads nowhere
      if (there) { keyed = false; ask(!want); return; }
    }
    /* a place on this one page: the page goes there behind the menu, then the menu pours away onto it. Lenis is stopped
       while the menu is open, so the jump is forced; a hash in the address would only be noise (Ghady, 2026-12-15) */
    const to = a && a.origin === location.origin && a.pathname === location.pathname && a.hash && d.querySelector(a.hash);
    if (to && state !== 'closing') {
      e.preventDefault();
      const y = to.id === 'main' ? 0 : Math.round(to.getBoundingClientRect().top + scrollY);
      if (C.lenis) C.lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y);
      ask(false); return;
    }
    if (a && state !== 'closing' && (a.origin !== location.origin || a.pathname === location.pathname)) setTimeout(() => ask(false), a.matches('.nappe') ? 450 : 0);
  });
  addEventListener('pageshow', e => { if (e.persisted && sheet.open) { if (tl) tl.kill(); settled(); want = false; said(false); shut(); } });
  addEventListener('resize', () => { if (sheet.open && !tl) measure(); });
})();
