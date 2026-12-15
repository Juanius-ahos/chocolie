/* Notre histoire as a popup (Ghady, 2026-12-15: "Yes, build it", on the picture of it over the footer). Every Notre histoire
   link opens it: the top bar's, the menu's and the footer's. It pours open and shut the way the menu does (menu.js), at the
   size of its card: a wavy front of chocolate with drips at different speeds runs down the card, its tail follows, and what
   the tail leaves behind is the story on the way in and the page on the way out. The glaze stays along the top with the
   name and Fermer. Then the title rises line by line, Congo takes its chocolate, and a thread runs through the three
   countries with a drop on each, as the section had it (lab/histoire/histoire.js, archived 2026-12-15).
   Nothing moves behind it, as behind the menu: Lenis stops, the clips wait, the snow rests (it listens to 'menu'). A link in
   the open menu lets the menu pour away first. Escape, Fermer and a tap beside the card close it. */
(() => {
  'use strict';
  const d = document, gsap = window.gsap, C = window.CHOC || {}, pop = d.getElementById('histoire');
  if (!pop || !pop.showModal) return;
  const $ = s => pop.querySelector(s);
  const card = $('.pop__card'), top = $('.pop__top'), cross = $('.pop__close'), pan = $('.pop__pan'), page = $('.pop__in'),
    cv = $('.pop__choc'), glaze = $('.pop__glaze'), img = $('.hist__ph img'), h2 = $('h2'), list = $('.hist__o');
  if (!card || !top || !cross || !pan || !page || !cv || !glaze || !img || !h2 || !list) return;
  const head = [...top.children].reverse(), words = [$('.hist__lead'), list, $('.btns')].filter(Boolean), ctx = cv.getContext('2d');
  const calm = C.reduce || !gsap, menu = d.getElementById('menu'), menuBtn = d.querySelector('.menu-btn');

  /* ---------- the glaze and the pour, drawn as the menu draws its own, across the card ---------- */
  const WIDTH = [1, .8, 1.22, .9, 1.12, .78, 1.26, .94], LONG = [1, .1, .42, .78, 0, .9, .25, .55];   // each drip's share of the width, and its length: the longest runs first
  const DARK = '#8a3d17';
  let W = 0, H = 0, s = 1, k = 1, xs = [], first = [], rest = [];
  const F = [], T = [];   // the front and the tail of the pour
  const measure = () => {
    const w = card.clientWidth, h = card.clientHeight;
    if (!w || (w === W && h === H)) return;
    W = w; H = h; k = Math.min(1.5, Math.max(1, W / 430));
    const n = Math.max(6, Math.round(W / (58 * k))), shares = Array.from({ length: n }, (_, i) => WIDTH[i % 8]), one = W / shares.reduce((a, b) => a + b);
    const base = top.offsetHeight + 4 * k;
    xs = [-26 * k, 0]; first = [.3, .1]; let x = 0;
    shares.forEach((share, i) => { xs.push(x + share * one * .5, x + share * one); first.push(.25 + .75 * LONG[i % 8], .12 * (i % 3)); x += share * one; });
    xs.push(W + 26 * k); first.push(.4);
    rest = first.map(f => base + (f < .25 ? 14 * f : 9 + 27 * f) * k);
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
    const f = v => v.toFixed(1), low = Math.max(...rest) + 30, wave = `M${f(xs[0])} ${f(rest[0])}${curve(rest).map(c => 'C' + c.map(f).join(' ')).join('')}`;
    const body = `${wave}V-60H${f(xs[0])}Z`;
    glaze.setAttribute('viewBox', `0 0 ${W} ${low}`); glaze.style.height = low + 'px';
    glaze.innerHTML = `<defs><clipPath id="pc"><path d="${body}"/></clipPath><filter id="pb" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="${f(2.2 * k)}"/></filter></defs>
      <path fill="${DARK}" d="${body}"/>
      <g clip-path="url(#pc)" fill="none" stroke-linecap="round"><path d="${wave}" stroke="rgb(58 20 4)" stroke-opacity=".42" stroke-width="${f(13 * k)}" filter="url(#pb)"/>
      <path d="${wave}" transform="translate(0 ${f(-10.5 * k)})" stroke="rgb(255 206 170)" stroke-opacity=".34" stroke-width="${f(3.6 * k)}"/>
      <path d="${streaks(rest).map(c => `M${f(c[0])} ${f(c[1])}Q${c.slice(2).map(f).join(' ')}`).join('')}" stroke="rgb(255 236 218)" stroke-opacity=".62" stroke-width="${f(4.2 * k)}"/></g>`;
  };

  /* one frame of the pour. The story is uncovered by a window that slides down while the story slides back up by the same
     amount, so nothing is masked or laid out again; the window's straight edge always sits under the chocolate */
  let way = 0;   // 1 opening, -1 closing
  const trace = (ys, back) => curve(ys, back).forEach(c => ctx.bezierCurveTo(...c));
  const band = (a, b) => { const z = xs.length - 1; ctx.beginPath(); ctx.moveTo(xs[0], a[0]); trace(a); ctx.lineTo(xs[z], b[z]); trace(b, true); ctx.closePath(); };
  const draw = () => {
    /* opening, the story shows only once the front has passed the tail everywhere: before that, the window's straight edge
       would show above the shortest drip as a band of cream (the card is shorter than the menu's sheet, so its front is slower) */
    const tail = Math.max(...T), front = Math.min(...F), cut = way > 0 && (tail <= Math.max(...rest) + .5 || front < tail) ? 0 : Math.max(0, (tail + front) / 2);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.fillStyle = DARK;
    band(way > 0 ? xs.map(() => -60) : T, F); ctx.fill();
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

  /* ---------- the thread through the three countries, a drop on each ---------- */
  const items = [...list.children], NS = 'http://www.w3.org/2000/svg';
  const mk = (n, a = {}) => { const e = d.createElementNS(NS, n); for (const q in a) e.setAttribute(q, a[q]); return e; };
  const fil = mk('svg', { class: 'hist__fil', 'aria-hidden': 'true', focusable: 'false' }), path = mk('path'), drops = items.map(() => mk('circle', { r: 4 }));
  fil.append(path, ...drops); list.prepend(fil);
  const names = items.map(li => { const b = li.querySelector('b'); b.innerHTML = `<i>${b.innerHTML}</i>`; return b.firstChild; });
  const notes = items.map(li => li.querySelector('span'));
  const Y = 4, CY = Y + 9;   // the thread hangs from y 4 and sags 8 between two countries; a drop sits just under it
  let at = [], end = 0;
  const shape = () => {
    const box = list.getBoundingClientRect(), w = box.width;
    if (!w) return;
    const r = items.map(li => li.querySelector('b').getBoundingClientRect());
    at = r.map(q => q.left - box.left + Math.min(9, q.width / 4)); end = Math.min(w, r[r.length - 1].right - box.left);
    fil.setAttribute('viewBox', `0 0 ${w} 22`); fil.style.width = w + 'px';
    let p = `M${at[0].toFixed(1)} ${Y}`, x0 = at[0];
    for (const x of [...at.slice(1), end]) { if (x - x0 < 2) continue; p += ` Q${((x0 + x) / 2).toFixed(1)} ${Y + 8} ${x.toFixed(1)} ${Y}`; x0 = x; }
    path.setAttribute('d', p);
    drops.forEach((c, i) => { c.setAttribute('cx', at[i].toFixed(1)); c.setAttribute('cy', CY); });
  };

  /* ---------- the story arriving: the title rises line by line, Congo takes its chocolate, the thread runs ---------- */
  let show = null, split = null;
  const prime = () => {   // its first state, set before the pour uncovers any of it
    shape();
    pop.classList.add('is-arriving');
    split = window.SplitText ? SplitText.create(h2, { type: 'lines', mask: 'lines' }) : null;
    if (split && C.room) C.room(split);
    const RUN = 1.05, T0 = .45, span = Math.max(1, end - at[0]);
    show = gsap.timeline({ paused: true, defaults: { ease: 'fondant' }, onComplete: rested });
    if (split) show.from(split.lines, { yPercent: 118, duration: 1.05, stagger: .11 }, 0);
    show.fromTo(h2, { '--hl': 0 }, { '--hl': 1, duration: .8 }, .62)
      .fromTo(img, { scale: 1.14 }, { scale: 1, duration: 1.8, ease: 'power3.out' }, 0)
      .fromTo(path, { drawSVG: '0%' }, { drawSVG: '100%', duration: RUN, ease: 'power1.inOut' }, T0);
    gsap.set(names, { yPercent: 112 }); gsap.set(notes, { clipPath: 'inset(0% 100% 0% 0%)' });
    drops.forEach((c, i) => {
      const t = T0 + RUN * Math.min(1, (at[i] - at[0]) / span);
      show.fromTo(c, { attr: { r: 0, cy: Y } }, { attr: { r: 4, cy: CY }, duration: .55, ease: 'back.out(2.4)' }, t)
        .to(names[i], { yPercent: 0, duration: .85 }, t + .06)
        .to(notes[i], { clipPath: 'inset(0% 0% 0% 0%)', duration: .6, ease: 'power2.out' }, t + .22);
    });
  };
  const rested = () => {   // the story at rest, wherever its arrival had got to
    if (show) { show.kill(); show = null; }
    if (split) { split.revert(); split = null; }
    h2.style.removeProperty('--hl');
    pop.classList.remove('is-arriving');
    if (!gsap) return;
    gsap.set([img, ...names], { clearProps: 'transform' }); gsap.set(notes, { clearProps: 'clipPath' });
    gsap.set(path, { clearProps: 'strokeDasharray,strokeDashoffset' }); gsap.set(drops, { attr: { r: 4, cy: CY } });
  };

  /* a window shorter than the card lets it scroll inside the popup, and only then (pop.css) */
  const fit = () => {
    const cs = getComputedStyle(pop), room = pop.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    pop.classList.toggle('is-long', card.offsetHeight > room + 1);
  };

  /* ---------- open, close ---------- */
  let state = 'closed', want = false, tl = null, keyed = false, opener = null, clips = [];
  const SHADE = a => `0 2rem 4rem -1.5rem rgba(20,8,2,${a})`, SCRIM = a => `rgba(43,23,13,${a})`;
  const canvas = on => {
    cv.style.visibility = on ? 'visible' : 'hidden';
    if (on) { s = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.2e6 / (W * H))); cv.width = Math.round(W * s); cv.height = Math.round(H * s); }
    else cv.width = cv.height = 1;   // its memory goes back while the story rests
  };
  const run = (from, to, at0, dur, spread) => from.forEach((v, i) => { to[i] = v; tl.to(to, { [i]: H + 60 * k, duration: dur - first[i] * spread, ease: 'power1.in' }, at0 + (1 - first[i]) * .04); });
  const settled = () => { pan.style.transform = page.style.transform = ''; canvas(false); pop.classList.remove('is-pouring'); tl = null; };
  /* nothing moves behind it, as behind the menu: Lenis, the clips and the snow wait */
  const behind = hush => {
    if (C.lenis) hush ? C.lenis.stop() : C.lenis.start();
    if (hush) { clips = [...d.querySelectorAll('video')].filter(v => !v.paused); clips.forEach(v => v.pause()); }
    else { clips.forEach(v => { const p = v.play(); p && p.catch(() => {}); }); clips = []; }
    dispatchEvent(new CustomEvent('menu', { detail: hush }));
  };
  /* back to the link that opened it; one in the menu has gone with the menu, so the menu's own button. Closed by a finger
     or the mouse, it gets the focus without the keyboard's ring: Safari's engine gave the footer link its ring and its lit
     colour after a tap beside the card, and kept them after a tap elsewhere */
  let quiet = false;
  const back = () => {
    const to = opener && opener.isConnected && !opener.closest('dialog:not([open])') && opener.getClientRects().length ? opener : menuBtn;
    opener = null;
    if (to && to.getClientRects().length) to.focus(quiet ? { preventScroll: true, focusVisible: false } : { preventScroll: true });
    quiet = false;
  };

  const open = () => {
    state = 'opening'; behind(true);
    pop.showModal(); pop.focus({ preventScroll: true }); measure(); fit();   // a finger needs no ring on Fermer
    if (calm) { shape(); pop.classList.add('is-open'); state = 'open'; if (keyed) cross.focus({ preventScroll: true }); return; }
    pop.classList.add('is-pouring');
    way = 1; canvas(true); xs.forEach((_, i) => { F[i] = -60 * k; T[i] = rest[i]; }); draw();
    gsap.set([glaze, top], { visibility: 'hidden' });
    prime();
    tl = gsap.timeline({ paused: true, onUpdate: draw, onComplete: () => { settled(); state = 'open'; measure(); gsap.set(words, { clearProps: 'transform' }); go(); } });
    run(xs.map(() => -60 * k), F, 0, .52, .07);
    run(rest, T, .26, .48, .05);
    tl.fromTo(pop, { backgroundColor: SCRIM(0) }, { backgroundColor: SCRIM(.62), duration: .42, ease: 'power1.out' }, 0)
      .fromTo(card, { boxShadow: SHADE(0) }, { boxShadow: SHADE(.55), duration: .35, ease: 'none' }, .45)
      .set(top, { visibility: 'visible' }, .26).fromTo(glaze, { autoAlpha: 0 }, { autoAlpha: 1, duration: .1, ease: 'none' }, .25)
      .fromTo(head, { autoAlpha: 0, y: -10 * k }, { autoAlpha: 1, y: 0, duration: .45, ease: 'power3.out', stagger: .05 }, .28)
      .fromTo(words, { y: -40 * k }, { y: 0, duration: .72, ease: 'power3.out', stagger: .05 }, .34)
      .add(() => { if (show) show.play(); pop.classList.add('is-open'); if (keyed) cross.focus({ preventScroll: true }); }, .32);
    // the card is laid out for the first time here: the pour starts once that is done, or its first frames would be lost
    requestAnimationFrame(() => requestAnimationFrame(() => tl && tl.play()));
  };
  const shut = () => {
    pop.classList.remove('is-open', 'is-pouring', 'is-long'); state = 'closed';
    if (pop.open) pop.close();
    rested();
    if (gsap) {
      gsap.set([top, ...head, ...words], { clearProps: 'opacity,visibility,transform' }); gsap.set(glaze, { clearProps: 'opacity,visibility' });
      gsap.set(pop, { clearProps: 'backgroundColor' }); gsap.set(card, { clearProps: 'boxShadow' });
    }
    behind(false); back();
  };
  const close = () => {
    state = 'closing'; measure();
    if (calm) { shut(); return; }
    if (show) show.pause();   // the story stays as it is under the chocolate
    pop.classList.add('is-pouring'); pop.classList.remove('is-open');
    way = -1; canvas(true); xs.forEach((_, i) => { F[i] = rest[i]; T[i] = -60 * k; }); draw();
    tl = gsap.timeline({ onUpdate: draw, onComplete: () => { settled(); shut(); } });
    run(rest, F, 0, .5, .07);
    run(xs.map(() => -60 * k), T, .18, .5, .05);
    tl.to([glaze, ...head], { autoAlpha: 0, duration: .1, ease: 'none' }, 0).set(top, { visibility: 'hidden' }, .1)
      .to(words, { y: 30 * k, duration: .45, ease: 'power1.in', stagger: .02 }, 0)
      .fromTo(card, { boxShadow: SHADE(.55) }, { boxShadow: SHADE(0), duration: .35, ease: 'none' }, .12)
      .fromTo(pop, { backgroundColor: SCRIM(.62) }, { backgroundColor: SCRIM(0), duration: .45, ease: 'power1.in' }, .22);
  };
  /* a tap while it is still pouring is kept: the pour hurries to its end, then the other way starts */
  const go = () => {
    if (tl) { tl.timeScale(2.6); return; }
    if (want && state === 'closed') open(); else if (!want && state === 'open') close();
  };
  const ask = v => { if (v !== want) { want = v; go(); } };

  /* every Notre histoire on the page. The one in the open menu waits for the menu to pour away (menu.js leaves the page where
     it is: the popup is no place to scroll to) */
  d.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href="#histoire"]');
    if (!a || pop.contains(a)) return;
    e.preventDefault(); opener = a; keyed = !e.detail;
    if (menu && menu.open && menu.contains(a)) menu.addEventListener('close', () => ask(true), { once: true });
    else ask(true);
  });
  cross.addEventListener('click', e => { quiet = e.detail > 0; ask(false); });
  pop.addEventListener('cancel', e => { e.preventDefault(); quiet = false; ask(false); });
  // a second Escape closes a dialog whatever the page says
  pop.addEventListener('close', () => { if (state === 'closed' || pop.open) return; if (tl) tl.kill(); settled(); want = false; shut(); });
  /* a tap beside the card closes it, when the press began there too (a drag out of the text does not). Instagram opens
     beside it, so the story closes behind; a story on its way out leads nowhere */
  let down = null;
  pop.addEventListener('pointerdown', e => { down = e.target; });
  pop.addEventListener('click', e => {
    if (e.target === pop) { if (down === pop) { quiet = true; ask(false); } return; }
    const a = e.target.closest('a');
    if (!a) return;
    if (state === 'closing') { e.preventDefault(); return; }
    if (a.origin !== location.origin) setTimeout(() => ask(false), a.matches('.nappe') ? 450 : 0);
  });
  /* the page under it stays where it is: the wheel and the keys that scroll a page do nothing here, unless the story itself is
     longer than the window. Lenis holds the page too, but there is no Lenis when motion is reduced, and none for the keys */
  const KEYS = [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'];
  pop.addEventListener('wheel', e => { if (!pop.classList.contains('is-long')) e.preventDefault(); }, { passive: false });
  pop.addEventListener('keydown', e => { if (!pop.classList.contains('is-long') && KEYS.includes(e.key) && !(e.key === ' ' && e.target.closest('button'))) e.preventDefault(); });
  addEventListener('pageshow', e => { if (e.persisted && pop.open) { if (tl) tl.kill(); settled(); want = false; shut(); } });
  const again = () => { if (pop.open && !tl) { measure(); shape(); fit(); } };
  new ResizeObserver(again).observe(card);
  addEventListener('resize', again);
})();
