/* Builds the site into dist/.
   index.html stays a complete page. Each <!--e:key-->...<!--/e--> in it is filled from content/ (what Elie edits in
   Pages CMS, form in .pages.yml), articles in content/articles become /journal/. A bad item (no name, unreadable photo)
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
const line = v => esc(v).replace(/\s*\r?\n\s*/g, ' ');
const rich = (v, open, close) => esc(v).replace(/\*([^*\n]+)\*/g, `${open}$1${close}`).replace(/\r?\n/g, '<br>');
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
const accueil = json('accueil'), saison = json('saison'), cadeaux = json('cadeaux'), histoire = json('histoire'), contact = json('contact');
const creations = await usable(json('creations').liste, 'Créations');
const cartes = await usable(saison.cartes, 'Saison'), coffrets = await usable(cadeaux.coffrets, 'Cadeaux');
if (creations.length < 3) throw new Error('Il faut au moins 3 créations visibles.');
if (coffrets.length !== 4) throw new Error('La partie Cadeaux a besoin de 4 coffrets complets.');
if (saison.visible !== false && cartes.length !== 4) throw new Error('La partie Saison a besoin de 4 cartes complètes.');
const court = p => str(p.nom_court) || str(p.nom);
const wa = t => `https://wa.me/242055398169?text=${encodeURIComponent(t)}`;
const commander = n => wa(`Bonjour Chocolie, je souhaite commander : ${str(n)}.`);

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

/* ---------- the page ---------- */
const sizesTile = [['', '(max-width: 760px) 92vw, (max-width: 1100px) 54vw, 37vw'], ['', '(max-width: 760px) 82vw, (max-width: 1100px) 39vw, 24vw'],
  ['(max-width: 760px)', '(max-width: 1100px) 30vw, 21vw'], ['(max-width: 760px) and (orientation: portrait)', '(max-width: 760px) 92vw, (max-width: 1100px) 30vw, 21vw']];
