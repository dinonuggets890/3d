/**
 * Listet alle offenen Platzhalter und schreibt docs/platzhalter.md.
 * Quelle sind die gebauten Seiten (sichtbare [TODO], [PREIS], [BEISPIEL]) und die
 * offenen Felder in den Inhalten (inhalte/*.json, im Editor unter Allgemein und Rechtliche Angaben).
 * Aufruf: npm run build && npm run placeholders
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
if (!existsSync(dist)) {
  console.error('dist fehlt: erst npm run build, dann npm run placeholders');
  process.exit(1);
}
const { site } = await import(pathToFileURL(path.join(root, 'src/config/site.ts')).href);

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

// 2. Offene Felder in der Konfiguration
const offen = (obj, prefix) =>
  Object.entries(obj)
    .filter(([, v]) => v === null)
    .map(([k]) => `${prefix}.${k}`);
const konfig = [
  ...offen(site, 'site'),
];
const hinweis = {
  'site.telefon': 'Editor → Allgemein → Telefon. Erscheint dann im Footer, im Impressum und in den Strukturdaten',
  'site.adresse': 'Editor → Allgemein → Anschrift. Pflicht im Impressum (§ 5 DDG), auch für die Strukturdaten',
  'site.ustId': 'Editor → Rechtliche Angaben. Nur falls vorhanden',
  'site.wirtschaftsId': 'Editor → Rechtliche Angaben. Nur falls vorhanden',
};

// 3. Punkte, die sich nicht automatisch finden lassen
const pruefen = [
  'Impressum und Datenschutzerklärung vor dem Livegang prüfen lassen (Stand und Formulierungen).',
  'Strato: Auftragsverarbeitungsvertrag im Kundenbereich abschließen, Speicherdauer der Server-Logs nachsehen.',
  'Postfach info@zirbelwerk.de bei Strato anlegen; das Formular sendet von dieser Adresse an diese Adresse.',
  'Materialliste und Richtwerte im Editor unter Material mit dem eigenen Sortiment abgleichen.',
  'Druckvolumen im Editor unter Allgemein bestätigen.',
  'Bewertungen erst einschalten, wenn echte vorliegen; Hinweis zur Echtheit muss stimmen (§ 5b Abs. 3 UWG).',
];

const md = `# Offene Platzhalter

Automatisch erzeugt mit \`npm run placeholders\` am ${new Date().toISOString().slice(0, 10)}.
Platzhalter erscheinen auf der Seite als markierte Felder, solange im Editor unter Allgemein „Offene Platzhalter markieren“ an ist.
Vor dem Livegang: alle Punkte erledigen, dann den Schalter ausschalten.

## Offene Angaben (Editor oder inhalte/*.json)

${konfig.length ? konfig.map((k) => `- [ ] \`${k}\`${hinweis[k] ? `: ${hinweis[k]}` : ''}`).join('\n') : 'Alle Felder ausgefüllt.'}

## Von Hand prüfen

${pruefen.map((p) => `- [ ] ${p}`).join('\n')}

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
