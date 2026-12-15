/* Lab, section 5: the box opens once, when it is well on screen. The lid lifts, then slides away to the right, and what
   is under it is already moving. Without GSAP or with reduced motion the box is simply open. */
(() => {
  const d = document, sec = d.querySelector('.coffret');
  if (!sec) return;
  const $ = s => sec.querySelector(s), lid = $('.cof__lid'), vids = [...sec.querySelectorAll('video')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // fetch the clips one screen ahead, so they move the moment the lid leaves
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { vids.forEach(v => { if (v.offsetParent) v.preload = 'auto'; }); io.disconnect(); }
    }, { rootMargin: '100% 0px' });
    io.observe(sec);
  }
  if (reduce || !window.gsap || !window.ScrollTrigger) { sec.classList.add('is-open'); return; }

  lid.innerHTML = '<span class="cof__noms">' + '<i></i>'.repeat(14) + '</span>';   // the ribbon's printed names: the styles show as many as fit

  const ombre = $('.cof__ombre'), both = [ombre, lid];
  const open = gsap.timeline({ paused: true, onComplete: () => sec.classList.add('is-open') });
  gsap.set(both, { transformPerspective: 1700, transformOrigin: '60% 70%', willChange: 'transform' });
  open
    // lifted off: closer to the eye, while its shadow opens out under it
    .to(lid, { scale: 1.05, y: -16, rotationX: 5, duration: 0.55, ease: 'power2.out' }, 0)
    .to(ombre, { opacity: 1, scale: 1.03, x: 14, y: 30, duration: 0.55, ease: 'power2.out' }, 0)
    // and away
    .to(both, { xPercent: 124, yPercent: -7, rotation: 9, rotationY: -10, duration: 1.35, ease: 'fondant' }, 0.34)
    .from(vids, { scale: 1.28, duration: 1.7, ease: 'power3.out', stagger: { each: 0.07 }, clearProps: 'transform' }, 0.62);

  // Scrolling down, it opens at once. On a direct link the page lands here while it is still loading, so the closed box stays
  // until that is over and the lid has been on screen for a moment; otherwise it would be half gone when first seen.
  let seen = false, ready = false;
  const go = () => { if (seen && ready) open.play(); }, wait = ms => new Promise(r => setTimeout(r, ms));
  const loaded = d.readyState === 'complete' ? 0 : new Promise(r => addEventListener('load', r, { once: true }));
  const pic = new Image(); pic.src = getComputedStyle(lid).borderImageSource.slice(5, -2);
  Promise.race([Promise.all([loaded, pic.decode().catch(() => 0)]), wait(5000)]).then(() => wait(700)).then(() => { ready = true; go(); });
  ScrollTrigger.create({ trigger: sec, start: 'top 42%', once: true, onEnter: () => { seen = true; go(); } });
})();
