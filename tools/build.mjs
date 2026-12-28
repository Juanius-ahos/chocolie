/* Builds the site into dist/.
   index.html stays a complete page. Each <!--e:key-->...<!--/e--> in it is filled from content/ (what Elie edits in
   Pages CMS, form in .pages.yml), articles in content/articles become /journal/, files in content/pages become pages of
   their own, made of blocks. A bad item (no name, unreadable photo)
   is left out with a warning; broken files or missing markers stop the build, and the site online stays as it was. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Marked } from 'marked';
import { load } from 'js-yaml';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);
const OUT = 'dist', SITE = 'https://maisonchocolie.com';
const STATIC = ['css', 'js', 'img', 'video', 'vendor', 'sections', '404.html', 'README.txt', 'apple-touch-icon.png', 'favicon.svg', 'robots.txt', 'CNAME', '.nojekyll'];
const warn = m => console.log(`${process.env.GITHUB_ACTIONS ? '::warning::' : 'WARNING '}${m}`);
const json = f => JSON.parse(fs.readFileSync(`content/${f}.json`, 'utf8').replace(/^\uFEFF/, ''));
const str = v => (v == null ? '' : String(v)).trim();
const esc = v => str(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* a description keeps its lines, twelve at most; what follows runs on in the last one, and very long texts are cut at a word */
const lignes = v => { let t = str(v); if (t.length > 620) t = t.slice(0, 620).replace(/\s+\S*$/, '') + '…'; const l = t.split(/\s*\n\s*/); return [...l.slice(0, 11), l.slice(11).join(' ')].filter(Boolean).map(x => esc(x)).join('<br>'); };
const line = v => esc(v).replace(/\s*\r?\n\s*/g, ' ');
const rich = (v, open, close) => esc(v).replace(/\*([^*\n]+)\*/g, `${open}$1${close}`).replace(/\r?\n/g, '<br>');
const or = (v, d) => str(v) || d;
const hl = v => rich(v, '<span class="hl">', '</span>');
const hash = b => createHash('sha1').update(b).digest('hex').slice(0, 8);
const slugify = s => str(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const f of STATIC) fs.cpSync(f, path.join(OUT, f), { recursive: true });

/* ---------- photos ---------- */
const readPhoto = p => {
  const name = decodeURIComponent(str(p)).replace(/^\/?photos\//, '');
  const file = path.resolve('photos', name);
  if (!name || !file.startsWith(path.resolve('photos') + path.sep) || !fs.existsSync(file)) throw new Error(`photo introuvable : ${p || '(vide)'}`);
  return { buf: fs.readFileSync(file), stem: slugify(path.parse(name).name) || 'photo' };
};
const done = new Map();
const once = (k, f) => { if (!done.has(k)) done.set(k, f()); return done.get(k); };
const write = (rel, data) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };

/* a product photo: 2:3, three sizes. The nine original photos keep the files prepared with the design. */
const product = p => once('p' + p, async () => {
  const { buf, stem } = readPhoto(p), ready = `img/c/${stem}-1200.webp`;
  if (fs.existsSync(ready) && fs.readFileSync(ready).equals(buf)) return `/img/c/${stem}`;
  const base = `/img/c/${stem}-${hash(buf)}`;
  for (const w of [400, 800, 1200]) write(`${base}-${w}.webp`, await sharp(buf).rotate().resize(w, w * 1.5, { fit: 'cover', position: 'attention' }).webp({ quality: 80 }).toBuffer());
  return base;
});
const srcset = b => [400, 800, 1200].map(w => `${b}-${w}.webp ${w}w`).join(', ');
const img = (b, sizes, alt) => `<img src="${b}-800.webp" srcset="${srcset(b)}" sizes="${sizes}" width="800" height="1200" alt="${line(alt)}" loading="lazy" decoding="async">`;

