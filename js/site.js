/* Maison Chocolie: what every page shares.
   Loaded deferred, after GSAP, its plugins and Lenis. hero.js and home.js add the home page's own mechanics. */
(() => {
  'use strict';
  const d = document;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  /* the one-screen phone layout (2026-12-14) exists only where the new bar is: the lab, until Ghady's picks move into the
     site. The real pages still have the old header (.top), so this is false there and nothing on them changes */
  const phoneQ = matchMedia('(max-width: 760px) and (orientation: portrait)'), newBar = !!d.querySelector('.bar');
  const phone = () => newBar && phoneQ.matches;
  const C = (window.CHOC = { reduce, fine, phone, lenis: null });

  const show = el => { el.style.visibility = 'visible'; el.style.animation = 'none'; };

  /* ---------- a creation's photos: the chips under the arch switch which one it shows (no GSAP needed) ---------- */
  d.querySelectorAll('.prod__ph').forEach(ph => {
    const shots = [...ph.querySelectorAll('.shot')], chips = [...ph.querySelectorAll('.chip')];
    let want = 0;
    chips.forEach((chip, i) => chip.addEventListener('click', () => {
      want = i;
      chips.forEach((c, j) => c.setAttribute('aria-pressed', String(j === i)));
      // the photo on show stays until the next one has arrived, so the arch is never empty on a slow line
      const img = shots[i].querySelector('img');
      const ready = img.complete ? Promise.resolve() : new Promise(r => {
        img.addEventListener('load', r, { once: true });
        img.addEventListener('error', r, { once: true });
      });
      ready.then(() => { if (want === i) shots.forEach((s, j) => s.classList.toggle('is-on', j === i)); });
    }));
  });

  /* without GSAP the page still works: everything visible, native scroll */
  if (!window.gsap) { d.querySelectorAll('[data-reveal]').forEach(show); return; }

  gsap.registerPlugin(...['ScrollTrigger', 'SplitText', 'CustomEase', 'Flip', 'Draggable', 'InertiaPlugin', 'DrawSVGPlugin']
    .map(n => window[n]).filter(Boolean));
  /* the house ease: slow start, long soft settle, like chocolate finding its level */
  CustomEase.create('fondant', '0.65,0.05,0.15,1');
  /* a piece landing in its box: a small overshoot, then still */
  CustomEase.create('land', 'M0,0 C0.24,0 0.38,1.16 0.58,1.05 0.7,0.99 0.82,1 1,1');
  gsap.defaults({ ease: 'fondant', duration: 0.9 });

  /* ---------- smooth scroll, wired into GSAP's clock ---------- */
  if (!reduce && window.Lenis) {
    const lenis = (C.lenis = new Lenis({ lerp: 0.1, allowNestedScroll: true }));
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  /* in-page links marked data-glide travel through the page instead of jumping */
  d.querySelectorAll('a[data-glide]').forEach(a => a.addEventListener('click', e => {
    const target = d.querySelector(a.getAttribute('href'));
    if (!target || !C.lenis) return;
    e.preventDefault();
    C.lenis.scrollTo(target, { duration: 2.6, easing: gsap.parseEase('fondant') });
  }));

  /* ---------- header: text colour follows the section under it, hides on the way down ---------- */
  const top = d.querySelector('.top');
  const themed = [...d.querySelectorAll('main > [data-theme], body > footer[data-theme]')].reverse();
  let lastY = scrollY, theme = '';
  function syncHeader() {
    if (!top) return;
    const line = top.offsetHeight / 2;
    for (const s of themed) {
      const r = s.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) {
        const t = s.dataset.live || s.dataset.theme;
        if (t !== theme) top.dataset.theme = theme = t;
        break;
      }
    }
    const y = scrollY;
    if (y > lastY + 6 && y > innerHeight * 0.6) top.classList.add('is-hidden');
    else if (y < lastY - 6 || y < 40) top.classList.remove('is-hidden');
    lastY = y;
  }
  C.syncHeader = syncHeader;
  if (C.lenis) C.lenis.on('scroll', syncHeader); else addEventListener('scroll', syncHeader, { passive: true });
  addEventListener('resize', syncHeader);
  top && top.addEventListener('focusin', () => top.classList.remove('is-hidden'));

  /* ---------- menu (a modal dialog: focus stays inside, Escape closes) ---------- */
  const menuBtn = d.querySelector('.menu-btn'), sheet = d.getElementById('menu');
  if (menuBtn && sheet && sheet.showModal && !('own' in sheet.dataset)) {   // data-own: the lab's menu has its own script
    const open = () => {
      sheet.showModal();
      requestAnimationFrame(() => sheet.classList.add('is-open'));
      menuBtn.setAttribute('aria-expanded', 'true');
      C.lenis && C.lenis.stop();
    };
    const close = () => {
      sheet.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
      C.lenis && C.lenis.start();
      setTimeout(() => sheet.close(), reduce ? 0 : 380);
    };
    menuBtn.addEventListener('click', open);
    sheet.querySelector('.sheet__close').addEventListener('click', close);
    sheet.addEventListener('cancel', e => { e.preventDefault(); close(); });
    sheet.addEventListener('click', e => { if (e.target.closest('a')) close(); });
  }

  /* ---------- section colours ease into each other as you scroll ---------- */
  if (!reduce) {
    const secs = [...d.querySelectorAll('main > [data-bg]')];
    const look = secs.map(s => { const cs = getComputedStyle(s); return { bg: cs.backgroundColor, fg: cs.color }; });
    for (let i = 1; i < secs.length; i++) {
      const a = secs[i - 1], b = secs[i], A = look[i - 1], B = look[i];
      if (b.hasAttribute('data-solid') || A.bg === B.bg) continue;   // a drip boundary stays a clean edge
      const bg = gsap.utils.interpolate(A.bg, B.bg), fg = gsap.utils.interpolate(A.fg, B.fg);
      const paint = p => {
        const c = bg(p), f = fg(p);
        // colour and background, plus the two variables muted text and step circles read (Chrome does not
        // refresh a colour-mix of currentColor when only the parent's colour changes; a variable it does)
        for (const s of [a, b]) { s.style.backgroundColor = c; s.style.color = f; s.style.setProperty('--fg', f); s.style.setProperty('--sec-bg', c); }
        a.dataset.live = b.dataset.live = p < 0.5 ? a.dataset.theme : b.dataset.theme;
      };
      ScrollTrigger.create({ trigger: b, start: 'top 62%', end: 'top 38%', onUpdate: s => paint(s.progress), onRefresh: s => paint(s.progress) });
    }
  }

  /* ---------- type: headings rise out of a mask, by line or by word ---------- */
  const fonts = d.fonts ? Promise.race([d.fonts.ready, new Promise(r => setTimeout(r, 1600))]) : Promise.resolve();

  /* Gloock's p, g, y and ç reach further than a mask does, below the line and to the sides: each mask gets that room, and its margin takes
     it back so nothing moves. Without it their feet stayed cut until the title had landed */
  const room = C.room = split => { (split.masks || []).forEach(m => { m.style.padding = '0 .12em .16em'; m.style.margin = '0 -.12em -.16em'; }); return split; };

  function rise(el, kind, tl, at) {
    const split = room(SplitText.create(el, { type: kind, mask: kind }));
    const hl = el.querySelector('.hl');
    gsap.set(el, { autoAlpha: 1 });   // headings below the fold were set to 0 while they waited
    show(el);
    tl.from(split[kind], { yPercent: 118, duration: 1.15, stagger: kind === 'words' ? 0.075 : 0.11,
      onComplete: () => { split.revert(); show(el); } }, at);
    if (hl) tl.fromTo(el, { '--hl': 0 }, { '--hl': 1, duration: 0.8 }, '>-0.45');
  }

  /* the first screen: its marked parts arrive in order */
  const intro = [...d.querySelectorAll('[data-reveal]')];
  const scrolled = [...d.querySelectorAll('[data-split]')].filter(el => !intro.includes(el));
  if (reduce) intro.forEach(show);
  else {
    scrolled.forEach(el => { gsap.set(el, { autoAlpha: 0 }); if (el.querySelector('.hl')) el.style.setProperty('--hl', 0); });
    intro.forEach(el => { if (el.querySelector('.hl')) el.style.setProperty('--hl', 0); });
  }
  fonts.then(() => {
    if (!reduce && intro.length) {
      const tl = gsap.timeline({ delay: 0.1 });
      intro.forEach((el, i) => {
        const at = i * 0.12;
        if (/^H[1-3]$/.test(el.tagName)) rise(el, el.dataset.split === 'words' ? 'words' : 'lines', tl, at);
        else { show(el); tl.from(el, { autoAlpha: 0, y: 18, duration: 0.9 }, at + 0.3); }
      });
    }
    if (!reduce) scrolled.forEach(el => ScrollTrigger.create({
      trigger: el, start: phone() ? 'top 97%' : 'top 86%', once: true,   // a phone: the title arrives with its section, never after an empty band
      onEnter: () => rise(el, el.dataset.split === 'words' ? 'words' : 'lines', gsap.timeline(), 0)
    }));
    ScrollTrigger.refresh();
    syncHeader();
  });

  /* ---------- reels play muted only while they are on screen ---------- */
  const reels = d.querySelectorAll('video[data-inview]');
  if (reels.length && !reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) { v.preload = 'auto'; const p = v.play(); p && p.catch(() => {}); } else v.pause();
    }), { threshold: 0.2 });
    reels.forEach(v => io.observe(v));
  }

  syncHeader();
})();
