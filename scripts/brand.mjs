/**
 * Erzeugt alle Markendateien aus derselben Geometrie wie das Logo auf der Seite:
 *   public/logo/*.svg und *.png   Signet und Wortmarke, Farbe, Mono, Negativ
 *   public/favicon.svg, favicon.ico, apple-touch-icon.png, icon-*.png, site.webmanifest
 *   public/og/start.png           Vorschaubild für geteilte Links (1200 × 630)
 *
 * Aufruf: npm run brand
 * Braucht Python 3 mit fontTools (Wortmarke als Pfade) und Playwright mit Chromium.
 * Die Dateien liegen im Repository; neu erzeugen nur, wenn sich Logo, Name oder Titel ändern.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { HAUPT, rad, eingriff, loecher } from '../src/lib/zahnrad.ts';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { MARKE, MARKE_BOX: box, MARKE_FARBE } = await import(path.join(root, 'src/lib/marke.ts'));
const { site } = await import(path.join(root, 'src/config/site.ts'));

let chromium, sharp;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright fehlt. Einmalig: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}
try {
  sharp = require('sharp');
} catch {
  sharp = null;
}

const pub = path.join(root, 'public');
for (const d of ['logo', 'og']) mkdirSync(path.join(pub, d), { recursive: true });

const C = {
  ink: MARKE_FARBE.hell,
  paper: '#ECEFEB',
  night: '#0B1F18',
  onNight: MARKE_FARBE.dunkel,
  teil: MARKE_FARBE.teil,
};
const r2 = (n) => Math.round(n * 100) / 100;

/* ---------- Signet ---------- */
/** farbe: Farbe der Schichten, teil: Farbe des Ersatzteils (gleich = einfarbig) */
const signetShapes = ({ farbe = C.ink, teil = C.teil } = {}) => MARKE.map((m) => `<path fill="${m.teil ? teil : farbe}" d="${m.d}"/>`).join('');
/** Signet in ein Zielrechteck setzen (Höhe h, linke obere Ecke x, y). */
const placeSignet = (x, y, h, opts) => {
  const k = h / box.h;
  return `<g transform="translate(${r2(x - box.x * k)} ${r2(y - box.y * k)}) scale(${r2(k * 1000) / 1000})">${signetShapes(opts)}</g>`;
};
const svgDoc = (w, h, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r2(w)} ${r2(h)}" width="${r2(w)}" height="${r2(h)}" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;

/* ---------- Wortmarke als Pfade ---------- */
const name = site.name;
const wm = JSON.parse(execFileSync('python3', [path.join(root, 'tools/design/wordmark.py'), name], { encoding: 'utf8' }));
const [bx0, by0, bx1, by1] = wm.bbox;

/** Wortmarke mit Höhe der Großbuchstaben cap, Grundlinie bei y, links bei x. Liefert Fragment und Breite. */
function wordmark(x, y, cap, colors) {
  const k = cap / wm.capHeight;
  const body = wm.parts
    .map((p, i) => `<path fill="${colors[Math.min(i, colors.length - 1)]}" transform="translate(${r2(x - bx0 * k)} ${r2(y)}) scale(${r2(k * 100000) / 100000} ${-r2(k * 100000) / 100000})" d="${p.d}"/>`)
    .join('');
  return { body, w: (bx1 - bx0) * k, top: y - by1 * k, bottom: y - by0 * k };
}

