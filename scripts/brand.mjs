/**
 * Erzeugt alle Markendateien aus derselben Geometrie wie das Logo auf der Seite:
 *   public/logo/*.svg und *.png   Signet und Wortmarke, Farbe, Mono, Negativ
 *   public/favicon.svg, favicon.ico, apple-touch-icon.png, icon-*.png, site.webmanifest
 *   public/og/*.png               Vorschaubilder für geteilte Links (1200 × 630)
 *
 * Aufruf: npm run build && npm run brand
 * Braucht Python 3 mit fontTools (Wortmarke als Pfade) und Playwright mit Chromium.
 * Die Dateien liegen im Repository; neu erzeugen nur, wenn sich Logo, Name oder Titel ändern.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { signet, favicon, LOGO } = await import(path.join(root, 'src/lib/zirbel.ts'));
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
const dist = path.join(root, 'dist');
for (const d of ['logo', 'og']) mkdirSync(path.join(pub, d), { recursive: true });

const C = {
  ink: '#1B1D1F',
  paper: '#F4F1EB',
  night: '#131517',
  onNight: '#ECE8E1',
  gold: '#9A7A3E',
  goldNight: '#C2A262',
};
const r2 = (n) => Math.round(n * 100) / 100;

/* ---------- Signet ---------- */
const g = signet();
const box = (() => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of g.pills) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x + p.w); y1 = Math.max(y1, p.y + p.h); }
  for (const v of g.volutes) { x0 = Math.min(x0, v.cx - v.r); x1 = Math.max(x1, v.cx + v.r); }
  return { x: r2(x0), y: r2(y0), w: r2(x1 - x0), h: r2(y1 - y0) };
})();

/** Signet als SVG-Fragment im eigenen Koordinatensystem. mono: eine Farbe, sonst Grün und Gold. */
function signetShapes({ mono = null, detail = true } = {}) {
  let s = '';
  for (const p of g.pills) s += `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${r2(p.h / 2)}" fill="${mono ?? p.fill}"/>`;
  if (detail && !mono) {
    for (const p of g.pills) {
      s += `<rect x="${r2(p.x + 0.9)}" y="${r2(p.y + 0.55)}" width="${r2(Math.max(0, p.w - 1.8))}" height="${r2(p.h * 0.28)}" rx="${r2(p.h * 0.14)}" fill="${p.hl}" opacity=".5"/>`;
    }
  }
  for (const v of g.volutes) {
    s += mono
      ? `<circle cx="${v.cx}" cy="${v.cy}" r="${r2(v.r * 0.71)}" fill="none" stroke="${mono}" stroke-width="${r2(v.r * 0.58)}"/>`
      : `<circle cx="${v.cx}" cy="${v.cy}" r="${v.r}" fill="${LOGO.goldAlt}"/><circle cx="${v.cx}" cy="${v.cy}" r="${r2(v.r * 0.42)}" fill="${LOGO.goldLight}"/>`;
  }
  return s;
}
/** Signet in ein Zielrechteck setzen (Höhe h, linke obere Ecke x, y). */
const placeSignet = (x, y, h, opts) => {
  const k = h / box.h;
  return `<g transform="translate(${r2(x - box.x * k)} ${r2(y - box.y * k)}) scale(${r2(k * 1000) / 1000})">${signetShapes(opts)}</g>`;
};
const svgDoc = (w, h, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r2(w)} ${r2(h)}" width="${r2(w)}" height="${r2(h)}" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;

/* ---------- Wortmarke als Pfade ---------- */
const name = site.name;
const cut = name.toLowerCase().lastIndexOf('werk');
const parts = cut > 0 ? [name.slice(0, cut), name.slice(cut)] : [name];
const wm = JSON.parse(execFileSync('python3', [path.join(root, 'tools/design/wordmark.py'), ...parts], { encoding: 'utf8' }));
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
function querformat(colors, mono) {
  const H = 100;
  const sw = (box.w / box.h) * H;
  const cap = H * 0.36;
  const gap = H * 0.22;
  const k = cap / wm.capHeight;
  const base = H / 2 + cap / 2;
  const w = wordmark(sw + gap, base, cap, colors);
  const top = Math.min(0, base - by1 * k);
  const bottom = Math.max(H, base - by0 * k);
  const body = `<g transform="translate(0 ${r2(-top)})">${placeSignet(0, 0, H, { mono })}${w.body}</g>`;
  return svgDoc(sw + gap + w.w, bottom - top, body, name);
}
function hochformat(colors, mono) {
  const H = 100;
  const sw = (box.w / box.h) * H;
  const cap = H * 0.27;
  const k = cap / wm.capHeight;
  const ww = (bx1 - bx0) * k;
  const W = Math.max(ww, sw);
  const base = H + H * 0.2 + by1 * k;
  const w = wordmark((W - ww) / 2, base, cap, colors);
  const body = placeSignet((W - sw) / 2, 0, H, { mono }) + w.body;
  return svgDoc(W, base - by0 * k, body, name);
}

