Maison Chocolie, the website
Handed over 2026-12-17.

WHAT THIS IS
The whole site is one page: index.html, with its styles, scripts, pictures and
clips beside it. Plain files: no build step, no server code, no database.
404.html is what a visitor sees at an address that does not exist.

PUTTING IT ONLINE
- Upload everything in this folder, as it is, to the ROOT of the domain.
  Every path starts at the root (/img/..., /video/...), so the site does not
  work from a sub-folder, and it looks broken if index.html is opened by
  double-clicking it.
- Any static host works. On Vercel: a new project from this folder, framework
  "Other", no build command. Vercel reads vercel.json by itself.
- To look at it on a computer first, serve the folder, for example
  "npx serve ." or "python -m http.server 8000", then open the address shown.

THE DOMAIN
The files name https://maisonchocolie.com/ in index.html (canonical, og:url, og:image,
twitter:image, and the business details just before </head>), robots.txt
and sitemap.xml. If the site goes on another address, change it there.

SECURITY HEADERS (vercel.json)
vercel.json sends security headers, among them a content security policy. It
allows the site's own files, Google Fonts, and the page's one line of inline
script (by its hash). Anything added later (analytics, a chat widget, another
font) needs its address added to that policy, or browsers will block it.
On another host, the same headers can be set in its own settings.

LINKS IN THE PAGE
- Orders: WhatsApp +242 05 539 8169 (wa.me/242055398169).
- Instagram: @chocolie.
- E-mail: contact@maisonchocolie.com. That mailbox has to exist.

SHARING THE LINK
The preview picture is img/og.jpg (1200 x 630). WhatsApp and other apps keep
the first preview they see of a link for a long time, so check it before the
link is shared for the first time.

LIBRARIES AND FONTS
- GSAP 3.15.0 and its plugins (free, also for commercial sites, under GSAP's
  standard licence) and Lenis 1.3.26 (MIT licence), in /vendor.
- Fonts: Gloock and Commissioner, from Google Fonts (SIL Open Font Licence).

GOOD TO KNOW
- The numbers after file names (?v=...) make browsers fetch a fresh copy after
  an update. When a file changes, change its number in index.html too.
- No analytics and no forms.
- With JavaScript turned off, the three "Notre histoire" links do nothing: the
  story opens in a card that needs JavaScript.
