/* Compares dist/index.html with a reference page: node tools/check.mjs reference.html */
import fs from 'node:fs';
const norm = h => h.replace(/<!--[\s\S]*?-->/g, '').replace(/&#x27;/g, "'").replace(/&nbsp;/g, '\u00a0').replace(/>\s+/g, '>\n').replace(/\s+</g, '\n<').replace(/%2C/g, ',').split('\n');
const a = norm(fs.readFileSync(process.argv[2], 'utf8')), b = norm(fs.readFileSync('dist/index.html', 'utf8'));
let n = 0; for (let i = 0; i < Math.max(a.length, b.length) && n < 12; i++) if (a[i] !== b[i]) { n++; console.log(`- ${a[i]}\n+ ${b[i]}`); }
console.log(n ? 'DIFFERENT' : `IDENTICAL (${a.length} lines)`); process.exit(n ? 1 : 0);