const logos = {
  'zirbelwerk-signet.svg': svgDoc(box.w * 10, box.h * 10, placeSignet(0, 0, box.h * 10, {}), `${name} Signet`),
  'zirbelwerk-signet-mono.svg': svgDoc(box.w * 10, box.h * 10, placeSignet(0, 0, box.h * 10, { mono: C.ink }), `${name} Signet`),
  'zirbelwerk-signet-weiss.svg': svgDoc(box.w * 10, box.h * 10, placeSignet(0, 0, box.h * 10, { mono: '#FFFFFF' }), `${name} Signet`),
  'zirbelwerk-quer.svg': querformat([C.ink, C.gold]),
  'zirbelwerk-quer-negativ.svg': querformat([C.onNight, C.goldNight]),
  'zirbelwerk-quer-mono.svg': querformat([C.ink], C.ink),
  'zirbelwerk-quer-weiss.svg': querformat(['#FFFFFF'], '#FFFFFF'),
  'zirbelwerk-hoch.svg': hochformat([C.ink, C.gold]),
  'zirbelwerk-hoch-negativ.svg': hochformat([C.onNight, C.goldNight]),
};
for (const [f, svg] of Object.entries(logos)) writeFileSync(path.join(pub, 'logo', f), svg);

/* ---------- Favicon (vereinfacht für 16 bis 48 Pixel) ---------- */
const favRects = favicon()
  .map((p) => `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${r2(Math.min(p.h, p.w) / 2)}" fill="${p.fill}"/>`)
  .join('');
const favSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${favRects}</svg>\n`;
writeFileSync(path.join(pub, 'favicon.svg'), favSvg);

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
      name: `${site.name} · ${site.claimKurz}`,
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

/* ---------- OG-Bilder aus den gebauten Seiten ---------- */
if (!existsSync(dist)) {
  console.error('dist fehlt: erst npm run build, dann npm run brand');
  process.exit(1);
}
const b64 = (f) => readFileSync(path.join(root, f)).toString('base64');
const fonts = `@font-face{font-family:A;src:url(data:font/woff2;base64,${b64('src/assets/fonts/archivo.woff2')}) format('woff2');font-weight:400 800;font-stretch:100% 125%}
@font-face{font-family:M;src:url(data:font/woff2;base64,${b64('src/assets/fonts/martian-mono.woff2')}) format('woff2');font-weight:400 800;font-stretch:87.5% 112.5%}`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

const seiten = readdirSync(dist).filter((f) => f.endsWith('.html'));
seiten.sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a === 'anfrage.html' ? -1 : b === 'anfrage.html' ? 1 : a.localeCompare(b)));
const og = new Map();
for (const f of seiten) {
  const s = readFileSync(path.join(dist, f), 'utf8');
  const m = s.match(/property="og:image" content="[^"]*\/og\/([^".]+)\.png"/);
  const h = s.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  if (!m || !h || og.has(m[1]) || f === '404.html') continue;
  const crumb = s.match(/aria-current="page"[^>]*>([^<]+)</);
  og.set(m[1], { titel: text(h[1]), label: crumb && f !== 'index.html' ? text(crumb[1]) : '3D-Druck · 3D-Scan · CAD' });
}

const ogSignet = placeSignet(0, 0, 470, {});
const wmFoot = (() => {
  const w = wordmark(0, 30, 30, [C.onNight, C.goldNight]);
  return `<svg viewBox="0 ${r2(w.top - 2)} ${r2(w.w)} ${r2(w.bottom - w.top + 4)}" height="${r2(w.bottom - w.top + 4)}">${w.body}</svg>`;
})();
for (const [key, { titel, label }] of og) {
  const html = `<style>${fonts}
  .og{width:1200px;height:630px;position:relative;overflow:hidden;background:${C.night};color:${C.onNight};font-family:A,sans-serif}
  .lines{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 3px,transparent 3px 12px)}
  .glow{position:absolute;right:-160px;top:-120px;width:820px;height:820px;background:radial-gradient(closest-side,rgba(46,139,71,.30),rgba(46,139,71,0))}
  .plate{position:absolute;right:100px;bottom:52px;width:360px;height:14px;border-radius:7px;background:#2A2E31}
  .sig{position:absolute;right:120px;top:66px;width:${r2((box.w / box.h) * 470)}px;height:470px;filter:drop-shadow(0 24px 40px rgba(0,0,0,.45))}
  .txt{position:absolute;left:80px;top:70px;bottom:64px;width:660px;display:flex;flex-direction:column}
  .eb{font-family:M;font-size:21px;letter-spacing:.08em;text-transform:uppercase;color:${C.goldNight};display:flex;align-items:center;gap:14px}
  .eb i{display:inline-block;width:20px;height:9px;border-radius:5px;background:#2E8B47}.eb i+i{background:#D9A93A;margin-left:-8px}
  h1{font-weight:800;font-stretch:125%;font-size:80px;line-height:1.02;letter-spacing:-.02em;margin:auto 0;max-height:330px;overflow:hidden;text-wrap:balance}
  .ft{display:flex;align-items:center;justify-content:space-between;font-family:M;font-size:21px;color:#B9BDC0;letter-spacing:.04em}
  </style>
  <div class="og"><div class="lines"></div><div class="glow"></div><div class="plate"></div>
  <svg class="sig" viewBox="0 0 ${r2((box.w / box.h) * 470)} 470">${ogSignet}</svg>
  <div class="txt"><div class="eb"><i></i><i></i>${esc(label)}</div><h1>${esc(titel)}</h1>
  <div class="ft">${wmFoot}<span>${site.domain}</span></div></div></div>
  <script>const h=document.querySelector('h1');let s=80;while(h.scrollHeight>h.clientHeight+2&&s>44){s-=2;h.style.fontSize=s+'px'}</script>`;
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(`<!doctype html><html lang="de"><head><meta charset="utf-8"><style>html,body{margin:0}</style></head><body>${html}</body></html>`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(50);
  const buf = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await savePng(path.join(pub, 'og', `${key}.png`), buf);
  console.log(`og/${key}.png  ${titel}`);
}
await browser.close();
console.log(`Logo, Icons und ${og.size} OG-Bilder geschrieben.`);
