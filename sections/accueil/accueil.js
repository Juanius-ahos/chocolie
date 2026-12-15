/* The bar's name and Commander sit on the page, so the name takes the colour of the section under the bar
   (the site's own header does this in site.js; the lab bar is a different element). */
(() => {
  'use strict';
  const bar = document.querySelector('.bar');
  if (!bar) return;
  const themed = [...document.querySelectorAll('main > [data-theme], body > footer[data-theme]')].reverse();
  let theme = '', ticking = false;
  /* On the way down the bar leaves; a few pixels back up and it returns. `turn` is where the last change of direction
     happened, so a trembling finger or the end of a smooth scroll never makes it blink.
     A link keeps the focus after a mouse press, and after coming back from WhatsApp. Only the Tab key counts as being in
     the bar (`tabbing`): with any focus, one click on Commander kept the bar on screen for good. */
  let turn = scrollY, away = false, tabbing = false;
  addEventListener('keydown', e => { if (e.key === 'Tab') tabbing = true; }, true);
  for (const ev of ['pointerdown', 'wheel', 'touchstart']) addEventListener(ev, () => { tabbing = false; }, { capture: true, passive: true });
  const root = document.documentElement;
  const set = on => { if (on !== away) { away = on; root.classList.toggle('bar-away', on); } };
  const C = window.CHOC || {};
  const direction = () => {
    const y = scrollY;
    if (C.holdBar) { turn = y; return; }   // the page is being brought to an opened Noël card (parts.js): the bar stays put
    if (y + innerHeight > root.scrollHeight - 6) { turn = y; return; }   // the very bottom: an iPhone's bounce is not a way up
    if (y < 60 || (y < turn - 10 && away)) { set(false); turn = y; }
    else if (y > turn + 10 && !away) { if (!(tabbing && bar.contains(document.activeElement))) set(true); turn = y; }
    else turn = away ? Math.max(turn, y) : Math.min(turn, y);
  };
  bar.addEventListener('focusin', () => { if (tabbing) { set(false); turn = scrollY; } });
  // an opened Noël card on a short window wants the whole height, so it puts the bar away; a scroll back up returns it
  C.barAway = () => { set(true); turn = scrollY; };
  const sync = () => {
    ticking = false;
    direction();
    const line = bar.offsetTop + bar.offsetHeight / 2;   // where it rests, not where it is while it hides
    for (const s of themed) {
      const r = s.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) {
        const t = s.dataset.live || s.dataset.theme;
        if (t !== theme) bar.dataset.theme = theme = t;
        break;
      }
    }
  };
  const tick = () => { if (!ticking) { ticking = true; requestAnimationFrame(sync); } };
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', tick);
  sync();
})();

/* Lab, accueil: the melt plays once each time the page is opened or refreshed and holds its last frame (the two stacked
   pieces). Ghady, 2026-12-14: "remove the replay video button, the video should play once on each refresh". No controls.
   Refreshed lower down the page, it waits until the landing is seen. Reduced motion, or a browser that refuses to start
   it (an iPhone saving its battery): the finished melt as a still.
   B's first picture is a <picture> behind the video (a poster cannot change with the screen): upright phones have their
   own cut of the film (tools/melt_phone.py). Turned on its side or back, the phone loads the other cut. */
(() => {
  'use strict';
  const C = window.CHOC || {};
  const fig = document.querySelector('.melt');
  if (!fig) return;
  const v = fig.querySelector('video');
  const pic = fig.querySelector('picture');
  const still = () => {
    if (!pic) { v.poster = v.dataset.end; return; }
    for (const s of pic.children) s[s.tagName === 'IMG' ? 'src' : 'srcset'] = s.dataset.end;
    v.style.display = 'none'; pic.style.visibility = '';
  };
  // both fade in at the top, so the first picture would show through the pour once the film has moved on
  if (pic) v.addEventListener('timeupdate', () => { if (v.currentTime > 0) pic.style.visibility = 'hidden'; });
  v.muted = true;
  if (C.reduce) { still(); return; }

  const seen = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    seen.disconnect();
    const p = v.play();
    if (p) p.catch(still);
  }, { threshold: 0.2 });
  seen.observe(v);
  if (pic) matchMedia('(max-width: 760px) and (orientation: portrait)').addEventListener('change', () => {
    const p = (v.load(), v.play());
    if (p) p.catch(still);
  });
  if (!window.gsap) return;
  /* A: the window opens from the top as the melt starts. B has no window: the melt simply plays on the page */
  if (!fig.closest('.hero2--fondu')) {
    const r = getComputedStyle(fig).borderTopLeftRadius;
    gsap.fromTo(fig, { clipPath: `inset(0% 0% 100% 0% round ${r})` },
      { clipPath: `inset(0% 0% 0% 0% round ${r})`, duration: 1.4, ease: 'fondant', delay: 0.1, clearProps: 'clipPath' });
  }
})();
