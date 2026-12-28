/* Maison Chocolie: the moving parts. Each block runs only if its markup is on the page.
   Liquid edges, the créations row, the season fan, the gift box, the steps line, the route, the catalogue filter. */
(() => {
  'use strict';
  const d = document, C = window.CHOC || {};
  if (!window.gsap) return;
  const reduce = !!C.reduce, phone = C.phone || (() => false);
  const $ = (s, r = d) => r.querySelector(s), $$ = (s, r = d) => [...r.querySelectorAll(s)];

  /* ---------- liquid edges: the chocolate surface settles as it rises, drips stretch as they fall.
     Still shapes on a phone: a curve redrawn under the finger is what stuttered on Ghady's iPhone ---------- */
  if (!reduce && !phone()) {
    $$('.edge--up path').forEach(p => gsap.fromTo(p, { scaleY: 1.6 }, {
      scaleY: 0.45, ease: 'none', transformOrigin: '50% 100%',
      scrollTrigger: { trigger: p.closest('section, footer'), start: 'top bottom', end: 'top top', scrub: true }
    }));
    $$('.edge--down path').forEach(p => gsap.fromTo(p, { scaleY: 0.5 }, {
      scaleY: 1.25, ease: 'none', transformOrigin: '50% 0%',
      scrollTrigger: { trigger: p.closest('section, footer'), start: 'top bottom', end: 'top 15%', scrub: true }
    }));
  }

  /* ---------- Nos créations: a sideways row, the browser's own scroll ---------- */
  const row = $('.row');
  if (row) {
    const items = [...row.children];
    const parts = items.map(li => ({ li, ph: $('.card__ph', li), nm: $('.card__name', li) }));
    const bar = $('.track i');
    const step = () => items[0].offsetWidth + (parseFloat(getComputedStyle(row).columnGap) || 0);
    // quickTo takes one plain property: scale is two (scaleX, scaleY), so each gets its own
    const q = reduce ? null : parts.map(p => ({
      sx: gsap.quickTo(p.ph, 'scaleX', { duration: 0.55, ease: 'power3' }),
      sy: gsap.quickTo(p.ph, 'scaleY', { duration: 0.55, ease: 'power3' }),
      o: gsap.quickTo(p.nm, 'opacity', { duration: 0.45, ease: 'power2' }),
      x: gsap.quickTo(p.nm, 'xPercent', { duration: 0.8, ease: 'power3' })
    }));
    let ticking = false;
    const update = () => {
      ticking = false;
      const mid = row.scrollLeft + row.clientWidth / 2;
      parts.forEach((p, i) => {
        const w = p.li.offsetWidth, dist = (p.li.offsetLeft + w / 2 - mid) / w, k = Math.min(1, Math.abs(dist));
        if (q) { q[i].sx(1 - 0.13 * k); q[i].sy(1 - 0.13 * k); q[i].o(Math.max(0, 1 - k * 1.8)); q[i].x(gsap.utils.clamp(-28, 28, dist * 34)); }
        else p.nm.style.opacity = k < 0.5 ? 1 : 0;
        p.li.classList.toggle('is-front', k < 0.5);
      });
      const max = row.scrollWidth - row.clientWidth;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? 0.12 + 0.88 * (row.scrollLeft / max) : 1})`;
    };
    const tick = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    row.addEventListener('scroll', tick, { passive: true });
    addEventListener('resize', tick);
    update();

    $$('.rbtn').forEach(b => b.addEventListener('click', () => {
      const s = step(), max = row.scrollWidth - row.clientWidth;
      const to = gsap.utils.clamp(0, max, (Math.round(row.scrollLeft / s) + +b.dataset.dir) * s);
      gsap.to(row, { scrollLeft: to, duration: reduce ? 0 : 0.9, overwrite: true });
    }));

    /* mouse: grab and throw the row. Touch keeps the native swipe and its snap. */
    if (C.fine && window.Draggable) {
      const proxy = d.createElement('div');
      row.classList.add('is-grab');
      let lastX = 0;   // where the pointer let go, so a flick moves two cards at most
      Draggable.create(proxy, {
        type: 'x', trigger: row, dragClickables: true, minimumMovement: 6,
        inertia: !reduce && !!window.InertiaPlugin,
        snap: { x: v => {   // a throw comes to rest on a card, never more than two cards from the release
          const s = step(); v = Math.max(lastX - 2 * s, Math.min(lastX + 2 * s, v));
          return Math.round(v / s) * s;
        } },
        onPress() {
          gsap.killTweensOf(row);
          gsap.set(proxy, { x: -row.scrollLeft });
          this.update();
          this.applyBounds({ minX: -(row.scrollWidth - row.clientWidth), maxX: 0 });
          lastX = this.x;
        },
        onDrag() { row.scrollLeft = -this.x; lastX = this.x; },
        onThrowUpdate() { row.scrollLeft = -this.x; }
      });
      $$('img', row).forEach(i => i.setAttribute('draggable', 'false'));
    }
  }

  /* ---------- La saison: the cards (one to six) arrive stacked and fan open; each turns over ---------- */
  const fan = $('.fan');
  if (fan) {
    const cards = $$('.fan__card', fan), n = cards.length;
    // the resting card size, read from a card that is not turned: a turned card carries its own, larger --w
    const rest = () => cards.find(c => !c.style.getPropertyValue('--w')) || cards[0];
    const spot = i => {
      const t = i - (n - 1) / 2, r = rest(), w = r.offsetWidth, h = r.offsetHeight;
      // a phone gets a 2x2 cluster (fits one screen, every caption stays clear); wider screens get the open fan
      // five or six cards stand in rows on every screen, so each name stays clear; the last row is centred
      const cols = n > 4 && !phone() ? 3 : fan.clientWidth < 560 || phone() ? 2 : 0;
      if (cols) {
        const rows = Math.ceil(n / cols), row = Math.floor(i / cols), m = row < rows - 1 ? cols : n - cols * row, c = i % cols - (m - 1) / 2;
        return { x: c * w * 0.94, y: (row - (rows - 1) / 2) * h * 1.04, rotation: m > 1 ? c / ((m - 1) / 2) * (row % 2 ? 3.5 : -3.5) : 0 };
      }
      return { x: t * w * 0.76, y: Math.abs(t) * h * 0.07, rotation: t * 7 };
    };
    let scrub = null;
    if (reduce) {
      const place = () => cards.forEach((c, i) => { if (!c.classList.contains('is-open')) gsap.set(c, spot(i)); });
      place();
      ScrollTrigger.addEventListener('refreshInit', place);
    } else if (phone()) {
      /* a phone: the section is one screen, so the four are dealt once, by the clock, as it arrives */
      let dealt = false;
      const pile = i => ({ x: 0, y: -i * 5, rotation: (i - (n - 1) / 2) * 1.6 });
      const place = () => cards.forEach((c, i) => { if (!c.classList.contains('is-open')) gsap.set(c, dealt ? spot(i) : pile(i)); });
      place();
      ScrollTrigger.addEventListener('refreshInit', place);
      ScrollTrigger.create({ trigger: fan, start: 'top 72%', once: true, onEnter: () => {
        dealt = true;
        cards.forEach((c, i) => { if (!c.classList.contains('is-open')) gsap.to(c, { ...spot(i), duration: 1.15, delay: i * 0.09 }); });
      } });
    } else {
      scrub = gsap.fromTo(cards,
        { x: 0, y: i => -i * 5, rotation: i => (i - (n - 1) / 2) * 1.6 },
        { x: i => spot(i).x, y: i => spot(i).y, rotation: i => spot(i).rotation, ease: 'none',
          scrollTrigger: { trigger: fan, start: 'top 85%', end: 'center 52%', scrub: 0.6, invalidateOnRefresh: true } });
    }
    // a turned card comes to the middle and grows until its back reads in full (the back holds the order button),
    // so on a phone it is about 290 px wide instead of 116. One card is open at a time; while it is, the scroll
    // fan stands still so it cannot pull the open card back.
    // A phone on its side is 320 to 430 px tall and a 320 px card is 480: there the card is held to the window's height,
    // never under 200 wide, the narrowest at which every back still holds its words and both buttons (2026-12-15)
    const big = () => {
      const r = rest(), tall = r.offsetHeight / r.offsetWidth;
      return Math.max(r.offsetWidth, Math.min(320, fan.clientWidth * 0.86, Math.max(200, (innerHeight - 24) / tall)));
    };
    // ...and as it opens the bar is put away (it would sit over the card's top) and the page is brought to the fan's
    // middle, where the card grows, if the card would be cut where it is. The bar holds still during that scroll
    const short = () => innerHeight < 560 && innerWidth > innerHeight;
    const inView = w => {
      if (!short()) return;
      if (C.barAway) C.barAway();
      const r = rest(), h = w * r.offsetHeight / r.offsetWidth, f = fan.getBoundingClientRect(), mid = f.top + f.height / 2;
      if (mid - h / 2 >= 8 && mid + h / 2 <= innerHeight - 8) return;
      const to = scrollY + mid - innerHeight / 2;
      C.holdBar = true;
      setTimeout(() => { C.holdBar = false; }, C.lenis && !reduce ? 1000 : 300);
      if (C.lenis && !reduce) C.lenis.scrollTo(to, { duration: 0.7 }); else scrollTo(0, to);
    };
    const setters = [];
    cards.forEach((card, i) => {
      const inner = $('.fan__inner', card), front = $('.fan__front', card), back = $('.fan__back', card);
      const flip = $('.fan__flip', card), turn = $('.turn', card);
      let move = null;   // this card's own open or close tween; a quick second tap replaces it
      // only the face turned to the viewer is drawn. Back-face culling alone let this PC's WebKit draw every back, mirrored,
      // over the fronts (2026-12-15); the swap happens edge-on, at 90 degrees, where nobody can see it
      const faces = () => { const b = Math.abs(gsap.getProperty(inner, 'rotationY')) > 90; front.style.visibility = b ? 'hidden' : ''; back.style.visibility = b ? '' : 'hidden'; };
      faces();
      const set = (open, refocus = true) => {
        if (open === card.classList.contains('is-open')) return;
        const d = reduce ? 0 : 0.85, base = rest().offsetWidth;
        if (move) move.kill();
        card.classList.remove('is-leaving');
        if (open) {
          setters.forEach((other, j) => j !== i && other(false, false));
          if (scrub) scrub.scrollTrigger.disable(false);
          const w = big();
          move = gsap.fromTo(card, { '--w': card.offsetWidth + 'px' },
            { '--w': w + 'px', x: 0, y: 0, rotation: 0, duration: d, ease: 'fondant' });
          inView(w);
        } else {
          const to = spot(i);
          card.classList.add('is-leaving');   // above the others until it is back in its place: it used to drop behind them at once
          move = gsap.to(card, { '--w': base + 'px', x: to.x, y: to.y, rotation: to.rotation, duration: d, ease: 'fondant',
            onComplete: () => {
              card.classList.remove('is-leaving');
              card.style.removeProperty('--w');
              if (scrub && !cards.some(c => c.classList.contains('is-open'))) scrub.scrollTrigger.enable();
            } });
        }
        card.classList.toggle('is-open', open);
        front.inert = open; back.inert = !open;
        flip.setAttribute('aria-expanded', String(open));
        // the focus moves once the face it goes to is drawn: a hidden face takes no focus. With less motion the turn takes
        // no time and this runs at once, so the faces must already be inert or not (keyboard check, 2026-12-15)
        gsap.to(inner, { rotationY: open ? 180 : 0, duration: d, overwrite: true, onUpdate: faces,
          onComplete: () => { faces(); if (refocus) (open ? $('a, button', back) : flip).focus({ preventScroll: true }); } });
      };
      setters[i] = set;
      flip.addEventListener('click', () => set(true));
      turn.addEventListener('click', () => set(false));
      back.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    });
    /* a click beside the open card closes it. Ghady's iPhone, 2026-12-14: one tap beside it turned another card, the next
       three did nothing. On a phone the open card covers the others, so they take no tap until it is closed (saison.css) */
    // Ghady's iPhone, 2026-12-15: a card left open while he tapped the next section stayed open. So a tap anywhere outside
    // the open card closes it, in any section, and so does scrolling the cards away
    const shut = () => { const i = cards.findIndex(c => c.classList.contains('is-open')); if (i >= 0) setters[i](false, false); };
    const beside = t => { const i = cards.findIndex(c => c.classList.contains('is-open')); if (i >= 0 && !cards[i].contains(t)) setters[i](false, false); };
    addEventListener('click', e => beside(e.target), true);
    // Safari on a phone sends no click for a tap on text or a picture when only the document listens (Safari's engine on
    // this PC, 2026-12-15), so a tap is also read from the touch itself. A finger that moved was scrolling, not tapping
    let touch = null;
    addEventListener('touchstart', e => { const t = e.touches[0]; touch = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, at: e.timeStamp } : null; }, { passive: true, capture: true });
    addEventListener('touchend', e => {
      const t = e.changedTouches[0];
      if (touch && t && Math.hypot(t.clientX - touch.x, t.clientY - touch.y) < 10 && e.timeStamp - touch.at < 600) beside(e.target);
      touch = null;
    }, { passive: true, capture: true });
    new IntersectionObserver(es => es.forEach(e => { if (e.intersectionRatio < 0.35) shut(); }), { threshold: [0, 0.35] }).observe(fan);
  }

  /* ---------- Cadeaux: the six choices drop into the box, one by one ---------- */
  $$('.giftbox').forEach(box => {
    const strips = $$('.strip', box);
    const rot = s => parseFloat(s.style.getPropertyValue('--r')) || 0;
    strips.forEach(s => gsap.set(s, { x: 0, y: 0, xPercent: -50, yPercent: -50, rotation: rot(s) }));
    if (reduce) return;
    const tl = gsap.timeline({ scrollTrigger: { trigger: box, start: 'top 74%', once: true } });
    strips.forEach((s, i) => tl.fromTo(s,
      { y: () => -box.offsetHeight * 0.8, rotation: rot(s) + (i % 2 ? 26 : -26), autoAlpha: 0 },
      { y: 0, rotation: rot(s), autoAlpha: 1, duration: 1, ease: 'land' }, i * 0.17));
  });

  /* ---------- the steps: a line draws from circle to circle, each circle lands as the line reaches it.
     Timed, not scrubbed: a scrubbed line sat half drawn wherever the reader stopped scrolling ---------- */
  if (!reduce && window.DrawSVGPlugin) {
    $$('.steps-wrap').forEach(w => {
      const line = $('.steps__line', w), p = line && $('path', line), ns = $$('.step__n', w);
      const tl = gsap.timeline({ scrollTrigger: { trigger: w, start: phone() ? 'top 94%' : 'top 80%', once: true } });
      tl.from(ns, { scale: 0.4, autoAlpha: 0, duration: 0.55, ease: 'land', stagger: 0.7 }, 0);
      if (p && getComputedStyle(line).display !== 'none')   // the line is hidden on phones, where the steps stack
        tl.fromTo(p, { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.4, ease: 'none' }, 0.1);
    });
    $$('.route').forEach(r => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: r, start: 'top 75%', once: true } });
      tl.from($$('.r-dot', r), { scale: 0, transformOrigin: '50% 50%', duration: 0.5, stagger: 1.3 }, 0)
        .fromTo($('.r-line', r), { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.6 }, 0.3)
        .from($$('.city', r), { autoAlpha: 0, y: 10, duration: 0.6, stagger: 1.3 }, 0.1);
    });
  }

  /* ---------- the catalogue: tabs reflow the grid, pieces slide to their new places ---------- */
  const grid = $('.grid[data-filter]');
  if (grid) {
    const tabs = $$('.tab'), cards = $$('.gcard', grid);
    const apply = (f, animate) => {
      tabs.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.f === f)));
      const state = animate && window.Flip ? Flip.getState(cards) : null;
      cards.forEach(c => { c.hidden = !(f === 'all' || c.dataset.group === f); });
      if (state) Flip.from(state, {
        duration: 0.75, ease: 'fondant', absolute: true, nested: true,
        onEnter: els => gsap.fromTo(els, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 0.6 }),
        onLeave: els => gsap.to(els, { autoAlpha: 0, scale: 0.92, duration: 0.4 })
      });
      ScrollTrigger.refresh();
    };
    tabs.forEach(t => t.addEventListener('click', () => {
      apply(t.dataset.f, !reduce);
      const u = new URL(location.href);
      t.dataset.f === 'all' ? u.searchParams.delete('saison') : u.searchParams.set('saison', t.dataset.f);
      history.replaceState(null, '', u);
    }));
    const pre = new URLSearchParams(location.search).get('saison');
    if (pre && tabs.some(t => t.dataset.f === pre)) apply(pre, false);
  }
})();
