/**
 * Listet alle offenen Platzhalter und schreibt docs/platzhalter.md.
 * Quellen: die gebauten Seiten (sichtbare Platzhalter), die Texte in src (dort auch die ausgeblendeten)
 * und die offenen Felder (null) in src/config/site.ts und src/config/preise.ts.
 * Aufruf: npm run build && npm run placeholders
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
if (!existsSync(dist)) {
  console.error('dist fehlt: erst npm run build, dann npm run placeholders');
  process.exit(1);
}
const { site } = await import(path.join(root, 'src/config/site.ts'));
const preiseMod = await import(path.join(root, 'src/config/preise.ts'));

const text = (h) =>
  h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

// 1. Sichtbare Platzhalter je Seite
const seiten = readdirSync(dist).filter((f) => f.endsWith('.html')).sort();
const fund = new Map(); // Text -> Set(Seiten)
for (const f of seiten) {
  const html = readFileSync(path.join(dist, f), 'utf8')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '');
  const url = f === 'index.html' ? '/' : `/${f.replace(/\.html$/, '')}`;
  const marks = [...html.matchAll(/<mark class="ph"[^>]*>([\s\S]*?)<\/mark>/g)].map((m) => text(m[1]));
  const rest = html.replace(/<mark class="ph"[^>]*>[\s\S]*?<\/mark>/g, '');
  const roh = [...text(rest).matchAll(/\[(?:TODO|PREIS|BEISPIEL)[^\]]*\]/g)].map((m) => m[0]);
  for (const t of [...marks, ...roh]) {
    if (!fund.has(t)) fund.set(t, new Set());
    fund.get(t).add(url);
  }
}
const alle = seiten.length;
const zeilen = [...fund.entries()]
  .map(([t, s]) => ({ t, s: [...s].sort(), art: (t.match(/^\[(TODO|PREIS|BEISPIEL)/) || [, 'TODO'])[1] }))
  .sort((a, b) => a.art.localeCompare(b.art) || b.s.length - a.s.length || a.t.localeCompare(b.t));

// 1b. Platzhalter in den Quelltexten, auch wenn sie auf der Seite ausgeblendet sind
const dateien = ['src/content', 'src/config', 'src/pages', 'src/components'].flatMap((d) =>
  readdirSync(path.join(root, d), { recursive: true }).map((f) => path.join(d, String(f))).filter((f) => /\.(md|json|ts|astro)$/.test(f)),
);
const quelle = new Map();
for (const f of dateien.sort()) {
  const roh = readFileSync(path.join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const hier = [...roh.matchAll(/\[(?:TODO [^\]]*|PREIS|BEISPIEL)\]/g)].map((m) => m[0]).concat([...roh.matchAll(/<Ph(?: art="(\w+)")?>([^<]*)<\/Ph>/g)].map((m) => `[${m[1] ?? 'TODO'}${m[2] ? ` ${m[2]}` : ''}]`));
  if (!hier.length) continue;
  const n = new Map();
  hier.forEach((t) => n.set(t, (n.get(t) ?? 0) + 1));
  quelle.set(f, [...n].map(([t, k]) => (k > 1 ? `${t} (${k}×)` : t)));
}

// 2. Offene Felder in der Konfiguration
const offen = (obj, prefix) =>
  Object.entries(obj)
    .filter(([, v]) => v === null)
    .map(([k]) => `${prefix}.${k}`);
const konfig = [
  ...offen(site, 'site'),
  ...Object.entries(preiseMod.preise ?? {})
    .filter(([, v]) => v && v.ab === null)
    .map(([k, v]) => `preise (${v.id ?? k}): ab`),
  ...(preiseMod.lieferzeit === null ? ['lieferzeit'] : []),
];
const hinweis = {
  'site.telefon': 'Telefonnummer, erscheint in Kopfzeile, Footer, Impressum und Anfrage',
  'site.adresse': 'Postanschrift: Pflicht im Impressum (§ 5 DDG), auch für Strukturdaten',
  'site.geo': 'Koordinaten für die Strukturdaten, optional',
  'site.erreichbarkeit': 'z. B. „Mo bis Fr, Termine nach Vereinbarung“',
  'site.uebergabe': 'Wie kommt das Teil zu Ihnen: persönlich in Augsburg, Versand oder beides',
  'site.makerworld': 'Link zum MakerWorld-Profil',
  'site.umami': 'nur falls selbst gehostete Reichweitenmessung gewünscht, sonst leer lassen',
  'site.ustId': 'nur falls vorhanden',
  'site.wirtschaftsId': 'nur falls vorhanden',
};

// 3. Punkte, die sich nicht automatisch finden lassen
const pruefen = [
  'Impressum und Datenschutzerklärung vor dem Livegang prüfen lassen (Stand und Formulierungen).',
  'Strato: Auftragsverarbeitungsvertrag im Kundenbereich abschließen, Speicherdauer der Server-Logs nachsehen.',
  'Postfach info@zirbelwerk.de bei Strato anlegen; das Formular sendet von dieser Adresse an diese Adresse.',
  'Einzugsgebiet: Lage der Stadtteile und Orte auf der schematischen Karte (Über mich) prüfen.',
  'Bambu Lab P3C: Bauhöhe nachtragen.',
  'Fotos: Porträt in der Werkstatt und echte Teile statt der Platzhalterflächen.',
  'Ist die erste Einschätzung kostenlos? Danach Text auf „Ersatzteile nachbauen“ anpassen.',
  'CAD-Dateiformate, die Sie liefern, und ob Kunden die Datei bekommen.',
  'Referenzen: erst echte, freigegebene Projekte in src/content/projekte eintragen, dann site.flags.referenzen einschalten.',
];

const md = `# Offene Platzhalter

Automatisch erzeugt mit \`npm run placeholders\` am ${new Date().toISOString().slice(0, 10)}.
Normale Seiten zeigen keine Platzhalter, der Satz bleibt ohne sie stehen. Impressum und Datenschutz zeigen sie weiter.
Zum Durchgehen \`site.flags.platzhalterSichtbar\` einschalten, dann erscheinen alle als markierte Felder.

## Zentrale Angaben (src/config)

${konfig.length ? konfig.map((k) => `- [ ] \`${k}\`${hinweis[k] ? `: ${hinweis[k]}` : ''}`).join('\n') : 'Alle Felder ausgefüllt.'}

## Von Hand prüfen

${pruefen.map((p) => `- [ ] ${p}`).join('\n')}

## In den Texten

Bei [BEISPIEL] steht ein Vorschlag im Text. Bitte bestätigen oder streichen, dann die Markierung entfernen.

${[...quelle].map(([f, l]) => `- \`${f}\`: ${l.join(', ')}`).join('\n')}

## Sichtbar auf der Website (${zeilen.length})

| Art | Platzhalter | Seiten |
| --- | --- | --- |
${zeilen
  .map(({ t, s, art }) => `| ${art} | ${t.replace(/\|/g, '\\|')} | ${s.length === alle ? 'alle Seiten' : s.length > 6 ? `${s.length} Seiten` : s.join(', ')} |`)
  .join('\n')}
`;
mkdirSync(path.join(root, 'docs'), { recursive: true });
writeFileSync(path.join(root, 'docs/platzhalter.md'), md);
console.log(`docs/platzhalter.md: ${konfig.length} offene Felder, ${zeilen.length} sichtbare Platzhalter.`);
