/* Lab, Votre logo, version A: the shop. Every order goes through WhatsApp (plain links, so they work without this file):
   what is left here is which box is in front on a phone, and how the shelf arrives. */
(() => {
  'use strict';
  const sec = document.querySelector('.shop');
  if (!sec) return;
  const C = window.CHOC || {}, G = window.gsap, reduce = !!C.reduce, phone = C.phone || (() => false);
  const $ = (s, r = sec) => r.querySelector(s), $$ = (s, r = sec) => [...r.querySelectorAll(s)];

  /* a phone: which box is in front of the swipe row (the css shows only its name and button). The keyboard still reaches
     the others: focus scrolls a box in, and it becomes the front one */
  const shelf = $('.shelf');
  if (window.IntersectionObserver) {
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-front', e.intersectionRatio > 0.55)), { root: shelf, threshold: [0, 0.55, 0.56, 1] });
    $$('.tile').forEach(t => io.observe(t));
  } else $$('.tile').forEach(t => t.classList.add('is-front'));

  /* ---------- arrival: each tile opens from its lower edge while its photo settles ---------- */
  if (G && !reduce && window.ScrollTrigger) {
    const tiles = $$('.tile');
    G.set(tiles, { clipPath: 'inset(100% 0% 0% 0% round 1.15rem)' });
    G.set($$('.tile__ph img'), { scale: 1.16, transformOrigin: '50% 80%' });
    ScrollTrigger.create({ trigger: $('.shelf'), start: phone() ? 'top 94%' : 'top 82%', once: true, onEnter: () => {
      G.to(tiles, { clipPath: 'inset(0% 0% 0% 0% round 1.15rem)', duration: 1.15, ease: 'fondant', stagger: 0.12, clearProps: 'clipPath' });
      G.to($$('.tile__ph img'), { scale: 1, duration: 1.5, ease: 'fondant', stagger: 0.12, clearProps: 'transform' });
      // opacity, not visibility: a hidden order button would lose the keyboard that has just reached it
      G.from($$('.tile__txt > *'), { y: 22, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.05, delay: 0.55, clearProps: 'all' });
    } });
  }
})();