/* an article photo: its own shape, two sizes */
const picture = p => once('a' + p, async () => {
  const { buf, stem } = readPhoto(p), base = `/img/journal/${stem}-${hash(buf)}`;
  let big;
  for (const w of [700, 1400]) {
    const r = await sharp(buf).rotate().resize({ width: w, height: w * 1.5, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
    write(`${base}-${w}.webp`, r.data); big = { ...r.info, small: big ? big.w : r.info.width, w: r.info.width };
  }
  return { base, w: big.width, h: big.height, small: big.small };
});
const pic = (p, alt, sizes, lazy = true) => {
  const set = p.small < p.w ? ` srcset="${p.base}-700.webp ${p.small}w, ${p.base}-1400.webp ${p.w}w" sizes="${sizes}"` : '';
  return `<img src="${p.base}-1400.webp"${set} width="${p.w}" height="${p.h}" alt="${line(alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
};

/* keeps the items that can be shown */
const usable = async (list, where) => {
  const ok = [];
  for (const it of list || []) {
    if (!it || it.visible === false) continue;
    try { if (!str(it.nom)) throw new Error('nom manquant'); ok.push({ ...it, base: await product(it.photo) }); }
    catch (e) { warn(`${where} : « ${str(it.nom) || '?'} » n'est pas affiché (${e.message})`); }
  }
  return ok;
};

/* ---------- content ---------- */
const atelier = json('atelier'), menu = json('menu'), messages = json('messages'), google = json('google'), carnet = json('journal'), introuvable = json('introuvable'), panier = json('panier');
const accueil = json('accueil'), saison = json('saison'), cadeaux = json('cadeaux'), histoire = json('histoire'), contact = json('contact');
const collection = json('creations'), creations = await usable(collection.liste, 'Créations');
const cartes = await usable(saison.cartes, 'Saison'), coffrets = await usable(cadeaux.coffrets, 'Cadeaux');
if (creations.length < 3) throw new Error('Il faut au moins 3 créations visibles.');
/* the most each section can hold and still look right (same numbers in .pages.yml). More are left out; none hides the section */
const limite = (list, max, part, nom) => {
  if (list.length > max) { warn(`${nom} : ${max} au maximum, les suivants ne sont pas affichés.`); list.length = max; }
  if (!list.length && part.visible !== false) { warn(`${nom} : rien à montrer, la partie est cachée.`); part.visible = false; }
};
limite(coffrets, 8, cadeaux, 'Cadeaux');
limite(cartes, 6, saison, 'Saison');
const court = p => str(p.nom_court) || str(p.nom);
const wa = t => `https://wa.me/242055398169?text=${encodeURIComponent(t)}`;
const CATALOGUE = 'https://wa.me/c/242055398169';
const named = (t, d, n) => { const m = or(t, d); return m.includes('{nom}') ? m.replaceAll('{nom}', str(n)) : `${m} ${str(n)}`; };
const commander = n => wa(named(messages.commande, 'Bonjour Chocolie, je souhaite commander : {nom}.', n));
const cmd = or(menu.commander, 'Commander'), cmdLong = or(menu.commander_long, 'Commander sur WhatsApp');
/* what the order list needs to know about a chocolate (sections/panier). A price typed in the small line counts too */
const auPanier = (p, texte = true, devis = false) => panier.actif === false ? '' : ` data-panier="${line(p.nom)}" data-prix="${line(p.prix) || (/^\d[\d\s.]*\s*(F\s?CFA|CFA|XAF|F)$/i.test(str(p.categorie)) ? line(p.categorie) : devis ? 'Sur devis' : '')}" data-photo="${p.base}-400.webp"${texte ? ' data-mot' : ''}${devis ? ' data-devis' : ''}`;
/* where a button leads: a full address, a page of the site ("mariages" or "/mariages/"), or nothing for the default */
const lien = (v, d) => {
  const l = str(v);
  if (!l) return d;
  if (/^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(l)) return esc(l.replace(/^https?:\/\/(www\.)?maisonchocolie\.com/i, '') || '/');
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l)) return 'mailto:' + esc(l);
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(l)) return 'https://' + esc(l);
  if (/^[\w\s'À-ÿ-]+$/.test(l)) return `/${slugify(l)}/`;
  warn(`Lien non reconnu : ${l}`); return d;
};

/* ---------- articles ---------- */
const md = new Marked({
  walkTokens: async t => {
    if (t.type === 'heading') t.depth = Math.min(4, Math.max(2, t.depth));
    if (t.type === 'image') {
      try { t.pic = await picture(t.href); } catch (e) { warn(`Article : ${e.message}`); }
    }
  }, async: true,
  renderer: {
    html: ({ text }) => /^<br\s*\/?>$/i.test(text.trim()) ? '<br>' : esc(text.replace(/<!--[\s\S]*?-->/g, '')),
    image: t => t.pic ? pic(t.pic, t.text, '(max-width: 760px) 92vw, 680px') : '',
    link({ href, tokens }) {
      const text = this.parser.parseInline(tokens);
      return /^(https?:|mailto:|tel:|\/|#)/i.test(href) ? `<a href="${esc(href)}">${text}</a>` : text;
    }
  }
});
const jour = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const articles = [], slugs = new Set();
for (const f of fs.readdirSync('content/articles').filter(f => f.endsWith('.md')).sort()) {
  try {
    const m = fs.readFileSync(`content/articles/${f}`, 'utf8').replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (!m) throw new Error('fichier illisible');
    const a = load(m[1]) || {};
    if (a.en_ligne !== true) continue;
    if (!str(a.titre)) throw new Error('titre manquant');
    const date = new Date(a.date);
    if (isNaN(date)) throw new Error('date manquante');
    const slug = slugify(path.parse(f).name.replace(/^\d{4}-\d{2}-\d{2}-/, '')) || 'article';
    if (slugs.has(slug)) throw new Error(`adresse déjà prise : ${slug}`);
    let photo = null;
    if (str(a.photo)) { try { photo = await picture(a.photo); } catch (e) { warn(`Article « ${a.titre} » : ${e.message}`); } }
    slugs.add(slug);
    articles.push({ ...a, iso: date.toISOString().slice(0, 10), quand: jour.format(date), slug, url: `/journal/${slug}/`, image: photo, html: await md.parse(m[2]) });
  } catch (e) { warn(`L'article ${f} n'est pas affiché (${e.message})`); }
}
articles.sort((a, b) => b.iso.localeCompare(a.iso) || a.slug.localeCompare(b.slug));

/* ---------- pages made of blocks ---------- */
const go = (b, kind = '') => {
  const texte = str(b.bouton) || (kind ? cmdLong : '');
  if (!texte) return '';
  const vers = lien(b.lien, '');   // gold means order: any other link is brown
  return `<p class="bl__go"><a class="cta nappe${vers ? ' nappe--blanc cta--s' : ''}" href="${vers || wa(or(b.message, 'Bonjour Chocolie, je souhaite passer une commande.'))}">${line(texte)}</a></p>`;
};
const head = b => str(b.titre) ? `<h2>${hl(b.titre)}</h2>` : '';
const youtube = u => (str(u).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/) || [])[1];
const BLOCS = {
  texte: async b => `${head(b)}<div class="art__body">${await md.parse(str(b.texte))}</div>${go(b)}`,
  photo_texte: async b => `<figure class="bl__ph">${pic(await picture(b.photo), b.description_photo || b.titre, '(max-width: 760px) 92vw, 46vw')}</figure><div class="bl__txt">${head(b)}<div class="art__body">${await md.parse(str(b.texte))}</div>${go(b)}</div>`,
  photo: async b => `<figure class="bl__ph">${pic(await picture(b.photo), b.description_photo || b.legende, '92vw')}${str(b.legende) ? `<figcaption>${line(b.legende)}</figcaption>` : ''}</figure>`,
  galerie: async b => {
    const li = [];
    for (const p of b.photos || []) try { li.push(`<li><figure>${pic(await picture(p.photo), p.legende, '(max-width: 760px) 46vw, 30vw')}${str(p.legende) ? `<figcaption>${line(p.legende)}</figcaption>` : ''}</figure></li>`); } catch (e) { warn(`Galerie : ${e.message}`); }
    if (!li.length) throw new Error('aucune photo');
    return `${head(b)}<ul class="bl__gal">${li.join('')}</ul>`;
  },
  produits: async b => {
    const li = await usable(b.produits, 'Produits');
    if (!li.length) throw new Error('aucun produit complet');
    return `${head(b)}<ul class="bl__prod">${li.map(p => `<li>${img(p.base, '(max-width: 760px) 46vw, 23vw', p.description_photo || p.nom)}<h3>${line(p.nom)}</h3>${str(p.texte) ? `<p>${line(p.texte)}</p>` : ''}${str(p.prix) ? `<p class="bl__prix">${line(p.prix)}</p>` : ''}<a class="cta cta--s nappe" href="${commander(p.nom)}"${auPanier(p)} aria-label="${line(cmd)} ${line(p.nom)} sur WhatsApp">${line(cmd)}</a></li>`).join('')}</ul>`;
  },
  questions: async b => {
    const q = [];
    for (const x of b.questions || []) if (str(x.question) && str(x.reponse)) q.push(`<details><summary>${line(x.question)}</summary><div class="art__body">${await md.parse(str(x.reponse))}</div></details>`);
    if (!q.length) throw new Error('aucune question complète');
    return `${head(b)}<div class="bl__faq">${q.join('')}</div>`;
  },
  citation: async b => { if (!str(b.texte)) throw new Error('texte manquant'); return `<figure class="bl__cit"><blockquote>${line(b.texte)}</blockquote>${str(b.auteur) ? `<figcaption>${line(b.auteur)}</figcaption>` : ''}</figure>`; },
  video: async b => {
    const id = youtube(b.lien);
    if (!id) throw new Error('lien YouTube non reconnu');
    return `${head(b)}<div class="bl__vid"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${line(b.titre) || 'Vidéo'}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
  },
  bouton: async b => `${head(b)}${go(b, 'bouton')}`
};
const blocs = async (list, where) => {
  let out = '';
  for (const b of list || []) {
    if (!b || b.visible === false) continue;
    const kind = str(b._block);
    try {
      if (!Object.hasOwn(BLOCS, kind)) throw new Error('type inconnu');
      out += `\n    <section class="bl bl--${kind}${b.photo_a_droite === true ? ' bl--droite' : ''}">${await BLOCS[kind](b)}</section>`;
    } catch (e) { warn(`${where} : un bloc « ${kind || '?'} » n'est pas affiché (${e.message})`); }
  }
  return out;
};
const pages = [];
for (const f of fs.existsSync('content/pages') ? fs.readdirSync('content/pages').filter(f => f.endsWith('.md')).sort() : []) {
  try {
    const m = fs.readFileSync(`content/pages/${f}`, 'utf8').replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/);
    if (!m) throw new Error('fichier illisible');
    const p = load(m[1]) || {}, slug = slugify(path.parse(f).name);
    if (p.en_ligne !== true) continue;
    if (!str(p.titre)) throw new Error('titre manquant');
    if (!slug || ['journal', 'content', 'photos', 'index', 'dist'].includes(slug) || fs.existsSync(path.join(OUT, slug))) throw new Error(`adresse déjà prise : ${slug}`);
    let photo = null;
    if (str(p.photo)) { try { photo = await picture(p.photo); } catch (e) { warn(`Page « ${p.titre} » : ${e.message}`); } }
    pages.push({ ...p, slug, url: `/${slug}/`, image: photo, nom: or(p.nom_menu, str(p.titre).replace(/\*/g, '')), corps: await blocs(p.blocs, `Page « ${p.titre} »`) });
  } catch (e) { warn(`La page ${f} n'est pas affichée (${e.message})`); }
}
pages.sort((a, b) => (Number(a.ordre) || 99) - (Number(b.ordre) || 99) || a.nom.localeCompare(b.nom, 'fr'));
/* the bar holds two more names at most; the others still go in the footer */
const enHaut = pages.filter(p => p.menu === 'menu').slice(0, 2), enBas = pages.filter(p => p.menu !== 'non');
if (pages.filter(p => p.menu === 'menu').length > 2) warn('Le menu du haut montre 2 pages au maximum. Les autres sont en bas du site.');
const accueilBlocs = await blocs(accueil.blocs, 'Accueil');
const cssLink = f => `<link rel="stylesheet" href="/${f}?v=${hash(fs.readFileSync(f))}">\n`;
const plus = pages.length > 0 || accueilBlocs || ['facebook', 'tiktok', 'adresse', 'horaires'].some(k => str(contact[k]));

