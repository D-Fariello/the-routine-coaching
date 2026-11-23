/*
 * Build del sito: crea la cartella dist/ pubblicata su Netlify.
 *
 *   node scripts/build.js
 *
 * Cosa fa, in ordine:
 *   1. Copia in dist/ solo i file del sito (niente originali, niente .DS_Store).
 *   2. Scrive i testi francesi direttamente nell'HTML (per Google e per chi
 *      ha JavaScript disattivato). I testi stanno solo in js/main.js.
 *   3. Aggiunge a CSS, JS e icone un numero di versione calcolato dal contenuto,
 *      così i browser scaricano sempre l'ultima versione.
 *   4. Controlla gli errori e, se ne trova, ferma la pubblicazione:
 *      - immagini o file citati nel codice ma mancanti;
 *      - testi mancanti in una delle 4 lingue;
 *      - trattini lunghi (– —) nei testi.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

/* File e cartelle che fanno parte del sito */
const FILES = [
  'index.html', 'privacy.html', 'robots.txt', 'sitemap.xml', 'site.webmanifest',
  'favicon.ico', 'favicon-32.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
];
const DIRS = ['css', 'js', 'img'];
/* In img/ si pubblicano solo formati web leggeri */
const IMG_OK = /\.(webp|png|svg|avif)$|^og-image\.jpg$/i;

const errors = [];

/* ---------- 1. copia ---------- */
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST);

for (const f of FILES) fs.copyFileSync(path.join(ROOT, f), path.join(DIST, f));

function copyDir(rel) {
  for (const entry of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
    const r = path.join(rel, entry.name);
    if (entry.name.startsWith('.')) continue;
    if (entry.isDirectory()) { copyDir(r); continue; }
    if (rel.split(path.sep)[0] === 'img' && !IMG_OK.test(entry.name)) continue;
    fs.mkdirSync(path.join(DIST, rel), { recursive: true });
    fs.copyFileSync(path.join(ROOT, r), path.join(DIST, r));
  }
}
DIRS.forEach(copyDir);

/* ---------- traduzioni ---------- */
const js = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
const start = js.indexOf('const translations');
const end = js.indexOf('\n};', start) + 3;
const ctx = {};
vm.runInNewContext(js.slice(start, end).replace('const translations', 'translations'), ctx);
const T = ctx.translations;
const langs = Object.keys(T);
const allKeys = new Set(langs.flatMap(l => Object.keys(T[l])));
for (const l of langs) {
  for (const k of allKeys) if (!(k in T[l])) errors.push(`Testo "${k}" mancante in ${l.toUpperCase()}`);
  for (const [k, v] of Object.entries(T[l])) {
    if (/[–—]/.test(v) && !k.startsWith('priv.')) errors.push(`Trattino lungo nel testo "${k}" (${l.toUpperCase()})`);
  }
}

/* ---------- 2. testi francesi nell'HTML ---------- */
const fr = T.fr;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function frenchify(html, file) {
  html = html.replace(/<(\w+)([^>]*?)\sdata-i18n="([^"]+)"([^>]*)>([\s\S]*?)<\/\1>/g, (m, tag, a, key, b) => {
    if (fr[key] === undefined) { errors.push(`${file}: chiave "${key}" non esiste`); return m; }
    return `<${tag}${a} data-i18n="${key}"${b}>${esc(fr[key])}</${tag}>`;
  });
  html = html.replace(/<(\w+)([^>]*?)\sdata-i18n-html="([^"]+)"([^>]*)>([\s\S]*?)<\/\1>/g, (m, tag, a, key, b) => {
    if (fr[key] === undefined) { errors.push(`${file}: chiave "${key}" non esiste`); return m; }
    return `<${tag}${a} data-i18n-html="${key}"${b}>${fr[key]}</${tag}>`;
  });
  html = html.replace(/data-i18n-placeholder="([^"]+)"(\s+)placeholder="[^"]*"/g, (m, key, sp) => {
    if (fr[key] === undefined) { errors.push(`${file}: chiave "${key}" non esiste`); return m; }
    return `data-i18n-placeholder="${key}"${sp}placeholder="${esc(fr[key]).replace(/"/g, '&quot;')}"`;
  });
  return html;
}

/* ---------- 3. versioni automatiche ---------- */
const hash = rel => crypto.createHash('md5').update(fs.readFileSync(path.join(DIST, rel))).digest('hex').slice(0, 8);
function version(html) {
  return html.replace(/(href|src)="(\/?)(css\/style\.css|js\/main\.js|favicon\.ico|favicon-32\.png|apple-touch-icon\.png|site\.webmanifest)(\?v=[^"]*)?"/g,
    (m, attr, slash, file) => `${attr}="${slash}${file}?v=${hash(file)}"`);
}

for (const file of ['index.html', 'privacy.html']) {
  const p = path.join(DIST, file);
  fs.writeFileSync(p, version(frenchify(fs.readFileSync(p, 'utf8'), file)));
}

/* ---------- 4. controllo file mancanti ---------- */
function checkRefs(file, text, base) {
  const re = /(?:src|href)="([^"#:?]+)[^"]*"|url\(['"]?([^'")?]+)['"]?\)/g;
  let m;
  while ((m = re.exec(text))) {
    const ref = m[1] || m[2];
    if (!ref || ref.startsWith('//') || ref.startsWith('mailto') || ref.includes('://')) continue;
    if (!/\.\w{2,5}$/.test(ref)) continue;
    const target = ref.startsWith('/') ? path.join(DIST, ref) : path.join(path.dirname(path.join(DIST, base)), ref);
    if (!fs.existsSync(target)) errors.push(`${file}: il file "${ref}" non esiste`);
  }
}
for (const file of ['index.html', 'privacy.html', 'css/style.css', 'site.webmanifest']) {
  checkRefs(file, fs.readFileSync(path.join(DIST, file), 'utf8'), file);
}

/* ---------- risultato ---------- */
if (errors.length) {
  console.error('\nBUILD FERMATA, correggi questi errori:\n - ' + [...new Set(errors)].join('\n - ') + '\n');
  process.exit(1);
}
let size = 0, count = 0;
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { size += fs.statSync(p).size; count++; } } })(DIST);
console.log(`Build OK: ${count} file, ${(size / 1024 / 1024).toFixed(1)} MB in dist/`);
