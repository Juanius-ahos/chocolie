/* Lab, the footer. Ghady, 2026-12-14: "the footer as well add interactions to the UI UX".
   Its line is a thread of chocolate, piped from left to right as the footer arrives. It sags under the mouse; over a link a
   drop falls from it and spreads under the word. The name melts under the cursor and goes back to the top of the page.
   Under a finger the drop falls on the touch. Reduced motion, or no script: a plain line and plain underlines (fin.css). */
(() => {
  'use strict';
  const C = window.CHOC || {}, gsap = window.gsap, d = document;
  const foot = d.querySelector('.pied');
  if (!foot) return;
  const mark = foot.querySelector('.mark'), mail = foot.querySelector('a[href^="mailto:"]');
  const links = [...foot.querySelectorAll('.pied__nav a, .pied__liens a')];

  /* on the home page the name goes back up instead of loading the page again */
  if (d.querySelector('.hero2')) mark.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    C.lenis ? C.lenis.scrollTo(0, { duration: 1.7 }) : scrollTo({ top: 0, behavior: C.reduce ? 'auto' : 'smooth' });
  });

  /* the address: with a mouse, a click copies it (most computers have no mail app set up); the keyboard and phones still open it */
  let told;
  if (mail && C.fine && navigator.clipboard) {
    const say = d.createElement('span'); say.className = 'pied__dit'; say.setAttribute('role', 'status'); foot.append(say);
    const ok = d.createElement('span'); ok.className = 'pied__ok'; ok.textContent = 'Adresse copiée'; ok.setAttribute('aria-hidden', 'true'); mail.append(ok);
    mail.title = 'Copier l’adresse';
    mail.addEventListener('click', async e => {
      if (e.detail === 0 || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      try { await navigator.clipboard.writeText(mail.getAttribute('href').slice(7)); } catch { location.href = mail.href; return; }
      mail.classList.add('is-copied'); say.textContent = 'Adresse copiée';
      clearTimeout(told); told = setTimeout(() => { mail.classList.remove('is-copied'); say.textContent = ''; }, 1700);
    });
  }

  if (!gsap || C.reduce) return;
  foot.classList.add('pied--vif');

  /* ---------- the chocolate ---------- */
  const svg = d.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'pied__choc'); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<path class="c"/><path class="d"/><path class="p"/><path class="l"/>';
  foot.prepend(svg);
  const [choc, sagging, pools, light] = svg.children;
  const T = 3;                                             // the thread's thickness
  const S = { x: 0, h: 0, line: 0, dx: 0, dy: 0, ds: 0 };  // where it sags and how far, how much is piped, the falling drop
  const pool = new Map(links.map(a => [a, { p: 0, x: 0, w: 0, y: 0 }]));
  const n = v => v.toFixed(2);
  let W = 0, dirty = false;

  const drip = (x, h) => {
    if (h < .3) return '';
    const r = Math.min(3.4, h * .4), b = 17 + h * .5, y = T + h;
    return `M${n(x - b)} 0V${T}C${n(x - b * .4)} ${T} ${n(x - r * 1.5)} ${n(T + h * .16)} ${n(x - r)} ${n(y - r)}A${n(r)} ${n(r)} 0 0 0 ${n(x + r)} ${n(y - r)}C${n(x + r * 1.5)} ${n(T + h * .16)} ${n(x + b * .4)} ${T} ${n(x + b)} ${T}V0Z`;
  };
  const drop = (x, y, s) => s < .05 ? '' : `M${n(x)} ${n(y - 7.4 * s)}C${n(x + 1.2 * s)} ${n(y - 4 * s)} ${n(x + 3.6 * s)} ${n(y - 2.2 * s)} ${n(x + 3.6 * s)} ${n(y + .6 * s)}A${n(3.6 * s)} ${n(3.6 * s)} 0 0 1 ${n(x - 3.6 * s)} ${n(y + .6 * s)}C${n(x - 3.6 * s)} ${n(y - 2.2 * s)} ${n(x - 1.2 * s)} ${n(y - 4 * s)} ${n(x)} ${n(y - 7.4 * s)}Z`;
  const draw = () => {
    dirty = false;
    const e = W * S.line, piping = S.line > .002 && S.line < .998;
    choc.setAttribute('d', (e < 1 ? '' : `M0 0H${n(e)}V${T}H0Z`) + (piping ? `M${n(e)} 0a3.6 3.6 0 0 1 0 7.2a3.6 3.6 0 0 1 0 -7.2Z` : '') + drop(S.dx, S.dy, S.ds));
    sagging.setAttribute('d', drip(S.x, S.h));
    let o = '';
    for (const q of pool.values()) if (q.p > .01) {
      const w = q.w / 2 * q.p, t = 1.7 + Math.max(0, q.p - 1) * 8;
      o += `M${n(q.x - w)} ${n(q.y)}C${n(q.x - w * .5)} ${n(q.y - t * .55)} ${n(q.x + w * .5)} ${n(q.y - t * .55)} ${n(q.x + w)} ${n(q.y)}C${n(q.x + w * .55)} ${n(q.y + t * 1.5)} ${n(q.x - w * .55)} ${n(q.y + t * 1.5)} ${n(q.x - w)} ${n(q.y)}Z`;
    }
    pools.setAttribute('d', o);
    light.setAttribute('d', S.h > 9 ? `M${n(S.x - 1.5)} ${n(T + S.h * .42)}V${n(T + S.h - 4)}` : '');
  };
  const ask = () => { if (!dirty) { dirty = true; requestAnimationFrame(draw); } };
  const size = () => { W = foot.clientWidth; ask(); };
  new ResizeObserver(size).observe(foot); size();

  const follow = gsap.quickTo(S, 'x', { duration: .5, ease: 'power3', onUpdate: ask });
  const sag = (h, ease = 'power3.out', t = .4) => gsap.to(S, { h, duration: t, ease, overwrite: 'auto', onUpdate: ask });
  let over = null, tl;

  const on = a => {
    if (over === a) return;
    if (over) off(over);
    over = a;
    const f = foot.getBoundingClientRect(), g = d.createRange(); g.selectNodeContents([...a.children].find(c => c.offsetWidth && !c.matches('.pied__ok,.pied__i')) || a);
    const r = g.getBoundingClientRect(), q = pool.get(a);
    q.x = r.left - f.left + r.width / 2; q.w = r.width + 6; q.y = r.bottom - f.top + 1.5;
    const above = r.top - f.top, near = above < 64, from = near ? T + Math.min(22, above - 4) : above - 12;
    tl && tl.kill(); gsap.killTweensOf(q); gsap.killTweensOf(S, 'dx,dy,ds,h');
    S.dx = q.x; S.ds = 0;
    tl = gsap.timeline({ onUpdate: ask });
    if (near) { if (S.h < 1) { S.x = q.x; follow(q.x, q.x); } else { follow(q.x); follow.tween.timeScale(3); } tl.to(S, { h: from - T, duration: .2, ease: 'power2.out' }, 0); }
    tl.set(S, { dy: from, ds: near ? .6 : .3 }, near ? .17 : .02)
      .to(S, { ds: 1, duration: .1 }, '<')
      .to(S, { dy: q.y, duration: .17, ease: 'power2.in' }, '<.03')
      .set(S, { ds: 0 })
      .to(q, { p: 1, duration: .5, ease: 'back.out(2.2)' }, '<-.02');
    if (near) tl.to(S, { h: 9, duration: .7, ease: 'elastic.out(1,.45)' }, '<-.08');
    a.classList.add('is-on');
  };
  const off = a => {
    a.classList.remove('is-on');
    if (over === a) { over = null; tl && tl.kill(); gsap.to(S, { ds: 0, duration: .08, onUpdate: ask }); if (S.h > 9) sag(8); }
    gsap.to(pool.get(a), { p: 0, duration: .32, ease: 'power2.inOut', overwrite: true, onUpdate: ask });
  };

  links.forEach(a => {
    a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(a); });
    a.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') off(a); });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) on(a); });
    a.addEventListener('blur', () => { off(a); if (!foot.matches(':hover')) sag(0); });
    a.addEventListener('pointerdown', e => {
      gsap.to(a, { scale: .94, duration: .09, ease: 'power2.out' });
      if (e.pointerType === 'mouse') gsap.fromTo(pool.get(a), { p: 1 }, { p: 1.14, duration: .12, onUpdate: ask });
      else { on(a); tl.timeScale(1.6); }
    });
    const up = mouse => { gsap.to(a, { scale: 1, duration: .45, ease: 'back.out(3)', clearProps: 'transform' }); if (mouse && over === a) gsap.to(pool.get(a), { p: 1, duration: .4, ease: 'power2.out', onUpdate: ask }); };
    a.addEventListener('pointerup', e => { const mouse = e.pointerType === 'mouse'; up(mouse); if (!mouse) gsap.delayedCall(.9, () => { off(a); sag(0); }); });
    a.addEventListener('pointercancel', () => { up(); off(a); sag(0); });
    a.addEventListener('dragstart', () => up(true));
  });
  foot.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || over) return;
    const x = e.clientX - foot.getBoundingClientRect().left; follow.tween.timeScale(1);
    if (S.h < .5 && !gsap.isTweening(S)) { S.x = x; follow(x, x); } else follow(x);
    if (S.h < 7.5 || S.h > 10) sag(8);
  });
  foot.addEventListener('pointerleave', () => { if (!over || !over.matches(':focus-visible')) sag(0, 'elastic.out(1,.4)', .9); });

  /* ---------- the name melts: each letter runs down the closer the cursor is, and pushes the small line under it ---------- */
  const big = mark.querySelector('.mark__w'), small = mark.querySelector('.mark__s');
  big.innerHTML = [...big.textContent].map(l => `<i>${l}</i>`).join('');
  const letters = [...big.children].map(el => ({ el, y: gsap.quickTo(el, 'scaleY', { duration: .45, ease: 'power3' }), k: gsap.quickTo(el, '--k', { duration: .45, ease: 'power3' }) }));
  const push = gsap.quickTo(small, 'y', { duration: .45, ease: 'power3' });
  gsap.set(letters.map(l => l.el), { scaleY: 1, '--k': 0 });
  const melt = x => {
    let top = 0;
    letters.forEach(l => { const r = l.el.getBoundingClientRect(), m = x === null ? 0 : Math.exp(-(((x - r.left - r.width / 2) / 17) ** 2)); top = Math.max(top, m); l.y(1 + m * .62); l.k(m); });
    push(top * 6.5);
  };
  mark.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') melt(e.clientX); });
  mark.addEventListener('pointerleave', () => melt(null));
  mark.addEventListener('focus', () => { if (mark.matches(':focus-visible')) { const r = big.getBoundingClientRect(); melt(r.left + r.width / 2); } });
  mark.addEventListener('blur', () => melt(null));

  /* ---------- the footer arrives: the thread is piped across and each word rises as it passes over it ---------- */
  const parts = [mark, ...links, foot.querySelector('.pied__c')].filter(el => el && el.offsetWidth);
  const rise = (el, v) => { el.style.transform = v ? `translateY(${n(v * 34)}px)` : ''; el.style.clipPath = v ? `inset(-6px -40px ${n(v * 34)}px -40px)` : ''; };
  parts.forEach(el => rise(el, 1));
  ScrollTrigger.create({
    trigger: foot, start: 'top bottom-=10', once: true, onEnter() {
      const t = 1.15;
      gsap.to(S, { line: 1, duration: t, ease: 'power2.inOut', onUpdate: ask });
      parts.forEach(el => {
        const r = el.getBoundingClientRect(), at = gsap.utils.clamp(0, 1, (r.left + r.width / 2) / innerWidth);
        const o = { v: 1 };
        gsap.to(o, { v: 0, duration: .7, ease: 'back.out(1.5)', delay: .12 + at * t * .72, onUpdate: () => rise(el, o.v), onComplete: () => rise(el, 0) });
      });
    }
  });
})();