/* ---------- Logo-Dateien ---------- */
const HELL = { farbe: C.ink }, NEG = { farbe: C.onNight }, MONO = { farbe: C.ink, teil: C.ink }, WEISS = { farbe: '#FFFFFF', teil: '#FFFFFF' };
function querformat(f) {
  const H = 100, sw = (box.w / box.h) * H, cap = H * 0.47;
  const w = wordmark(sw + H * 0.27, H / 2 + cap / 2, cap, [f.farbe]);
  return svgDoc(sw + H * 0.27 + w.w, H, placeSignet(0, 0, H, f) + w.body, name);
}
function hochformat(f) {
  const H = 100, sw = (box.w / box.h) * H, cap = H * 0.24, k = cap / wm.capHeight;
  const ww = (bx1 - bx0) * k, W = Math.max(ww, sw), base = H * 1.2 + by1 * k;
  const w = wordmark((W - ww) / 2, base, cap, [f.farbe]);
  return svgDoc(W, Math.max(w.bottom, base) + 1, placeSignet((W - sw) / 2, 0, H, f) + w.body, name);
}
const signetDoc = (f) => svgDoc(box.w * 10, box.h * 10, placeSignet(0, 0, box.h * 10, f), `${name} Signet`);
const logos = {
  'zirbelwerk-signet.svg': signetDoc(HELL),
  'zirbelwerk-signet-negativ.svg': signetDoc(NEG),
  'zirbelwerk-signet-mono.svg': signetDoc(MONO),
  'zirbelwerk-signet-weiss.svg': signetDoc(WEISS),
  'zirbelwerk-quer.svg': querformat(HELL),
  'zirbelwerk-quer-negativ.svg': querformat(NEG),
  'zirbelwerk-quer-mono.svg': querformat(MONO),
  'zirbelwerk-quer-weiss.svg': querformat(WEISS),
  'zirbelwerk-hoch.svg': hochformat(HELL),
  'zirbelwerk-hoch-negativ.svg': hochformat(NEG),
};
for (const [f, svg] of Object.entries(logos)) writeFileSync(path.join(pub, 'logo', f), svg);

/* ---------- Favicon: folgt hellem und dunklem Browser ---------- */
const fav = (stil) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-0.5 0 100 100">${stil}${MARKE.map((m) => `<path class="${m.teil ? 't' : 'm'}" d="${m.d}"/>`).join('')}</svg>\n`;
writeFileSync(path.join(pub, 'favicon.svg'), fav(`<style>.m{fill:${C.ink}}.t{fill:${C.teil}}@media(prefers-color-scheme:dark){.m{fill:${C.onNight}}}</style>`));
// Die ICO-Datei kann nicht umschalten: Signet auf heller Kachel, damit es überall lesbar bleibt
const favSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -12 124 124"><rect x="-14" y="-12" width="124" height="124" rx="26" fill="${C.paper}"/>${signetShapes(HELL)}</svg>`;

/* ---------- Rastern mit Chromium ---------- */
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });

