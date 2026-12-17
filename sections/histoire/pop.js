/* Notre histoire as a popup (Ghady, 2026-12-15: "Yes, build it", on the picture of it over the footer). Every Notre histoire
   link opens it: the top bar's, the menu's and the footer's. Classic since 2026-12-17 (Elie, through Ghady: no chocolate
   pour, no drips): the page darkens, the card rises a little as it fades in, under a straight chocolate band with the name
   and Fermer, and the words follow; then the title rises line by line and Congo takes its chocolate. Closing fades it away.
   The words are Elie's own story. The pour is in design/lab-archive/2026-12-17-classique.
   Nothing moves behind it, as behind the menu: Lenis stops, the clips wait, the snow rests (it listens to 'menu'). A link in
   the open menu lets the menu go first. Escape, Fermer and a tap beside the card close it. */
(() => {
  'use strict';
  const d = document, gsap = window.gsap, C = window.CHOC || {}, pop = d.getElementById('histoire');
  if (!pop || !pop.showModal) return;
  const $ = s => pop.querySelector(s);
  const card = $('.pop__card'), cross = $('.pop__close'), img = $('.hist__ph img'), h2 = $('h2'), txt = $('.hist__txt');
  if (!card || !cross || !img || !h2 || !txt) return;
  const words = [...txt.children].filter(e => e !== h2);
  const calm = C.reduce || !gsap, menu = d.getElementById('menu'), menuBtn = d.querySelector('.menu-btn');

  /* ---------- the story arriving: the title rises line by line and Congo takes its chocolate. The three countries on a thread
     made way for Elie's own text (2026-12-17); that version is in design/lab-archive/2026-12-17-classique ---------- */
  let show = null, split = null;
  const prime = () => {   // its first state, set before the card shows
    pop.classList.add('is-arriving');
    split = window.SplitText ? SplitText.create(h2, { type: 'lines', mask: 'lines' }) : null;
    if (split && C.room) C.room(split);
    show = gsap.timeline({ paused: true, defaults: { ease: 'fondant' }, onComplete: rested });
    if (split) show.from(split.lines, { yPercent: 118, duration: 1.05, stagger: .11 }, 0);
    show.fromTo(h2, { '--hl': 0 }, { '--hl': 1, duration: .8 }, .62)
      .fromTo(img, { scale: 1.14 }, { scale: 1, duration: 1.8, ease: 'power3.out' }, 0);
  };
  const rested = () => {   // the story at rest, wherever its arrival had got to
    if (show) { show.kill(); show = null; }
    if (split) { split.revert(); split = null; }
    h2.style.removeProperty('--hl');
    pop.classList.remove('is-arriving');
    if (!gsap) return;
    gsap.set(img, { clearProps: 'transform' });
  };

  /* a window shorter than the card lets it scroll inside the popup, and only then (pop.css) */
  const fit = () => {
    const cs = getComputedStyle(pop), room = pop.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    pop.classList.toggle('is-long', card.offsetHeight > room + 1);
  };

  /* ---------- open, close ---------- */
  let state = 'closed', want = false, tl = null, keyed = false, opener = null, clips = [];
  const SCRIM = a => `rgba(43,23,13,${a})`;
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
    pop.showModal(); pop.focus({ preventScroll: true }); fit();   // a finger needs no ring on Fermer
    if (calm) { pop.classList.add('is-open'); state = 'open'; if (keyed) cross.focus({ preventScroll: true }); return; }
    prime();
    tl = gsap.timeline({ paused: true, onComplete: () => { tl = null; state = 'open'; gsap.set([card, ...words], { clearProps: 'opacity,visibility,transform' }); go(); } });
    tl.fromTo(pop, { backgroundColor: SCRIM(0) }, { backgroundColor: SCRIM(.62), duration: .4, ease: 'power1.out' }, 0)
      .fromTo(card, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: .55, ease: 'power3.out' }, .04)
      .fromTo(words, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .55, ease: 'power3.out', stagger: .05 }, .22)
      .add(() => { if (show) show.play(); pop.classList.add('is-open'); if (keyed) cross.focus({ preventScroll: true }); }, .12);
    // the card is laid out for the first time here: the movement starts once that is done, or its first frames would be lost
    requestAnimationFrame(() => requestAnimationFrame(() => tl && tl.play()));
  };
  const shut = () => {
    pop.classList.remove('is-open', 'is-long'); state = 'closed';
    if (pop.open) pop.close();
    rested();
    if (gsap) { gsap.set(pop, { clearProps: 'backgroundColor' }); gsap.set([card, ...words], { clearProps: 'opacity,visibility,transform' }); }
    behind(false); back();
  };
  const close = () => {
    state = 'closing';
    if (calm) { shut(); return; }
    if (show) show.pause();   // the story stays as it is while it fades
    pop.classList.remove('is-open');
    tl = gsap.timeline({ onComplete: () => { tl = null; shut(); } });
    tl.to(card, { autoAlpha: 0, y: 14, duration: .26, ease: 'power1.in' }, 0)
      .fromTo(pop, { backgroundColor: SCRIM(.62) }, { backgroundColor: SCRIM(0), duration: .3, ease: 'power1.in' }, .04);
  };
  /* a tap while it is still opening or closing is kept: the movement hurries to its end, then the other way starts */
  const go = () => {
    if (tl) { tl.timeScale(2.6); return; }
    if (want && state === 'closed') open(); else if (!want && state === 'open') close();
  };
  const ask = v => { if (v !== want) { want = v; go(); } };

  /* every Notre histoire on the page. The one in the open menu waits for the menu to fade away (menu.js leaves the page where
     it is: the popup is no place to scroll to) */
  d.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href="#histoire"]');
    if (!a || pop.contains(a)) return;
    e.preventDefault(); opener = a; keyed = !e.detail;
    if (menu && menu.open && menu.contains(a)) menu.addEventListener('close', () => ask(true), { once: true });
    else ask(true);
  });
  cross.addEventListener('click', e => { quiet = e.detail > 0; ask(false); });
  // the second Fermer, at the foot of a story longer than the window (pop.css): the one in the band has scrolled away
  const fin = $('.pop__fin');
  if (fin) fin.addEventListener('click', e => { quiet = e.detail > 0; ask(false); });
  pop.addEventListener('cancel', e => { e.preventDefault(); quiet = false; ask(false); });
  // a second Escape closes a dialog whatever the page says
  pop.addEventListener('close', () => { if (state === 'closed' || pop.open) return; if (tl) tl.kill(); tl = null; want = false; shut(); });
  /* a tap beside the card closes it, when the press began there too (a drag out of the text does not). Instagram opens
     beside it, so the story closes behind; a story on its way out leads nowhere */
  let down = null;
  pop.addEventListener('pointerdown', e => { down = e.target; });
  pop.addEventListener('click', e => {
    if (e.target === pop) { if (down === pop) { quiet = true; ask(false); } return; }
    const a = e.target.closest('a');
    if (!a) return;
    if (state === 'closing') { e.preventDefault(); return; }
    if (a.origin !== location.origin) setTimeout(() => ask(false), 0);
  });
  /* the page under it stays where it is: the wheel and the keys that scroll a page do nothing here, unless the story itself is
     longer than the window. Lenis holds the page too, but there is no Lenis when motion is reduced, and none for the keys */
  const KEYS = [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'];
  pop.addEventListener('wheel', e => { if (!pop.classList.contains('is-long')) e.preventDefault(); }, { passive: false });
  pop.addEventListener('keydown', e => { if (!pop.classList.contains('is-long') && KEYS.includes(e.key) && !(e.key === ' ' && e.target.closest('button'))) e.preventDefault(); });
  addEventListener('pageshow', e => { if (e.persisted && pop.open) { if (tl) tl.kill(); tl = null; want = false; shut(); } });
  const again = () => { if (pop.open && !tl) fit(); };
  new ResizeObserver(again).observe(card);
  addEventListener('resize', again);
})();