const places = ['prestige', 'trio', 'teddy', 'tresors'];   // the four places on the shelf (sections/cadeaux/a.css)
const tile = (c, i) => {
  const [media, sizes] = sizesTile[i], image = img(c.base, sizes, c.description_photo || c.nom);
  const ph = media ? `<picture><source media="${media}" srcset="${srcset(c.base)}" sizes="82vw" width="800" height="1200">${image}</picture>` : image;
  return `
      <li class="tile tile--${places[i]}">
        <div class="tile__ph">${ph}</div>
        <div class="tile__txt">
          <h3>${line(c.nom)}</h3>
          <p class="tile__line">${line(c.texte)}</p>
          <p class="tile__price">${line(c.prix) || 'Sur devis'}</p>
          <a class="cta cta--s nappe tile__go" href="${wa(`Bonjour Chocolie, je souhaite un devis pour : ${str(c.nom)}, avec notre logo.`)}" aria-label="Commander ${line(c.nom)} sur WhatsApp">Commander</a>
        </div>
      </li>`;
};
const noel = saison.decor_noel !== false, asIs = m => m, journal = articles.length > 0;
const fill = {
  'accueil.surtitre': () => line(accueil.surtitre),
  'accueil.titre': () => rich(accueil.titre, '<em>', '</em>'),
  'creations.premier': () => line(court(creations[0])),
  'creations.liste': () => creations.map(p => `
      <li>
        <a class="card" href="${commander(p.nom)}" aria-label="Commander ${line(p.nom)} sur WhatsApp">
          <span class="card__name" aria-hidden="true"><span>${line(court(p))}</span></span>
          <span class="card__ph">${img(p.base, '(max-width: 760px) 43vw, 24vw', p.description_photo || p.nom)}</span>
          <span class="card__cap"><b>${line(p.nom)}</b><span>${line(p.categorie)}</span></span>
        </a>
      </li>`).join(''),
  'saison.surtitre': () => line(saison.surtitre),
  'saison.titre': () => hl(saison.titre),
  'saison.texte': () => line(saison.texte),
  'saison.neige_fond': m => noel ? m : '',
  'saison.neige_avant': m => noel ? m : '',
  'saison.neige_script': m => noel ? m : '<style>.saison2 .fan__front figcaption::before,.saison2 .fan__back h3::before{display:none!important}</style>',
  'saison.cartes': () => `<ul class="fan" aria-label="Collection ${line(str(saison.titre).replace(/\*/g, ''))}">${cartes.map(c => `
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
                <a class="order cta cta--s nappe" href="${commander(c.nom)}">Commander</a>
                <button class="turn" type="button">Retourner</button>
              </div>
            </div>
          </div>
        </li>`).join('')}
      </ul>`,
  'cadeaux.surtitre': () => line(cadeaux.surtitre),
  'cadeaux.titre': () => hl(cadeaux.titre),
  'cadeaux.texte': () => line(cadeaux.texte),
  'cadeaux.coffrets': () => coffrets.map(tile).join(''),
  'histoire.titre': () => hl(histoire.titre),
  'histoire.accroche': () => line(histoire.accroche),
  'histoire.texte': () => str(histoire.texte).split(/\r?\n\s*\r?\n/).filter(p => p.trim()).map(p => `\n          <p>${line(p)}</p>`).join(''),
  'histoire.signature': () => line(histoire.signature),
  'journal.lien': () => journal ? '\n    <a href="/journal/">Journal</a>' : '',
  'journal.menu': () => journal ? '\n        <li><a class="big" href="/journal/">Journal</a></li>' : ''
};
const seen = new Set();
let page = fs.readFileSync('index.html', 'utf8').replace(/<!--e:([\w.]+)-->([\s\S]*?)<!--\/e-->/g, (_, k, was) => {
  if (!fill[k]) throw new Error(`index.html : zone inconnue ${k}`);
  seen.add(k); return fill[k](was);
});
for (const k of Object.keys(fill)) if (!seen.has(k)) throw new Error(`index.html : la zone ${k} a disparu`);
if (!page.includes('<!--bloc:saison-->')) throw new Error('index.html : le bloc saison a disparu');
page = saison.visible === false
  ? page.replace(/<!--bloc:saison-->[\s\S]*?<!--\/bloc:saison-->\n/, '').replace(/<script defer src="\/sections\/saison\/saison\.js[^>]*><\/script>\n/, '')
  : page.replace(/<!--\/?bloc:saison-->\n/g, '');

const tel = str(contact.whatsapp), digits = tel.replace(/\D/g, '').replace(/^00/, ''), insta = str(contact.instagram).replace(/^.*instagram\.com\//, '').replace(/^@/, '').replace(/[/?].*$/, '');
if (!/^\d{9,15}$/.test(digits)) throw new Error('Le numéro WhatsApp doit commencer par +242.');
if (!/^[\w.]+$/.test(insta)) throw new Error("Le nom Instagram n'est pas valable.");
if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(str(contact.email))) throw new Error("L'adresse e-mail n'est pas valable.");
const contacts = h => h.replaceAll('242055398169', digits).replaceAll('+242 05 539 8169', esc(tel)).replaceAll('instagram.com/chocolie/', `instagram.com/${insta}/`).replaceAll('contact@maisonchocolie.com', esc(contact.email));
write('index.html', contacts(page));
write('404.html', contacts(fs.readFileSync('404.html', 'utf8')));

/* ---------- journal pages: the bar, the menu, the story and the footer come from the page itself ---------- */
let map = fs.readFileSync('sitemap.xml', 'utf8');
if (journal) {
  const css = hash(fs.readFileSync('sections/journal/journal.css'));
  const top = page.match(/<header class="bar">[\s\S]*?<\/dialog>/)[0], foot = page.match(/<footer class="pied"[\s\S]*<\/dialog>/)[0];
  const away = h => h.replace(/href="#(main|creations)"( data-glide)?/g, (_, id) => `href="/${id === 'main' ? '' : '#' + id}"`);
  const headTags = page.match(/<link rel="icon"[\s\S]*?(?=<script type="application\/ld\+json">)/)[0]
    .replace(/<script defer src="\/sections\/(creations|saison|cadeaux|maison)\/[^>]*><\/script>\n/g, '').replace(/<link rel="stylesheet" href="\/sections\/(creations|saison|cadeaux|maison)\/[^>]*>\n/g, '');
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
<meta property="og:image" content="${SITE}${image || '/img/og.jpg'}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${headTags}<link rel="stylesheet" href="/sections/journal/journal.css?v=${css}">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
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
  write('journal/index.html', shell({
    url: '/journal/', title: 'Journal', type: 'website', desc: 'Nouvelles de la maison, créations et saisons : le journal de Maison Chocolie, chocolat artisanal à Pointe-Noire.',
    body: `  <section class="jr" data-theme="light" aria-labelledby="h-jr">
    <h1 id="h-jr">Journal</h1>
    <ul class="jr__list">${articles.map((a, i) => `
      <li><a class="jr__item${a.image ? '' : ' jr__item--txt'}" href="${a.url}">${a.image ? `
        <span class="jr__ph">${pic(a.image, '', '(max-width: 760px) 92vw, 44vw', i > 1)}</span>` : ''}
        <span class="jr__txt"><time datetime="${a.iso}">${a.quand}</time><b>${line(a.titre)}</b>${str(a.resume) ? `<span>${line(a.resume)}</span>` : ''}</span>
      </a></li>`).join('')}
    </ul>
  </section>` }));
  for (const a of articles) {
    let og = null;
    if (a.image) { og = `/img/journal/${a.slug}-${hash(readPhoto(a.photo).buf)}-og.jpg`; write(og, await sharp(readPhoto(a.photo).buf).rotate().flatten({ background: '#f4eee6' }).resize(1200, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82 }).toBuffer()); }
    const desc = str(a.resume) || a.html.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 155);
    write(`${a.url}index.html`, shell({
      url: a.url, title: str(a.titre), desc, image: og, type: 'article',
      ld: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: str(a.titre), datePublished: a.iso, image: SITE + (og || '/img/og.jpg'), url: SITE + a.url, publisher: { '@type': 'Organization', name: 'Maison Chocolie' } },
      body: `  <article class="art" data-theme="light">
    <header class="art__top">
      <p class="art__back"><a class="link" href="/journal/">Journal</a> <time datetime="${a.iso}">${a.quand}</time></p>
      <h1>${line(a.titre)}</h1>${str(a.resume) ? `
      <p class="lede">${line(a.resume)}</p>` : ''}
    </header>${a.image ? `
    <figure class="art__ph">${pic(a.image, a.description_photo || a.titre, '(max-width: 760px) 92vw, 980px', false)}</figure>` : ''}
    <div class="art__body">
${a.html}    </div>
    <p class="art__end"><a class="cta nappe" href="${wa('Bonjour Chocolie, je souhaite passer une commande.')}">Commander sur WhatsApp</a></p>
  </article>` }));
  }
  map = map.replace('</urlset>', [{ url: '/journal/', iso: articles[0].iso }, ...articles].map(a => `  <url><loc>${SITE}${a.url}</loc><lastmod>${a.iso}</lastmod></url>\n`).join('') + '</urlset>');
}
write('sitemap.xml', map);
console.log(`OK : ${creations.length} créations, ${articles.length} article(s) en ligne`);
