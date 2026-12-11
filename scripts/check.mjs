/**
 * Prüft den gebauten Stand in dist/: genau eine h1, Titel und Beschreibung in der Länge,
 * Canonical und OG-Bild, gültiges JSON-LD, interne Links und Bilder ohne tote Ziele.
 * Aufruf: npm run build && npm run check
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const base = (process.env.ASTRO_BASE || '').replace(/\/$/, '');
const fehler = [];
const warn = [];
const seiten = readdirSync(dist).filter((f) => f.endsWith('.html'));

const ziel = (href, mitBasis = true) => {
  let p = href.split('#')[0].split('?')[0];
  if (mitBasis && base && (p === base || p.startsWith(`${base}/`))) p = p.slice(base.length) || '/';
  if (p === '' || p === '/') return 'index.html';
  p = p.replace(/^\//, '');
  if (existsSync(path.join(dist, p)) && statSync(path.join(dist, p)).isFile()) return p;
  if (existsSync(path.join(dist, `${p}.html`))) return `${p}.html`;
  return null;
};

for (const f of seiten) {
  const s = readFileSync(path.join(dist, f), 'utf8');
  const wo = `/${f.replace(/(index)?\.html$/, '')}`;
  const h1 = (s.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) fehler.push(`${wo}: ${h1} h1-Überschriften`);
  const title = (s.match(/<title>([^<]*)<\/title>/) || [])[1] ?? '';
  if (!title || title.length > 60) fehler.push(`${wo}: Titel fehlt oder zu lang (${title.length})`);
  const desc = (s.match(/<meta name="description" content="([^"]*)"/) || [])[1] ?? '';
  if (!desc || desc.length > 155) fehler.push(`${wo}: Beschreibung fehlt oder zu lang (${desc.length})`);
  if (f !== '404.html' && !/<link rel="canonical" href="https:\/\/[^"]+"/.test(s)) fehler.push(`${wo}: Canonical fehlt`);
  const og = (s.match(/property="og:image" content="[^"]*?(\/og\/[^"]+)"/) || [])[1];
  if (!og || !existsSync(path.join(dist, og))) fehler.push(`${wo}: OG-Bild fehlt (${og})`);
  if (!/<html lang="de"/.test(s)) fehler.push(`${wo}: lang fehlt`);

  for (const m of s.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]);
      const knoten = j['@graph'] || [j];
      if (j['@context'] !== 'https://schema.org') fehler.push(`${wo}: JSON-LD ohne schema.org-Kontext`);
      for (const k of knoten) {
        if (!k['@type']) fehler.push(`${wo}: JSON-LD-Knoten ohne @type`);
        if (k['@type'] === 'FAQPage' && !(k.mainEntity || []).length) warn.push(`${wo}: FAQPage ohne fertige Antworten`);
        if (k['@type'] === 'BreadcrumbList' && !(k.itemListElement || []).every((x, i) => x.position === i + 1 && x.item)) fehler.push(`${wo}: BreadcrumbList unvollständig`);
        if (k['@type'] === 'ProfessionalService' && (!k.name || !k.address)) fehler.push(`${wo}: Betrieb ohne Name oder Adresse`);
        if (JSON.stringify(k).includes('[TODO')) fehler.push(`${wo}: Platzhalter in Strukturdaten (${k['@type']})`);
      }
    } catch (e) {
      fehler.push(`${wo}: JSON-LD nicht lesbar (${e.message})`);
    }
  }

  for (const m of s.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const href = m[1];
    if (/^(https?:|mailto:|tel:|#|data:|javascript:)/.test(href)) continue;
    if (href.includes('/api/')) continue;
    if (!ziel(href)) fehler.push(`${wo}: totes Ziel ${href}`);
  }
}

for (const f of ['robots.txt', 'sitemap.xml', 'favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'site.webmanifest', 'logo/zirbelwerk-signet.png']) {
  if (!existsSync(path.join(dist, f))) fehler.push(`Datei fehlt: ${f}`);
}
const sitemap = existsSync(path.join(dist, 'sitemap.xml')) ? readFileSync(path.join(dist, 'sitemap.xml'), 'utf8') : '';
for (const m of sitemap.matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g)) if (!ziel(m[1], false)) fehler.push(`Sitemap: ${m[1]} existiert nicht`);

console.log(`${seiten.length} Seiten geprüft.`);
for (const w of warn) console.log(`Hinweis: ${w}`);
if (fehler.length) {
  for (const x of fehler) console.log(`Fehler: ${x}`);
  process.exit(1);
}
console.log('Keine Fehler.');