/* ---------- the page ---------- */
const sizesTile = [['', '(max-width: 760px) 92vw, (max-width: 1100px) 54vw, 37vw'], ['', '(max-width: 760px) 82vw, (max-width: 1100px) 39vw, 24vw'],
  ['(max-width: 760px)', '(max-width: 1100px) 30vw, 21vw'], ['(max-width: 760px) and (orientation: portrait)', '(max-width: 760px) 92vw, (max-width: 1100px) 30vw, 21vw']];
const places = ['prestige', 'trio', 'teddy', 'tresors'];   // the four places on the shelf (sections/cadeaux/a.css)
const prevues = ['assortiment-prestige', 'triochic', 'teddy-bear', 'tresors-de-noel'];   // the photo each place was drawn for
/* any other photo gives its tile its own colour, that of its top edge, and light words when it is dark */
const teinte = async p => {
  const { data } = await sharp(readPhoto(p).buf).rotate().flatten({ background: '#f4eee6' }).resize(400, 600, { fit: 'cover', position: 'attention' }).resize(10, 15, { fit: 'fill' }).toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const moy = (x0, x1, y0, y1) => { const s = [0, 0, 0]; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (let k = 0; k < 3; k++) s[k] += data[(y * 10 + x) * 3 + k]; return s.map(v => Math.round(v / ((x1 - x0) * (y1 - y0)))); };
  const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const haut = moy(0, 10, 0, 2), sombre = lum(haut) < .3;
  /* a middling colour is pushed until the words read on it (contrast 7 and more) */
  const lisible = c => { for (let i = 0; i < 40 && (sombre ? lum(c) > .07 : lum(c) < .42); i++) c = c.map(v => Math.round(sombre ? v * .93 : v + (255 - v) * .07)); return `rgb(${c.join(' ')})`; };
  return { style: `--haut:${lisible(haut)}`, sombre };
};
const quatre = coffrets.length === 4;
for (const [i, c] of coffrets.entries()) c.teinte = quatre && c.base === `/img/c/${prevues[i]}` ? null : await teinte(c.photo);
const tile = (c, i) => {
  const [media, sizes] = quatre ? sizesTile[i] : ['', '(max-width: 760px) 92vw, (max-width: 1100px) 50vw, 34vw'], image = img(c.base, sizes, c.description_photo || c.nom);
  const ph = media ? `<picture><source media="${media}" srcset="${srcset(c.base)}" sizes="82vw" width="800" height="1200">${image}</picture>` : image;
  return `
      <li class="tile${quatre ? ` tile--${places[i]}` : ''}${c.teinte ? ` tile--auto${c.teinte.sombre ? ' tile--sombre' : ''}" style="${c.teinte.style}` : ''}">
        <div class="tile__ph">${ph}</div>
        <div class="tile__txt">
          <h3>${line(c.nom)}</h3>
${str(c.texte) ? `          <p class="tile__line">${line(c.texte)}</p>
` : ''}          <p class="tile__price">${line(c.prix) || 'Sur devis'}</p>
          <a class="cta cta--s nappe tile__go" href="${wa(named(messages.devis_coffret, 'Bonjour Chocolie, je souhaite un devis pour : {nom}, avec notre logo.', c.nom))}"${auPanier(c, true, true)} aria-label="${line(cmd)} ${line(c.nom)} sur WhatsApp">${line(cmd)}</a>
        </div>
      </li>`;
};
const noel = saison.decor_noel !== false, asIs = m => m, journal = articles.length > 0;
const cadeauxHref = lien(menu.cadeaux_lien, wa('Bonjour Chocolie, je souhaite offrir des chocolats en cadeau.')), generalHref = wa('Bonjour Chocolie, je souhaite passer une commande.');
const liens = (list, a, z) => (journal ? `${a}/journal/">${line(or(menu.journal, 'Journal'))}${z}` : '') + list.map(p => `${a}${p.url}">${line(p.nom)}${z}`).join('');
const reseau = k => { const v = str(contact[k]); return /^https?:\/\//i.test(v) ? esc(v) : v.includes('.com') ? 'https://' + esc(v) : `https://www.${k}.com/${k === 'tiktok' ? '@' : ''}${encodeURIComponent(v.replace(/^@/, ''))}`; };
/* photos that may take the place of the ones built into the page */
const autre = async (p, alt, sizes, where) => { if (!str(p)) return ''; try { return pic(await picture(p), alt, sizes); } catch (e) { warn(`${where} : ${e.message}`); return ''; } };
const dansLaCase = async (p, alt) => (await autre(p, alt, '(max-width: 760px) 46vw, 26vw', 'Atelier')).replace('<img ', '<img style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" ');
const elie = await dansLaCase(atelier.photo, 'Elie Ghazal');
/* the compartments of the box: each holds its photo, or the film chosen for it. The film goes with its caption when he moves or deletes one */
const FILMS = { coulage: [640, 960], demoulage: [800, 1000], dorure: [640, 960], boites: [800, 1000] };
const cases = (atelier.fenetres || []).filter(Boolean), sansFilm = cases.length === 4 && cases.every(f => f.film === undefined);   // saved before the films had names
const fenetres = [];
for (const [i, f] of cases.entries()) {
  const film = sansFilm ? Object.keys(FILMS)[i] : str(f.film), photo = await dansLaCase(f.photo, f.legende || 'Dans l\'atelier');
  if (!photo && !Object.hasOwn(FILMS, film)) { warn(`Atelier : « ${str(f.legende) || '?'} » n'est pas affiché (ni photo, ni vidéo).`); continue; }
  const [w, h] = FILMS[film] || [];
  fenetres.push({ legende: str(f.legende), film: photo ? '' : film, vue: photo || `<video data-inview muted loop playsinline preload="none" poster="/video/atelier-${film}.webp" width="${w}" height="${h}" aria-hidden="true"><source src="/video/atelier-${film}.mp4" type="video/mp4"></video>` });
}
if (fenetres.length > 5) { warn('Atelier : 5 cases au maximum, les suivantes ne sont pas affichées.'); fenetres.length = 5; }
let portrait = '';
try { if (str(histoire.photo) && !readPhoto(histoire.photo).buf.equals(fs.readFileSync('img/histoire-elie-800.webp'))) portrait = await autre(histoire.photo, histoire.description_photo, '(max-width: 760px) 92vw, 470px', 'Histoire'); } catch (e) { warn(`Histoire : ${e.message}`); }
const fill = {
  'accueil.surtitre': () => line(accueil.surtitre),
  'accueil.titre': () => rich(accueil.titre, '<em>', '</em>'),
  'creations.premier': () => line(court(creations[0])),
  'creations.liste': () => creations.map((p, i) => `
      <li>
        <a class="card" href="${commander(p.nom)}"${auPanier(p, false)} aria-label="${line(cmd)} ${line(p.nom)} sur WhatsApp"${str(p.description) || str(p.prix) ? ` aria-describedby="cre-${i}"` : ''}>
          <span class="card__name" aria-hidden="true"><span>${line(court(p))}</span></span>
          <span class="card__ph">${img(p.base, '(max-width: 760px) 43vw, 24vw', p.description_photo || p.nom)}${panier.actif === false ? '' : '<span class="card__add" aria-hidden="true"></span>'}</span>
          <span class="card__cap"><b>${line(p.nom)}</b><span>${line(p.categorie)}</span></span>
        </a>${str(p.description) || str(p.prix) ? `
        <div class="card__plus" id="cre-${i}">${str(p.prix) ? `<b>${line(p.prix)}</b>` : ''}${str(p.description) ? `<p>${lignes(p.description)}</p><button class="card__suite" type="button" aria-haspopup="dialog" hidden>Voir plus</button>` : ''}</div>` : ''}
      </li>`).join(''),
  'saison.surtitre': () => line(saison.surtitre),
  'saison.titre': () => hl(saison.titre),
  'saison.texte': () => line(saison.texte),
  'saison.neige_fond': m => noel ? m : '',
  'saison.neige_avant': m => noel ? m : '',
  'saison.neige_script': m => noel ? m : '<style>.saison2 .fan__front figcaption::before,.saison2 .fan__back h3::before{display:none!important}</style>',
  'saison.cartes': () => `<ul class="fan${cartes.length > 4 ? ' fan--plus' : ''}" aria-label="Collection ${line(str(saison.titre).replace(/\*/g, ''))}">${cartes.map(c => `
        <li class="fan__card">
          <div class="fan__inner">
            <figure class="fan__face fan__front">
              ${img(c.base, '(max-width: 900px) 40vw, 16vw', c.description_photo || c.nom)}
              <figcaption>${line(c.nom)}</figcaption>
              <button class="fan__flip" type="button" aria-expanded="false" aria-label="Retourner la carte : ${line(c.nom)}"></button>
            </figure>
            <div class="fan__face fan__back" inert>
              <h3>${line(c.nom)}</h3>
              <p>${line(c.texte)}</p>
              <div class="acts">
                <a class="order cta cta--s nappe" href="${commander(c.nom)}"${auPanier({ ...creations.find(p => str(p.nom) === str(c.nom)), ...c })}>${line(cmd)}</a>
                <button class="turn" type="button">Retourner</button>
              </div>
            </div>
          </div>
        </li>`).join('')}
      </ul>`,
  'cadeaux.surtitre': () => line(cadeaux.surtitre),
  'cadeaux.titre': () => hl(cadeaux.titre),
  'cadeaux.texte': () => line(cadeaux.texte),
  'cadeaux.etagere': () => `<ul class="shelf${quatre ? '' : ` shelf--libre shelf--${coffrets.length}`}">`,
  'cadeaux.coffrets': () => coffrets.map(tile).join(''),
  'histoire.titre': () => hl(histoire.titre),
  'histoire.accroche': () => line(histoire.accroche),
  'histoire.texte': () => str(histoire.texte).split(/\r?\n\s*\r?\n/).filter(p => p.trim()).map(p => `\n          <p>${line(p)}</p>`).join(''),
  'histoire.signature': () => line(histoire.signature),
  'journal.lien': () => liens(enHaut, '\n    <a href="', '</a>'),
  'journal.pied': () => liens(enBas, '\n    <a href="', '</a>'),
  'journal.menu': () => liens(enHaut, '\n        <li><a class="big" href="', '</a></li>'),
  'styles': () => (accueilBlocs ? cssLink('sections/journal/journal.css') : '') + (plus ? cssLink('sections/pages/pages.css') : ''),
  'menu.accueil': () => line(or(menu.accueil, 'Accueil')),
  'menu.creations': () => line(or(menu.creations, 'Créations')),
  'menu.cadeaux': () => `<a href="${cadeauxHref}">${line(or(menu.cadeaux, 'Cadeaux'))}</a>`,
  'menu.cadeaux_tel': () => `<a class="big" href="${cadeauxHref}">${line(or(menu.cadeaux, 'Cadeaux'))}</a>`,
  'menu.histoire': () => line(or(menu.histoire, 'Notre histoire')),
  'menu.contact': () => line(or(menu.contact, 'Contact')),
  'menu.commander': () => `<a class="cta nappe bar__cta" href="${generalHref}" aria-label="${line(cmdLong)}">${line(cmd)}</a>`,
  'menu.commander_long': () => line(cmdLong),
  'accueil.bouton': () => line(or(accueil.bouton, 'Découvrir les créations')),
  'accueil.blocs': () => accueilBlocs ? `\n  <div class="pg pg--accueil" data-theme="light" data-bg="paper" data-solid>${accueilBlocs}\n  </div>\n` : '',
  'creations.surtitre': () => line(collection.surtitre),
  'creations.titre': () => line(or(collection.titre, 'Nos créations')),
  'creations.astuce': () => line(collection.astuce),
  'creations.lien': () => `<a class="link arrow" href="${lien(collection.bouton_lien, CATALOGUE)}">${line(or(collection.bouton, 'Toutes les créations'))}</a>`,
  'saison.bouton': () => `<a class="cta nappe nappe--blanc cta--s" href="${lien(saison.bouton_lien, CATALOGUE)}">${line(or(saison.bouton, 'Voir la collection'))}</a>`,
  'saison.astuce': m => str(saison.astuce) === m.replace(/<[^>]+>/g, '') ? m : line(saison.astuce),
  'cadeaux.bouton': () => line(or(cadeaux.bouton, 'Demander un devis')),
  'atelier.titre': () => hl(atelier.titre),
  'atelier.texte': () => line(atelier.texte),
  'atelier.boite': () => `<div class="cof__tray cof__tray--${fenetres.length}">`,
  'atelier.fenetres': () => fenetres.map((f, i) => `
        <figure class="win win--c${i + 1}${f.film ? ` win--${f.film}` : ''}">${f.vue}${f.legende ? `<figcaption${f.legende.length > 16 ? ' class="long"' : ''}>${line(f.legende)}</figcaption>` : ''}</figure>`).join(''),
  'atelier.elie': m => elie || m,
  'atelier.citation': () => (str(atelier.citation) ? `<q>${line(atelier.citation)}</q>` : '') + (str(atelier.source) ? `<small>${rich(atelier.source, '', '')}</small>` : ''),
  'panier': () => panier.actif === false ? '' : `<button class="panier-btn" type="button" aria-haspopup="dialog" aria-controls="panier" hidden><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 8.5h14l-1.1 11H6.1zM8.5 8.5V7a3.5 3.5 0 0 1 7 0v1.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><b></b></button>
<p class="panier-dit" role="status"></p>
<dialog class="panier" id="panier" aria-labelledby="h-panier" data-own data-lenis-prevent data-tel="242055398169" data-titre="${line(or(panier.titre, 'Votre commande'))}" data-ajouter="${line(or(panier.ajouter, 'Ajouter'))}" data-message="${line(or(panier.message, 'Bonjour Chocolie, je souhaite commander :'))}">
  <div class="panier__haut"><h2 id="h-panier">${line(or(panier.titre, 'Votre commande'))}</h2><button class="panier__ferme" type="button">Fermer</button></div>
  <div class="panier__corps">
    <ul class="panier__liste"></ul>
    <p class="panier__rien">Votre commande est vide.</p>
    <label class="panier__note">Précisions (facultatif)<textarea rows="3" maxlength="400" placeholder="${line(or(panier.note, 'Votre nom, la date souhaitée, livraison ou retrait...'))}"></textarea></label>
  </div>
  <div class="panier__bas">
    <p class="panier__total"></p>
    <a class="cta nappe panier__envoi" href="https://wa.me/242055398169" target="_blank" rel="noopener">${line(or(panier.envoyer, 'Envoyer sur WhatsApp'))}</a>
    <button class="panier__vider" type="button">Vider la commande</button>
  </div>
</dialog>`,
  'histoire.nom': () => line(or(menu.histoire, 'Notre histoire')),
  'histoire.photo': m => portrait || m,
  'histoire.bouton': () => line(or(histoire.bouton, 'Suivre sur Instagram')),
  'introuvable.titre': () => line(or(introuvable.titre, 'Cette page a fondu.')),
  'introuvable.texte': () => line(introuvable.texte),
  'contact.reseaux': () => [['facebook', 'Facebook'], ['tiktok', 'TikTok']].filter(([k]) => str(contact[k])).map(([k, n]) => `<a href="${reseau(k)}">${n}</a>`).join(''),
  'contact.infos': () => str(contact.adresse) || str(contact.horaires) ? `\n  <p class="pied__infos">${[contact.adresse, contact.horaires].filter(str).map(t => `<span>${line(t)}</span>`).join('')}</p>` : ''
};
const seen = new Set();
const filled = f => fs.readFileSync(f, 'utf8').replace(/<!--e:([\w.]+)-->([\s\S]*?)<!--\/e-->/g, (_, k, was) => {
  if (!fill[k]) throw new Error(`${f} : zone inconnue ${k}`);
  seen.add(k); return fill[k](was);
});
const page404 = filled('404.html');
let page = filled('index.html');
for (const k of Object.keys(fill)) if (!seen.has(k)) throw new Error(`index.html : la zone ${k} a disparu`);
for (const [nom, part] of Object.entries({ saison, cadeaux, atelier })) {
  if (!page.includes(`<!--bloc:${nom}-->`)) throw new Error(`index.html : le bloc ${nom} a disparu`);
  page = part.visible === false ? page.replace(new RegExp(`<!--bloc:${nom}-->[\\s\\S]*?<!--/bloc:${nom}-->\\n`), '') : page.replace(new RegExp(`<!--/?bloc:${nom}-->\\n`, 'g'), '');
}
if (saison.visible === false) page = page.replace(/<script defer src="\/sections\/saison\/saison\.js[^>]*><\/script>\n/, '');

/* what Google and WhatsApp show: the title, the sentence, the picture */
const shareImage = async (p, name) => {
  const { buf } = readPhoto(p), f = `/img/journal/${name}-${hash(buf)}-og.jpg`;
  write(f, await sharp(buf).rotate().flatten({ background: '#f4eee6' }).resize(1200, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82 }).toBuffer());
  return f;
};
const wasTitle = page.match(/<title>(.*?)<\/title>/)[1], wasDesc = page.match(/<meta name="description" content="(.*?)">/)[1];
page = page.replaceAll(`>${wasTitle}<`, () => `>${line(or(google.titre, wasTitle))}<`).replaceAll(`content="${wasTitle}"`, () => `content="${line(or(google.titre, wasTitle))}"`)
  .replaceAll(`content="${wasDesc}"`, () => `content="${line(or(google.description, wasDesc))}"`);
let OG = '/img/og.jpg';
if (str(google.photo)) try { OG = await shareImage(google.photo, 'partage'); page = page.replaceAll('/img/og.jpg', OG).replace(/<meta property="og:image:alt"[^>]*>\n/, ''); } catch (e) { warn(`Photo de partage : ${e.message}`); }

const tel = str(contact.whatsapp), digits = tel.replace(/\D/g, '').replace(/^00/, ''), insta = str(contact.instagram).replace(/^.*instagram\.com\//, '').replace(/^@/, '').replace(/[/?].*$/, '');
if (!/^\d{9,15}$/.test(digits)) throw new Error('Le numéro WhatsApp doit commencer par +242.');
if (!/^[\w.]+$/.test(insta)) throw new Error("Le nom Instagram n'est pas valable.");
if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(str(contact.email))) throw new Error("L'adresse e-mail n'est pas valable.");
/* the WhatsApp messages of the fixed buttons */
const q = t => encodeURIComponent(t).replace(/[()'!*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const paroles = [['general', 'Bonjour Chocolie, je souhaite passer une commande.'], ['cadeau', 'Bonjour Chocolie, je souhaite offrir des chocolats en cadeau.'],
  ['devis', 'Bonjour Chocolie, je souhaite un devis pour des coffrets personnalisés (logo, couleurs, emballage, ruban, message).']];
const speak = h => paroles.reduce((x, [k, d]) => x.replaceAll(`text=${q(d)}"`, () => `text=${q(or(messages[k], d))}"`), h);
const contacts = h => speak(h).replaceAll('242055398169', digits).replaceAll('+242 05 539 8169', esc(tel)).replaceAll('instagram.com/chocolie/', `instagram.com/${insta}/`).replaceAll('contact@maisonchocolie.com', esc(contact.email));
write('index.html', contacts(page));
write('404.html', contacts(page404));

/* ---------- journal and pages: the bar, the menu, the story and the footer come from the page itself ---------- */
let map = fs.readFileSync('sitemap.xml', 'utf8');
if (journal || pages.length) {
  const top = page.match(/<header class="bar">[\s\S]*?<\/dialog>/)[0], foot = page.match(/<footer class="pied"[\s\S]*<\/dialog>/)[0];
  const away = h => h.replace(/href="#(main|creations)"( data-glide)?/g, (_, id) => `href="/${id === 'main' ? '' : '#' + id}"`);
  const headTags = page.match(/<link rel="icon"[\s\S]*?(?=<script type="application\/ld\+json">)/)[0]
    .replace(/<link rel="stylesheet" href="\/sections\/(journal|pages)\/[^>]*>\n/g, '').replace(/<script defer src="\/sections\/(creations|saison|cadeaux|maison)\/[^>]*><\/script>\n/g, '').replace(/<link rel="stylesheet" href="\/sections\/(creations|saison|cadeaux|maison)\/[^>]*>\n/g, '');
  const shell = ({ url, title, desc, image, type, body, ld }) => contacts(`<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${line(title)} · Maison Chocolie</title>
<meta name="description" content="${line(desc)}">
<link rel="canonical" href="${SITE}${url}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Maison Chocolie">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="${line(title)}">
<meta property="og:description" content="${line(desc)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${SITE}${image || OG}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${headTags}${cssLink('sections/journal/journal.css')}${plus ? cssLink('sections/pages/pages.css') : ''}${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body>
<a class="skip" href="#main">Aller au contenu</a>
${away(top)}
<main id="main">
${body}
</main>
${away(foot)}
</body>
</html>
`);
  const carnetTitre = or(carnet.titre, 'Journal');
  if (journal) write('journal/index.html', shell({
    url: '/journal/', title: carnetTitre, type: 'website', desc: str(carnet.introduction) || 'Nouvelles de la maison, créations et saisons : le journal de Maison Chocolie, chocolat artisanal à Pointe-Noire.',
    body: `  <section class="jr" data-theme="light" aria-labelledby="h-jr">
    <h1 id="h-jr">${line(carnetTitre)}</h1>${str(carnet.introduction) ? `
    <p class="lede jr__intro">${line(carnet.introduction)}</p>` : ''}
    <ul class="jr__list">${articles.map((a, i) => `
      <li><a class="jr__item${a.image ? '' : ' jr__item--txt'}" href="${a.url}">${a.image ? `
        <span class="jr__ph">${pic(a.image, '', '(max-width: 760px) 92vw, 44vw', i > 1)}</span>` : ''}
        <span class="jr__txt"><time datetime="${a.iso}">${a.quand}</time><b>${line(a.titre)}</b>${str(a.resume) ? `<span>${line(a.resume)}</span>` : ''}</span>
      </a></li>`).join('')}
    </ul>
  </section>` }));
  for (const a of articles) {
    let og = null;
    if (a.image) og = await shareImage(a.photo, a.slug);
    const desc = str(a.resume) || a.html.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 155);
    write(`${a.url}index.html`, shell({
      url: a.url, title: str(a.titre), desc, image: og, type: 'article',
      ld: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: str(a.titre), datePublished: a.iso, image: SITE + (og || OG), url: SITE + a.url, publisher: { '@type': 'Organization', name: 'Maison Chocolie' } },
      body: `  <article class="art" data-theme="light">
    <header class="art__top">
      <p class="art__back"><a class="link" href="/journal/">${line(carnetTitre)}</a> <time datetime="${a.iso}">${a.quand}</time></p>
      <h1>${line(a.titre)}</h1>${str(a.resume) ? `
      <p class="lede">${line(a.resume)}</p>` : ''}
    </header>${a.image ? `
    <figure class="art__ph">${pic(a.image, a.description_photo || a.titre, '(max-width: 760px) 92vw, 980px', false)}</figure>` : ''}
    <div class="art__body">
${a.html}    </div>
    <p class="art__end"><a class="cta nappe" href="${wa('Bonjour Chocolie, je souhaite passer une commande.')}">${line(cmdLong)}</a></p>
  </article>` }));
  }
  for (const p of pages) {
    const titre = str(p.titre).replace(/\*/g, '');
    write(`${p.url}index.html`, shell({
      url: p.url, title: titre, type: 'website', image: p.image ? await shareImage(p.photo, p.slug) : null,
      desc: str(p.introduction) || p.corps.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 155) || titre,
      body: `  <article class="pg" data-theme="light">
    <header class="pg__top">${str(p.surtitre) ? `
      <p class="label">${line(p.surtitre)}</p>` : ''}
      <h1>${hl(p.titre)}</h1>${str(p.introduction) ? `
      <p class="lede">${line(p.introduction)}</p>` : ''}
    </header>${p.image ? `
    <figure class="pg__ph">${pic(p.image, p.description_photo || titre, '92vw', false)}</figure>` : ''}${p.corps}
  </article>` }));
  }
  map = map.replace('</urlset>', [...(journal ? [{ url: '/journal/', iso: articles[0].iso }, ...articles] : []), ...pages.filter(p => p.menu !== 'non')].map(a => `  <url><loc>${SITE}${a.url}</loc>${a.iso ? `<lastmod>${a.iso}</lastmod>` : ''}</url>\n`).join('') + '</urlset>');
}
write('sitemap.xml', map);
console.log(`OK : ${creations.length} créations, ${articles.length} article(s), ${pages.length} page(s) en ligne`);
