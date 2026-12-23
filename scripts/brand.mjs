/**
 * Erzeugt alle Logo-Dateien aus der Geometrie in src/lib/zirbel.ts:
 * public/logo/*, Favicons, App-Icons und das Vorschaubild public/og/start.png.
 * Aufruf: npm run brand  (braucht Playwright mit Chromium, z. B. npx playwright install chromium)
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = (...p) => path.join(root, 'public', ...p);
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright fehlt: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

const { Z, logoPath, passt, logoSvg } = await import(pathToFileURL(path.join(root, 'src/lib/zirbel.ts')).href);
const { site } = await import(pathToFileURL(path.join(root, 'src/config/site.ts')).href);

const INK = '#1d1d1f';
const PAPER = '#f5f5f7';
const GREEN = '#24583b'; // CI-Farbe
const GREEN_D = '#63b687'; // CI-Farbe aufgehellt, auf Dunkel
const d = logoPath();

// 1. Vektordateien
mkdirSync(pub('logo'), { recursive: true });
rmSync(pub('logo/zirbelwerk-signet-mono.svg'), { force: true });
rmSync(pub('logo/zirbelwerk-signet-papier.png'), { force: true });
writeFileSync(pub('logo/zirbelwerk-signet.svg'), logoSvg(INK, GREEN));
writeFileSync(pub('logo/zirbelwerk-signet-weiss.svg'), logoSvg('#ffffff', GREEN_D));
const S = Z.h + 40; // quadratische Fläche für Favicons
const fx = -(S - Z.w) / 2, fy = -20;
writeFileSync(
  pub('favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${fx} ${fy} ${S} ${S}"><style>path{fill:${INK}}.g{fill:${GREEN}}@media (prefers-color-scheme:dark){path{fill:${PAPER}}.g{fill:${GREEN_D}}}</style><path d="${d}"/><path class="g" d="${passt}"/></svg>`,
);

// 2. Rastergrafiken
const b = await chromium.launch();
const page = await b.newPage();
const png = async (size, { bg = 'transparent', fill = INK, gruen = GREEN, scale = 0.86 } = {}) => {
  await page.setViewportSize({ width: size, height: size });
  const h = size * scale;
  await page.setContent(
    `<body style="margin:0;width:${size}px;height:${size}px;display:grid;place-items:center;background:${bg}"><svg viewBox="0 0 ${Z.w} ${Z.h}" height="${h}" width="${(h * Z.w) / Z.h}"><path fill="${fill}" d="${d}"/><path fill="${gruen}" d="${passt}"/></svg></body>`,
  );
  return page.screenshot({ omitBackground: bg === 'transparent' });
};
writeFileSync(pub('logo/zirbelwerk-signet.png'), await png(600, { bg: '#ffffff', scale: 0.8 }));
writeFileSync(pub('apple-touch-icon.png'), await png(180, { bg: INK, fill: '#ffffff', gruen: GREEN_D, scale: 0.62 }));
writeFileSync(pub('icon-192.png'), await png(192, { bg: INK, fill: '#ffffff', gruen: GREEN_D, scale: 0.62 }));
writeFileSync(pub('icon-512.png'), await png(512, { bg: INK, fill: '#ffffff', gruen: GREEN_D, scale: 0.62 }));
writeFileSync(pub('icon-maskable-512.png'), await png(512, { bg: INK, fill: '#ffffff', gruen: GREEN_D, scale: 0.5 }));

// favicon.ico mit 16, 32 und 48 px (PNG-Einträge)
const sizes = [16, 32, 48];
const imgs = [];
for (const s of sizes) imgs.push(await png(s, { scale: 0.94 }));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(0, 0);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let off = head.length;
sizes.forEach((s, i) => {
  const e = 6 + i * 16;
  head.writeUInt8(s, e);
  head.writeUInt8(s, e + 1);
  head.writeUInt16LE(1, e + 4);
  head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(imgs[i].length, e + 8);
  head.writeUInt32LE(off, e + 12);
  off += imgs[i].length;
});
writeFileSync(pub('favicon.ico'), Buffer.concat([head, ...imgs]));

// 3. Vorschaubild für geteilte Links (1200 × 630)
const font = readFileSync(path.join(root, 'src/assets/fonts/dm-sans.woff2')).toString('base64');
const v = site.druckvolumen;
await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(`<!doctype html><html lang="de"><meta charset="utf-8"><style>
@font-face { font-family: 'DM Sans'; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 400 700; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; background: #fff; color: ${INK}; font-family: 'DM Sans', sans-serif; display: grid; grid-template-columns: 1fr auto; align-items: center; padding: 72px 110px 72px 88px; position: relative; }
.kick { font-size: 28px; font-weight: 600; color: ${INK}; }
h1 { font-size: 112px; font-weight: 600; letter-spacing: -0.05em; line-height: 0.95; margin: 22px 0 30px; }
h1 i { font-style: normal; color: ${GREEN}; }
p { font-size: 28px; color: #6e6e73; letter-spacing: -0.015em; line-height: 1.3; }
.brand { position: absolute; left: 88px; bottom: 56px; font-size: 30px; font-weight: 600; letter-spacing: -0.035em; }
</style><body>
<div><p class="kick">3D-Druck nach Maß in ${site.stadt}</p><h1>Teile, die<br>passen<i>.</i></h1><p>Gemessen, konstruiert und gedruckt.<br>Einzelstücke und Kleinserien bis ${v.x} × ${v.y} × ${v.z} mm.</p></div>
<svg viewBox="0 0 ${Z.w} ${Z.h}" height="380" width="${(380 * Z.w) / Z.h}"><path fill="${INK}" d="${d}"/><path fill="${GREEN}" d="${passt}"/></svg>
<div class="brand">${site.name}<span style="color:${GREEN}">.</span></div>
</body></html>`);
await page.evaluate(() => document.fonts.ready);
mkdirSync(pub('og'), { recursive: true });
writeFileSync(pub('og/start.png'), await page.screenshot());
await b.close();
console.log('Logo, Favicons, App-Icons und OG-Bild geschrieben.');
