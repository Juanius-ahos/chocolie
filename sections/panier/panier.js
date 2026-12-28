/* The order list. Every order button on the page (it carries data-panier) puts its chocolate in a list instead of opening
   WhatsApp for that one alone; the panel then sends the whole order in a single WhatsApp message. The list stays on this
   device. Without this file, or with the list switched off in Pages CMS, the buttons are the plain WhatsApp links. */
(() => {
  'use strict';
  const d = document, box = d.getElementById('panier');
  if (!box || !box.showModal) return;
  const $ = s => box.querySelector(s), C = window.CHOC || {}, KEY = 'chocolie-panier', MAX = 99;
  const pill = d.querySelector('.panier-btn'), badge = pill.querySelector('b'), live = d.querySelector('.panier-dit');
  const list = $('.panier__liste'), note = $('textarea'), send = $('.panier__envoi'), sum = $('.panier__total'), mot = box.dataset;
  const buttons = [...d.querySelectorAll('[data-panier]')];

  /* "8000 FCFA" and "8 000 F" can be added up; "Sur devis" or "À partir de 8000" cannot */
  const value = p => { const m = /^(\d[\d\s\u00a0\u202f.]*?)\s*(?:F\s?CFA|CFA|XAF|F)?\.?$/i.exec((p || '').trim()); return m ? +m[1].replace(/\D/g, '') : 0; };
  const money = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + '\u00a0FCFA';
  const read = b => ({ nom: b.dataset.panier, prix: b.dataset.prix || '', photo: b.dataset.photo || '', devis: b.hasAttribute('data-devis') });
  const id = i => (i.devis ? 'devis:' : '') + i.nom;

  let items = [];
  try {
    const old = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (Date.now() - old.le < 14 * 864e5) {
      items = (old.items || []).filter(i => i && typeof i.nom === 'string' && i.n > 0).map(i => ({ nom: i.nom, prix: String(i.prix || ''), photo: /^\/img\/[\w./-]+$/.test(i.photo) ? i.photo : '', devis: !!i.devis, n: Math.min(MAX, i.n | 0) }));
      note.value = String(old.note || '').slice(0, note.maxLength);
    }
  } catch { /* private window: the list lasts as long as the page */ }
  // a price or a photo changed since: the page is right
  const here = new Map(buttons.map(b => { const i = read(b); return [id(i), i]; }));
  items.forEach(i => { const now = here.get(id(i)); if (now) Object.assign(i, now); });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ le: Date.now(), items, note: note.value })); } catch { /* same */ } };

  const el = (tag, cls, text) => { const e = d.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const total = () => items.reduce((t, i) => t + value(i.prix) * i.n, 0), open_ = () => items.some(i => !value(i.prix));
  const message = () => [mot.message, '', ...items.map(i => `• ${i.n} x ${i.nom}${i.devis ? ' (cadeau d\'entreprise, avec notre logo)' : ''}${value(i.prix) ? ` : ${money(value(i.prix) * i.n)}` : i.prix ? ` : ${i.prix}` : ''}`),
    ...(total() ? ['', `Total : ${money(total())}${open_() ? ' + articles à confirmer' : ''}`] : []), ...(note.value.trim() ? ['', note.value.trim()] : [])].join('\n').replace(/[\u00a0\u202f]/g, ' ');
  const link = () => { send.href = `https://wa.me/${mot.tel}?text=${encodeURIComponent(message())}`; };

  const count = () => items.reduce((t, i) => t + i.n, 0);
  const refresh = () => {
    const n = count();
    pill.hidden = !n; badge.textContent = n;
    d.documentElement.classList.toggle('a-panier', !!n);
    pill.setAttribute('aria-label', `${mot.titre} : ${n} article${n > 1 ? 's' : ''}`);
    box.classList.toggle('is-vide', !n);
    sum.replaceChildren();
    if (total()) sum.append(el('span', '', 'Total'), el('b', '', money(total())));
    if (n && open_()) sum.append(el('small', '', total() ? 'Le prix des autres articles est confirmé sur WhatsApp.' : 'Le prix est confirmé sur WhatsApp.'));
    link(); save();
  };
  const step = (i, by) => {
    i.n = Math.min(MAX, i.n + by);
    if (i.n > 0) { refresh(); return; }
    items = items.filter(x => x !== i); draw(); refresh(); $('.panier__ferme').focus();
  };
  const draw = () => list.replaceChildren(...items.map(i => {
    const li = el('li'), img = el('img'), txt = el('div', 'panier__txt'), qte = el('div', 'panier__qte'), n = el('span', '', i.n);
    if (i.photo) { img.src = i.photo; img.alt = ''; img.width = 64; img.height = 80; li.append(img); }
    txt.append(el('b', '', i.nom), el('span', '', [i.devis && 'Cadeau d\'entreprise', i.prix].filter(Boolean).join(' · ')));
    const b = (sign, by, label) => { const e = el('button', '', sign); e.type = 'button'; e.setAttribute('aria-label', `${label} : ${i.nom}`); e.addEventListener('click', () => { step(i, by); n.textContent = i.n; }); return e; };
    n.setAttribute('aria-live', 'polite');
    qte.append(b('−', -1, 'Retirer un'), n, b('+', 1, 'Ajouter un'));
    li.append(txt, qte);
    return li;
  }));

  const add = b => {
    const i = read(b), had = items.find(x => id(x) === id(i));
    if (had) had.n = Math.min(MAX, had.n + 1); else items.push({ ...i, n: 1 });
    refresh();
    live.textContent = `${i.nom} : ajouté`;
    b.classList.add('is-mis'); clearTimeout(b.mis);
    const t = b.querySelector('[data-mot]') || (b.dataset.mot != null ? b : null);
    if (t) t.textContent = 'Ajouté';
    b.mis = setTimeout(() => { b.classList.remove('is-mis'); if (t) t.textContent = mot.ajouter; }, 1500);
    pill.classList.remove('is-plus'); void pill.offsetWidth; pill.classList.add('is-plus');
  };
  buttons.forEach(b => {
    if (b.dataset.mot != null) b.textContent = mot.ajouter;
    b.classList.add('is-panier');
    b.setAttribute('role', 'button');
    b.setAttribute('aria-label', `${mot.ajouter} ${b.dataset.panier}`);
    b.addEventListener('click', e => { if (e.defaultPrevented) return; e.preventDefault(); add(b); });
    b.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); add(b); } });
  });

  const hold = still => { if (C.lenis) still ? C.lenis.stop() : C.lenis.start(); d.documentElement.classList.toggle('panier-ouvert', still); };
  const show = () => { draw(); refresh(); box.showModal(); hold(true); };
  pill.addEventListener('click', show);
  // the bar's own order button opens the list once there is something in it
  const top = d.querySelector('.bar__cta');
  if (top) top.addEventListener('click', e => { if (items.length) { e.preventDefault(); show(); } });
  box.addEventListener('close', () => { hold(false); if (!pill.hidden) pill.focus({ preventScroll: true }); });
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('.panier__ferme')) box.close(); });
  $('.panier__vider').addEventListener('click', () => { items = []; note.value = ''; draw(); refresh(); $('.panier__ferme').focus(); });
  note.addEventListener('input', () => { link(); save(); });
  // another tab changed the list
  addEventListener('storage', e => { if (e.key === KEY && !box.open) try { items = JSON.parse(e.newValue || '{}').items || []; const n = count(); pill.hidden = !n; badge.textContent = n; } catch { /* nothing */ } });
  refresh();
})();
