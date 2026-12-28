/* Lab, Nos créations: the row of creations. It starts at the left under the heading. The name of the chocolate in
   front reads in gold under the heading and rolls to the next as the row moves. Which one is in front follows how far
   the row has travelled, so each of the nine takes the lead once on any screen (arrows step one name at a time); on a
   computer the card under the mouse or the keyboard takes it too. The mouse can grab and throw the row; touch keeps the
   browser's own swipe and, on a phone, its snap. On a computer the photo under the mouse leans in and drifts with it.
   Reduced motion: the name changes without the roll and the photos stay still. */
(() => {
  'use strict';
  const d = document, C = window.CHOC || {}, G = window.gsap;
  const row = d.querySelector('.row2');
  if (!row) return;
  const sec = row.closest('section'), out = sec.querySelector('.cre2__name span'), bar = sec.querySelector('.track i');
  const items = [...row.children], n = items.length;
  const names = items.map(li => (li.querySelector('.card__name') || li).textContent.trim());
  const reduce = !!C.reduce, rolls = !!(G && window.SplitText) && !reduce;
  const max = () => Math.max(0, row.scrollWidth - row.clientWidth);
  const lead = () => { const m = max(); return m > 0 ? Math.round(row.scrollLeft / m * (n - 1)) : 0; };
  let cur = -1, over = -1, held = false, split = null, roll = null, seen = false;

  /* the photos are unpacked while the landing is still on screen, so a card never arrives as an empty frame */
  const unpack = () => row.querySelectorAll('img').forEach(i => { i.decoding = 'sync'; if (i.decode) i.decode().catch(() => {}); });
  if (d.readyState === 'complete') unpack(); else addEventListener('load', unpack, { once: true });

  const show = i => {
    if (i === cur) return;
    cur = i;
    items.forEach((li, k) => li.classList.toggle('is-front', k === i));
    if (roll) roll.kill();
    if (split) split.revert();
    out.textContent = names[i];
    if (!rolls) return;
    split = SplitText.create(out, { type: 'chars', mask: 'chars' });
    if (C.room) C.room(split);   // Prestige, Ruby, Teddy: the g and the y keep their feet
    // before the section is on screen the name waits below its line; after, each change rolls in
    roll = seen ? G.from(split.chars, { yPercent: 125, duration: 0.75, ease: 'fondant', stagger: 0.028 })
                : G.set(split.chars, { yPercent: 125 });
  };
  const update = () => {
    show(over >= 0 ? over : lead());
    const m = max();
    if (bar) bar.style.transform = `scaleX(${m > 0 ? 0.12 + 0.88 * row.scrollLeft / m : 1})`;
  };
  /* long descriptions: four lines under the photo, and Voir plus opens the whole text in a window of its own, so the row
     never changes height. Measured again when the card's width changes */
  const longs = items.map(li => li.querySelector('.card__plus')).filter(p => p && p.querySelector('p'));
  const measure = () => longs.forEach(p => {
    const t = p.querySelector('p');
    p.classList.add('is-long');
    const long = t.scrollHeight > t.clientHeight + 2;
    p.classList.toggle('is-long', long);
    p.querySelector('.card__suite').hidden = !long;
  });
  let win = null, from = null;
  const make = () => {
    win = d.createElement('dialog');
    win.className = 'fiche'; win.tabIndex = -1; win.setAttribute('aria-labelledby', 'h-fiche'); win.setAttribute('data-lenis-prevent', '');
    win.innerHTML = '<img class="fiche__ph" alt="" width="800" height="1200"><div class="fiche__txt"><h2 id="h-fiche"></h2><b></b><p></p></div><div class="fiche__bas"><button class="cta nappe" type="button"></button><button class="fiche__ferme" type="button">Fermer</button></div>';
    d.body.append(win);
    win.addEventListener('close', () => { if (C.lenis) C.lenis.start(); if (from) from.querySelector('.card__suite').focus({ preventScroll: true }); });
    win.addEventListener('click', e => {
      if (e.target === win || e.target.closest('.fiche__ferme')) win.close();
      else if (e.target.closest('.cta')) { const card = from.closest('li').querySelector('.card'); win.close(); card.click(); }
    });
  };
  if ('HTMLDialogElement' in window) longs.forEach(p => p.querySelector('.card__suite').addEventListener('click', () => {
    if (!win) make();
    from = p;
    const li = p.closest('li'), cart = d.getElementById('panier'), price = p.querySelector('b'), q = s => win.querySelector(s);
    q('img').src = li.querySelector('.card__ph img').getAttribute('src');
    q('h2').textContent = li.querySelector('.card__cap b').textContent;
    q('b').textContent = price ? price.textContent : ''; q('b').hidden = !price;
    q('p').replaceChildren(...[...p.querySelector('p').childNodes].map(n => n.cloneNode(true)));
    q('.cta').textContent = cart ? cart.dataset.ajouter : 'Commander';
    win.showModal(); win.focus({ preventScroll: true }); q('.fiche__txt').scrollTop = 0;
    if (C.lenis) C.lenis.stop();
  }));
  measure();
  addEventListener('resize', measure);
  if (d.fonts) d.fonts.ready.then(measure);

  let ticking = false;
  const tick = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; update(); }); } };
  row.addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', tick);
  items.forEach((li, k) => {
    li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !held) { over = k; tick(); } });
    li.addEventListener('focusin', () => { over = k; tick(); });
  });
  row.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { over = -1; tick(); } });
  row.addEventListener('focusout', e => { if (!row.contains(e.relatedTarget)) { over = -1; tick(); } });
  update();
  if (rolls && window.ScrollTrigger) {
    ScrollTrigger.create({ trigger: out, start: C.phone && C.phone() ? 'top 97%' : 'top 88%', once: true, onEnter: () => {
      seen = true;
      if (split) roll = G.to(split.chars, { yPercent: 0, duration: 0.9, ease: 'fondant', stagger: 0.035, delay: 0.15 });
    } });
  } else seen = true;

  /* a phone shows two at a time: each photo has its gold name under it, and the name rolls up the first time it is in view */
  if (rolls && C.phone && C.phone() && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, k) => {
      io.unobserve(e.target);
      const s = SplitText.create(e.target.firstElementChild, { type: 'chars', mask: 'chars' });
      if (C.room) C.room(s);
      e.target.style.visibility = 'visible';
      G.from(s.chars, { yPercent: 125, duration: 0.75, ease: 'fondant', stagger: 0.028, delay: k * 0.12, onComplete: () => s.revert() });
    }), { threshold: 0.5 });
    row.querySelectorAll('.card__name').forEach(el => { el.style.visibility = 'hidden'; io.observe(el); });
  }

  /* hover, on a computer: the photo leans in and drifts a little with the mouse, inside its frame (the gold name
     above rolls to the same chocolate at the same moment). Touch and reduced motion keep the photo still. */
  if (C.fine && G && !reduce) {
    items.forEach(li => {
      const ph = li.querySelector('.card__ph'), img = ph && ph.querySelector('img');
      if (!img) return;
      const tx = G.quickTo(img, 'x', { duration: 0.9, ease: 'power3' }), ty = G.quickTo(img, 'y', { duration: 0.9, ease: 'power3' });
      li.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'mouse' || held) return;
        G.to(img, { scale: 1.08, duration: 1.1, ease: 'fondant', overwrite: 'auto' });
      });
      li.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse' || held) return;
        const r = ph.getBoundingClientRect();
        tx(((e.clientX - r.left) / r.width - 0.5) * -16);
        ty(((e.clientY - r.top) / r.height - 0.5) * -16);
      });
      li.addEventListener('pointerleave', e => {
        if (e.pointerType !== 'mouse') return;
        G.to(img, { scale: 1, duration: 0.9, ease: 'fondant', overwrite: 'auto' });
        tx(0); ty(0);
      });
    });
  }

  // the arrows move the lead by one name: the row travels a ninth of its way, not a card's width
  const go = i => {
    const to = max() * Math.max(0, Math.min(n - 1, i)) / (n - 1);
    if (G) G.to(row, { scrollLeft: to, duration: reduce ? 0 : 0.9, ease: 'fondant', overwrite: true });
    else row.scrollLeft = to;
  };
  sec.querySelectorAll('.rbtn').forEach(b => b.addEventListener('click', () => { over = -1; go(lead() + +b.dataset.dir); }));

  /* mouse: grab and throw the row; a throw comes to rest on a lead, never more than two from where it was let go */
  if (C.fine && G && window.Draggable) {
    const proxy = d.createElement('div');
    row.classList.add('is-grab');
    let lastX = 0;
    Draggable.create(proxy, {
      type: 'x', trigger: row, dragClickables: true, minimumMovement: 6,
      inertia: !reduce && !!window.InertiaPlugin,
      snap: { x: v => {
        const s = max() / (n - 1) || 1;
        v = Math.max(lastX - 2 * s, Math.min(lastX + 2 * s, v));
        return Math.round(v / s) * s;
      } },
      onPress() {
        held = true; over = -1;
        G.killTweensOf(row);
        G.set(proxy, { x: -row.scrollLeft });
        this.update();
        this.applyBounds({ minX: -max(), maxX: 0 });
        lastX = this.x;
      },
      onRelease() { held = false; },
      onDrag() { row.scrollLeft = -this.x; lastX = this.x; },
      onThrowUpdate() { row.scrollLeft = -this.x; }
    });
    row.querySelectorAll('img').forEach(i => i.setAttribute('draggable', 'false'));
  }
})();
