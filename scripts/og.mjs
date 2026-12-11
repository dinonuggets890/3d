/**
 * Erzeugt das Vorschaubild für geteilte Links: public/og/start.png (1200 × 630).
 * Rendert eine kleine HTML-Seite mit Signet, Schrift und Claim per Playwright.
 * Aufruf: npm run og  (braucht Playwright mit Chromium, z. B. npx playwright install chromium)
 */
import { readFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright fehlt: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

const { signet } = await import(path.join(root, 'src/lib/zirbel.ts'));
const { site } = await import(path.join(root, 'src/config/site.ts'));

const font = readFileSync(path.join(root, 'src/assets/fonts/dm-sans.woff2')).toString('base64');
const g = signet();
const svg = `<svg viewBox="12.4 1.2 39.2 61.8" width="235" height="370">${g.pills
  .map((p) => `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${p.h / 2}" fill="${p.kind === 'cone' ? '#2e8b47' : '#d9a93a'}" opacity="${p.kind === 'cone' && p.layer % 2 ? 0.82 : 1}"/>`)
  .join('')}${g.volutes.map((v) => `<circle cx="${v.cx}" cy="${v.cy}" r="${v.r}" fill="#d9a93a"/>`).join('')}</svg>`;
const v = site.druckvolumen;

const html = `<!doctype html><html lang="de"><meta charset="utf-8"><style>
@font-face { font-family: 'DM Sans'; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 400 700; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; background: #fff; color: #1d1d1f; font-family: 'DM Sans', sans-serif; display: grid; grid-template-columns: 1fr auto; align-items: center; padding: 72px 96px 72px 88px; }
.kick { font-size: 26px; font-weight: 500; color: #6e6e73; letter-spacing: -0.01em; }
.kick b { color: #2e8b47; font-weight: 600; margin-right: 10px; }
h1 { font-size: 112px; font-weight: 600; letter-spacing: -0.05em; line-height: 0.95; margin: 22px 0 30px; }
h1 i { font-style: normal; color: #2e8b47; }
p { font-size: 28px; color: #6e6e73; letter-spacing: -0.015em; line-height: 1.3; }
.brand { position: absolute; left: 88px; bottom: 56px; font-size: 30px; font-weight: 600; letter-spacing: -0.035em; }
</style><body>
<div><p class="kick"><b>/</b>3D-Druck in ${site.stadt}</p><h1>Teile, die<br>passen<i>.</i></h1><p>Ersatzteile, 3D-Scan, Konstruktion, Kleinserien<br>und Prototypen. Bis ${v.x} × ${v.y} × ${v.z} mm.</p></div>
${svg}
<div class="brand">${site.name}<span style="color:#2e8b47">.</span></div>
</body></html>`;

const out = path.join(root, 'public/og/start.png');
mkdirSync(path.dirname(out), { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: out });
await b.close();
console.log('public/og/start.png geschrieben.');
