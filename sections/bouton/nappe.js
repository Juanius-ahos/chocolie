/* The Commander button, style B "le nappage" (Ghady, 2026-12-14: "B, it pours"). Turns every <a class="cta nappe"> into gold
   with a chocolate glaze. The link is never held back: it opens WhatsApp at once, whatever the chocolate is doing. */
(() => {
  'use strict';
  const gsap = window.gsap;
  if (!gsap) return;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let serial = 0;

  /* The glaze is a wavy edge drawn through points, arch, drip, arch, drip. A button gets one drip about every 28 px, so a
     long one has more of them, not wider ones; on the 124 px button they fall where they were when he picked it. */
  const DRIPS = [12.5, 8, 9, 11, 7.6, 12, 8.4, 9.8, 7.8, 11.6, 8.6, 10.4], ARCH = [4.5, 4, 4, 4.2], NUDGE = [0, -.06, -.03, .05, -.07, .04];
  const wave = (W, H, white) => {
    const n = Math.max(1, Math.round((W - 41) / 27.7)), step = (W - 41) / n, k = white ? H / 41 : Math.max(1, H / 38);   // white on white letters: its drips stop short of the word
    const drips = Array.from({ length: n + 1 }, (_, i) => 15.5 + step * (i + (i < n ? NUDGE[i % 6] : 0)));
    const xs = [-7.4, 5.6], rest = [4 * k, 4.5 * k];
    drips.forEach((x, i) => { xs.push(x, i < n ? (x + drips[i + 1]) / 2 : W - 13.6); rest.push(DRIPS[i % 12] * k, (i < n ? ARCH[(i + 1) % 4] : 4.5) * k); });
    xs.push(W + 7.4); rest.push(4 * k);
    return { xs, rest, first: rest.map(d => Math.max(0, (d / k - 4.5) / 8)), a: drips[0] + 2.5, b: drips[n] };   // first: 1 = the longest drip, it runs first
  };

  const build = a => {
    const t = a.textContent.trim(), id = 'nap' + (++serial), white = a.classList.contains('nappe--blanc');   // white chocolate over milk, for the links that are not an order
    a.innerHTML = `<span class="nappe__t">${t}</span><svg class="nappe__v" aria-hidden="true" focusable="false"><defs><clipPath id="${id}c"><rect x="-.6" y="-.6"/></clipPath>
      <linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="38"><stop offset="0" stop-color="${white ? '#fffaf2' : '#94441b'}"/><stop offset="1" stop-color="${white ? '#f1e1cb' : '#742f10'}"/></linearGradient>
      <filter id="${id}f" x="-6%" y="-12%" width="112%" height="150%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="b"/>
      <feSpecularLighting in="b" surfaceScale="3.4" specularConstant="${white ? .35 : .8}" specularExponent="26" lighting-color="${white ? '#fff' : '#ffe6cc'}" result="s"><feDistantLight azimuth="242" elevation="46"/></feSpecularLighting>
      <feComposite in="s" in2="SourceAlpha" operator="in" result="s"/><feComposite in="SourceGraphic" in2="s" operator="arithmetic" k2="1" k3=".9"/></filter></defs>
      <g filter="url(#${id}f)" fill="url(#${id}g)"><g clip-path="url(#${id}c)"><path class="n1"/><path class="n2"/></g><path class="d1"/><path class="d2"/><path class="d3"/></g></svg><span class="nappe__t2" aria-hidden="true">${t}</span>`;
    const q = s => a.querySelector(s), [n1, n2, d1, d2, d3] = ['.n1', '.n2', '.d1', '.d2', '.d3'].map(q), t2 = q('.nappe__t2'), rect = q('rect'), grad = q('linearGradient');
    let W = 0, H = 0, w = null, poured = false, dirty = false;
    const cur = {}, offT = {}, offB = {}, hang = { a: 0, b: 0, fy: 0, fs: 0 };   // the glaze now; the pour that runs off (its top and bottom edge); the drops
    const all = [cur, offT, offB, hang], full = () => H + 10;

    const line = (ys, back) => {
      const ix = w.xs.map((_, i) => i); if (back) ix.reverse();
      return ix.slice(1).map((j, k) => { const i = ix[k], x0 = w.xs[i], x1 = w.xs[j], m = (x1 - x0) * .48; return `C${(x0 + m).toFixed(2)} ${ys[i].toFixed(2)} ${(x1 - m).toFixed(2)} ${ys[j].toFixed(2)} ${x1.toFixed(2)} ${ys[j].toFixed(2)}`; }).join('');
    };
    const band = (top, bot) => { const z = w.xs.length - 1; return `M${w.xs[0].toFixed(2)} ${top[0].toFixed(2)}${line(top)}L${w.xs[z].toFixed(2)} ${bot[z].toFixed(2)}${line(bot, true)}Z`; };
    const drop = (x, h) => h < .4 ? '' : `M${x - 8} ${H - 3}C${x - 4.6} ${H - .6} ${x - 3.1} ${H + h * .3} ${x - 3} ${H + h - 3}A3 3 0 0 0 ${x + 3} ${H + h - 3}C${x + 3.1} ${H + h * .3} ${x + 4.6} ${H - .6} ${x + 8} ${H - 3}Z`;
    const draw = () => {
      dirty = false;
      if (!w) return;
      const p = band(w.xs.map(() => -12), cur), r = band(offT, offB), x = w.b, y = H + hang.b + hang.fy, s = hang.fs;
      n1.setAttribute('d', p); n2.setAttribute('d', r); t2.style.clipPath = `path("${p}${r}")`;   // the cream word is cut by the same edge, so each letter turns as the chocolate reaches it
      d1.setAttribute('d', drop(w.a, hang.a)); d2.setAttribute('d', drop(x, hang.b));
      d3.setAttribute('d', s < .05 ? '' : `M${x} ${y - 6 * s}C${x + 3.6 * s} ${y - .5 * s} ${x + 3.4 * s} ${y + 3.6 * s} ${x} ${y + 3.6 * s}C${x - 3.4 * s} ${y + 3.6 * s} ${x - 3.6 * s} ${y - .5 * s} ${x} ${y - 6 * s}Z`);
    };
    const ask = () => { if (!dirty) { dirty = true; requestAnimationFrame(draw); } };
    /* measured, and again whenever it changes: the font arriving, another width, the phone menu opening (closed, it has no size) */
    const size = () => {
      const c = getComputedStyle(a), nw = parseFloat(c.width), nh = parseFloat(c.height);
      if (!(nw > 0 && nh > 0) || (nw === W && nh === H)) return;
      W = nw; H = nh; w = wave(W, H, white);
      gsap.killTweensOf(all);
      w.rest.forEach((r, i) => { cur[i] = poured ? full() : r; offT[i] = offB[i] = -12; });
      Object.assign(hang, { a: poured && !still ? 8 : 0, b: poured && !still ? 10.5 : 0, fy: 0, fs: 0 });
      rect.setAttribute('width', W + 1.2); rect.setAttribute('height', H + 1.2); rect.setAttribute('rx', parseFloat(c.borderTopLeftRadius) + .6); grad.setAttribute('y2', H);
      draw();
    };
    new ResizeObserver(size).observe(a); size();

    /* v: how fast. A finger has no hover and leaves for WhatsApp at once, so under a finger it pours quicker */
    const pour = (v = 1) => {
      poured = true;
      if (!w) return;
      if (still) { w.rest.forEach((_, i) => { cur[i] = full(); }); return draw(); }
      gsap.killTweensOf([cur, hang]);
      w.rest.forEach((_, i) => { const f = w.first[i]; gsap.to(cur, { [i]: full(), duration: (.62 - f * .16) / v, delay: (.1 - f * .1 + Math.random() * .03) / v, ease: 'sine.in', onUpdate: ask }); });
      gsap.to(hang, { a: 8, duration: .7, delay: .5 / v, ease: 'elastic.out(1,.6)', onUpdate: ask });
      gsap.to(hang, { b: 10.5, duration: .8, delay: .56 / v, ease: 'elastic.out(1,.55)', onUpdate: ask });
    };
    /* the pour runs off the bottom and a new glaze settles along the top */
    const clear = () => {
      poured = false;
      if (!w) return;
      if (still) { w.rest.forEach((r, i) => { cur[i] = r; }); return draw(); }
      gsap.killTweensOf(all);
      w.rest.forEach((r, i) => {
        const f = w.first[i];
        offB[i] = cur[i]; offT[i] = -12; cur[i] = -14;
        gsap.to(offB, { [i]: full(), duration: .3, ease: 'sine.in', onUpdate: ask });
        gsap.to(offT, { [i]: full(), duration: .6 - f * .14, delay: .05 + (1 - f) * .07, ease: 'power1.in', onUpdate: ask });
        gsap.to(cur, { [i]: r, duration: .7, delay: .42 + (1 - f) * .05, ease: 'back.out(1.6)', onUpdate: ask });
      });
      gsap.to(hang, { a: 0, b: 0, duration: .2, delay: .2, ease: 'power2.in', onUpdate: ask });
      gsap.to(hang, { fs: 0, duration: .14, onUpdate: ask });
    };
    const press = () => {
      if (still || !w) return;
      gsap.killTweensOf(hang, 'fy,fs');
      gsap.fromTo(hang, { fy: 0, fs: 1 }, { fy: 42, duration: .5, ease: 'power2.in', onUpdate: ask });
      gsap.to(hang, { fs: 0, duration: .14, delay: .4, onUpdate: ask });
      gsap.fromTo(hang, { b: 4 }, { b: 10.5, duration: .6, ease: 'elastic.out(1,.5)', onUpdate: ask });
    };

    let on = false, timer;
    const set = (v, speed) => { clearTimeout(timer); if (v === on) return; on = v; a.classList.toggle('is-on', v); v ? pour(speed) : clear(); };
    const later = ms => { clearTimeout(timer); timer = setTimeout(() => set(false), ms); };
    const mouse = e => e.pointerType === 'mouse', up = () => a.classList.remove('is-down');
    a.addEventListener('pointerenter', e => { if (mouse(e)) set(true); });
    a.addEventListener('pointerleave', e => { if (mouse(e)) { up(); set(false); } });
    a.addEventListener('pointerdown', e => { if (!mouse(e)) set(true, 1.8); else if (e.button === 0) { a.classList.add('is-down'); press(); } });
    a.addEventListener('pointerup', e => { up(); if (!mouse(e)) later(700); });
    a.addEventListener('pointercancel', () => { up(); later(250); });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) set(true); });
    a.addEventListener('blur', () => { if (!a.matches(':hover')) set(false); });
    addEventListener('pageshow', e => { if (e.persisted) { up(); set(false); } });   // back from WhatsApp: the page wakes as it was left
  };
  document.querySelectorAll('a.cta.nappe').forEach(build);
})();
