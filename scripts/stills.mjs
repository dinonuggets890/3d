/**
 * Rendert die Standbilder unter public/stills/ aus dem echten 3D-Film.
 * Sie erscheinen ohne JavaScript, ohne WebGL und als Vorschaubilder in Menü und Leistungsliste.
 * Aufruf: npm run build && npm run stills (danach noch einmal bauen). Braucht Playwright mit Chromium.
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import sharp from 'sharp';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { console.error('Playwright fehlt: npm i -D playwright && npx playwright install chromium'); process.exit(1); }

const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const srv = createServer(async (req, res) => {
  const pfad = decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html');
  try { const d = await readFile(`dist${pfad}`); res.writeHead(200, { 'content-type': TYP[extname(pfad)] ?? 'application/octet-stream' }).end(d); } catch { res.writeHead(404).end(); }
}).listen(0);
const URL = `http://localhost:${srv.address().port}/`;
const ZEITEN = [0, 1.1, 2.0, 3.25, 4.15, 5.3];
const TEILE = { ersatzteil: 0.1, scan: 0.3, cad: 0.25, serie: 0.2, vorrichtung: 0, mehrfarb: 0.3 };
/** Für Geräte ohne Grafikchip: Datei, Teil, Drehung, Ansicht, Farbe */
const ERSATZ = [['zahnrad', 'zahnrad', 0.1, 'druck'], ['bruch', 'bruch', 0.1, 'druck', '#A9B0AC'], ['cad-druck', 'cad', 0.25, 'druck', '#6B7571'], ['scan-druck', 'scan', 0.3, 'druck']];
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
await mkdir('public/stills', { recursive: true });

const seite = async (b, w, h) => {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' });
  await p.goto(`${URL}#gl`);
  return p;
};

async function film(b, w, h, breite, endung) {
  const p = await seite(b, w, h);
  await p.waitForSelector('.film.gl-an', { timeout: 60000 });
  for (let i = 0; i < ZEITEN.length; i++) {
    const d = await p.evaluate((t) => { const f = document.querySelector('.film'); f.dispatchEvent(new CustomEvent('film:still', { detail: t })); return f.querySelector('canvas').toDataURL('image/png'); }, ZEITEN[i]);
    await sharp(Buffer.from(d.split(',')[1], 'base64')).resize(breite).webp({ quality: 80, alphaQuality: 90 }).toFile(`public/stills/film-${i}${endung}.webp`);
  }
}
async function teile(b) {
  const p = await seite(b, 1440, 900);
  await p.evaluate(() => { document.querySelector('.lst').scrollIntoView(); const c = document.querySelector('.lst .buehne'); c.style.cssText += ';position:fixed;inset:0;width:600px;height:600px;z-index:99'; });
  await p.waitForSelector('.lst .gl-an', { timeout: 60000 });
  await p.waitForTimeout(800);
  for (const [datei, ...detail] of [...Object.entries(TEILE).map(([n, w]) => [n, n, w]), ...ERSATZ]) {
    const d = await p.evaluate((detail) => { const f = document.querySelector('.lst [data-island="show"]'); f.dispatchEvent(new CustomEvent('show:still', { detail })); return f.querySelector('canvas').toDataURL('image/png'); }, detail);
    await sharp(Buffer.from(d.split(',')[1], 'base64')).resize(640).webp({ quality: 82, alphaQuality: 90 }).toFile(`public/stills/${datei}.webp`);
  }
}
try {
  const b = await pw.chromium.launch({ args });
  await Promise.all([film(b, 1600, 1000, 1600, ''), film(b, 460, 920, 900, '-hoch'), teile(b)]);
  await b.close();
  console.log('Standbilder fertig.');
} finally { srv.close(); srv.closeAllConnections(); }
