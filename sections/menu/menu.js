/* The phone menu, classic. Elie, 2026-12-17, through Ghady ("remove them too"): no chocolate pour and no drips. It fades in
   over the page on the page's own cream, under a straight chocolate band that carries the name and Fermer, and the names
   come in just after; closing fades it away. The pour (2026-12-14, "the menu should open like the same transition as the
   chocolate melt") is in design/lab-archive/2026-12-17-classique. */
(() => {
  'use strict';
  const gsap = window.gsap, C = window.CHOC || {}, d = document;
  const btn = d.querySelector('.menu-btn'), sheet = d.getElementById('menu');
  if (!btn || !sheet || !sheet.showModal) return;
  const $ = s => sheet.querySelector(s);
  const top = $('.sheet__top'), cross = $('.sheet__close');
  if (!top || !cross) return;
  const words = [...sheet.querySelectorAll('.sheet__in li, .sheet__foot')], calm = C.reduce || !gsap;

  /* ---------- open, close ---------- */
  let state = 'closed', want = false, tl = null, keyed = false;
  const said = open => { btn.setAttribute('aria-expanded', String(open)); if (C.lenis) open ? C.lenis.stop() : C.lenis.start(); };
  /* nothing moves behind the menu: its clips wait, and so does what listens to 'menu' (the snow), and the landing's film
     goes on where it was instead of playing to nobody */
  let clips = [];
  const behind = still => {
    if (still) { clips = [...d.querySelectorAll('video')].filter(v => !v.paused); clips.forEach(v => v.pause()); }
    else { clips.forEach(v => { const p = v.play(); p && p.catch(() => {}); }); clips = []; }
    dispatchEvent(new CustomEvent('menu', { detail: still }));
  };

  const open = () => {
    state = 'opening'; said(true); behind(true);
    sheet.showModal(); if (!keyed) sheet.focus({ preventScroll: true });   // a finger needs no ring on the first link
    if (calm) { sheet.classList.add('is-open'); state = 'open'; return; }
    tl = gsap.timeline({ onComplete: () => { tl = null; state = 'open'; gsap.set(words, { clearProps: 'opacity,visibility,transform' }); go(); } });
    tl.fromTo(sheet, { autoAlpha: 0 }, { autoAlpha: 1, duration: .3, ease: 'power1.out' }, 0)
      .fromTo(words, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .5, ease: 'power3.out', stagger: .04 }, .1)
      .add(() => { sheet.classList.add('is-open'); if (keyed) cross.focus({ preventScroll: true }); }, .05);
  };
  const shut = () => {
    sheet.classList.remove('is-open'); state = 'closed';
    if (sheet.open) sheet.close();
    if (gsap) gsap.set([sheet, ...words], { clearProps: 'opacity,visibility,transform' });
    behind(false);
  };
  const close = () => {
    state = 'closing'; said(false);
    if (calm) { shut(); return; }
    sheet.classList.remove('is-open');
    tl = gsap.timeline({ onComplete: () => { tl = null; shut(); go(); } });
    tl.to(sheet, { autoAlpha: 0, duration: .24, ease: 'power1.in' }, 0);
  };
  /* a tap while it is still opening or closing is kept: the movement hurries to its end, then the other way starts */
  const go = () => {
    if (tl) { tl.timeScale(2.6); return; }
    if (want && state === 'closed') open(); else if (!want && state === 'open') close();
  };
  const ask = v => { if (v !== want) { want = v; go(); } };

  btn.addEventListener('click', e => { keyed = !e.detail; ask(true); });
  cross.addEventListener('click', () => ask(!want));
  sheet.addEventListener('cancel', e => { e.preventDefault(); ask(false); });
  // a second Escape closes a dialog whatever the page says
  sheet.addEventListener('close', () => { if (state === 'closed' || sheet.open) return; if (tl) tl.kill(); tl = null; want = false; said(false); shut(); });
  /* a link to another page leaves the menu as it is, the page goes with it. WhatsApp and Instagram open beside it, so it closes */
  sheet.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (cross.contains(e.target)) return;
    if (state === 'opening' || state === 'closing') {
      // the corner where Menu and Fermer sit answers all the way through, also while neither is drawn there yet
      const r = btn.getBoundingClientRect(), there = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      if (state === 'closing') e.preventDefault();   // a menu on its way out leads nowhere
      if (there) { keyed = false; ask(!want); return; }
    }
    /* a place on this one page: the page goes there behind the menu, then the menu fades away onto it. Lenis is stopped
       while the menu is open, so the jump is forced; a hash in the address would only be noise (Ghady, 2026-12-15) */
    const to = a && a.origin === location.origin && a.pathname === location.pathname && a.hash && d.querySelector(a.hash);
    if (to && state !== 'closing') {
      e.preventDefault();
      const y = to.id === 'main' ? 0 : Math.round(to.getBoundingClientRect().top + scrollY);
      if (C.lenis) C.lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y);
      ask(false); return;
    }
    if (a && state !== 'closing' && (a.origin !== location.origin || a.pathname === location.pathname)) setTimeout(() => ask(false), 0);
  });
  addEventListener('pageshow', e => { if (e.persisted && sheet.open) { if (tl) tl.kill(); tl = null; want = false; said(false); shut(); } });
})();