async function render(html, w, h, { transparent = false } = {}) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:transparent}</style></head><body>${html}</body></html>`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot({ type: 'png', omitBackground: transparent, clip: { x: 0, y: 0, width: w, height: h } });
}
const squeeze = async (buf, { palette = true } = {}) =>
  sharp ? sharp(buf).png({ compressionLevel: 9, effort: 10, palette, quality: 92 }).toBuffer() : buf;
async function savePng(file, buf, opts) {
  const out = await squeeze(buf, opts);
  writeFileSync(file, out);
  return out;
}
const fill = (svg, w, h, bg = 'transparent', pad = 0) =>
  `<div style="width:${w}px;height:${h}px;background:${bg};display:grid;place-items:center;box-sizing:border-box;padding:${pad}px">${svg.replace('<svg ', '<svg style="width:100%;height:100%;display:block" ')}</div>`;

// Signet als PNG für Strukturdaten und Profilbilder, Querformat für Dokumente
const signetSvg = logos['zirbelwerk-signet.svg'];
await savePng(path.join(pub, 'logo', 'zirbelwerk-signet.png'), await render(fill(signetSvg, 512, 512, 'transparent', 40), 512, 512, { transparent: true }));
await savePng(path.join(pub, 'logo', 'zirbelwerk-signet-papier.png'), await render(fill(signetSvg, 1024, 1024, C.paper, 150), 1024, 1024));
{
  const q = logos['zirbelwerk-quer.svg'];
  const [, vw, vh] = q.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number);
  const W = 2000, Hh = Math.round((2000 * vh) / vw);
  await savePng(path.join(pub, 'logo', 'zirbelwerk-quer.png'), await render(fill(q, W, Hh), W, Hh, { transparent: true }));
}

// App- und Touch-Icons: Signet auf Papierweiß, maskierbare Variante mit Sicherheitszone
const icon = (size, pad) => render(fill(signetSvg, size, size, C.paper, pad), size, size);
await savePng(path.join(pub, 'apple-touch-icon.png'), await icon(180, 26));
await savePng(path.join(pub, 'icon-192.png'), await icon(192, 26));
await savePng(path.join(pub, 'icon-512.png'), await icon(512, 70));
await savePng(path.join(pub, 'icon-maskable-512.png'), await icon(512, 120));

// favicon.ico mit 16, 32 und 48 Pixeln (PNG-Einträge)
const icoSizes = [16, 32, 48];
const icoPngs = [];
for (const s of icoSizes) icoPngs.push(await squeeze(await render(fill(favSvg, s, s), s, s, { transparent: true }), { palette: false }));
{
  const head = Buffer.alloc(6 + 16 * icoSizes.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(icoSizes.length, 4);
  let off = head.length;
  icoSizes.forEach((s, i) => {
    const e = 6 + i * 16;
    head.writeUInt8(s, e);
    head.writeUInt8(s, e + 1);
    head.writeUInt8(0, e + 2);
    head.writeUInt8(0, e + 3);
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(icoPngs[i].length, e + 8);
    head.writeUInt32LE(off, e + 12);
    off += icoPngs[i].length;
  });
  writeFileSync(path.join(pub, 'favicon.ico'), Buffer.concat([head, ...icoPngs]));
}

writeFileSync(
  path.join(pub, 'site.webmanifest'),
  JSON.stringify(
    {
      name: site.name,
      short_name: site.name,
      description: site.beschreibung,
      lang: 'de',
      start_url: './',
      display: 'browser',
      background_color: C.paper,
      theme_color: C.paper,
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  ) + '\n',
);

/* ---------- Vorschaubild für geteilte Links ---------- */
const b64 = (f) => readFileSync(path.join(root, f)).toString('base64');
const fonts = `@font-face{font-family:M;src:url(data:font/woff2;base64,${b64('src/assets/fonts/zirbelwerk-sans.woff2')}) format('woff2');font-weight:200 900}`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const titel = JSON.parse(readFileSync(path.join(root, 'inhalte/start.json'), 'utf8')).titel.replace(/\{stadt\}/g, site.stadt).replace(/\{name\}/g, site.name);
{
  const dunkel = false, key = 'start';
  const { z, bohrung, loch } = HAUPT, a = eingriff(z, 10, -104), b = eingriff(z, 24, -5);
  const zahn = (d, f, t = '') => `<path d="${d}" fill="${f}" stroke="${f}" stroke-width="7" stroke-linejoin="round" fill-rule="evenodd" transform="${t}"/>`;
  const raeder = `<svg class="film" viewBox="-960 -340 1300 682.5">${zahn(rad(10, 30, loecher(5, 82, 22)), '#CBD4CD', `translate(${a.x} ${a.y}) rotate(${a.dreh})`)}${zahn(rad(24, 46, loecher(6, 205, 62)), '#124132', `translate(${b.x} ${b.y}) rotate(${b.dreh})`)}${zahn(rad(z, bohrung, loch), '#FF5A1F')}<circle r="26" fill="#0B1713"/></svg>`;
  const html = `<style>${fonts}
  .og{width:1200px;height:630px;position:relative;overflow:hidden;background:${dunkel ? C.night : C.paper};color:${dunkel ? C.onNight : C.ink};font-family:M,sans-serif}
  .film{position:absolute;inset:0;width:100%;height:100%}
  h1{position:absolute;left:64px;top:60px;width:520px;margin:0;font-weight:640;font-size:92px;line-height:.98;letter-spacing:-.055em;max-height:400px;text-wrap:balance}
  .logo{position:absolute;left:64px;bottom:56px;height:72px}
  </style>
  <div class="og">${raeder}
  <h1>${esc(titel)}</h1>${logos[dunkel ? 'zirbelwerk-quer-negativ.svg' : 'zirbelwerk-quer.svg'].replace('<svg ', '<svg class="logo" ').replace(/ width="[^"]*" height="[^"]*" role/, ' role')}</div>`;
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(`<!doctype html><html lang="de"><head><meta charset="utf-8"><style>html,body{margin:0}</style></head><body>${html}</body></html>`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    const h = document.querySelector('h1');
    for (let s = 92; (h.scrollHeight > 402 || h.scrollWidth > h.clientWidth) && s > 44; s -= 2) h.style.fontSize = `${s - 2}px`;
  });
  const buf = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await savePng(path.join(pub, 'og', `${key}.png`), buf);
  console.log(`og/${key}.png  ${titel}`);
}
await browser.close();
console.log(`Logo, Icons und Vorschaubild geschrieben.`);
