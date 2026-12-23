/**
 * Alle Inhalte der Seite aus inhalte/*.json, in eine feste Form gebracht.
 * Die Dateien pflegt der Editor (npm run editor); von Hand geht es genauso.
 */
import { site } from '../config/site';
import allgemeinJ from '../../inhalte/allgemein.json' with { type: 'json' };
import bereicheJ from '../../inhalte/bereiche.json' with { type: 'json' };
import startJ from '../../inhalte/start.json' with { type: 'json' };
import leistungenJ from '../../inhalte/leistungen.json' with { type: 'json' };
import ablaufJ from '../../inhalte/ablauf.json' with { type: 'json' };
import materialJ from '../../inhalte/material.json' with { type: 'json' };
import projekteJ from '../../inhalte/projekte.json' with { type: 'json' };
import stimmenJ from '../../inhalte/stimmen.json' with { type: 'json' };
import ueberJ from '../../inhalte/ueber.json' with { type: 'json' };
import faqJ from '../../inhalte/faq.json' with { type: 'json' };
import anfrageJ from '../../inhalte/anfrage.json' with { type: 'json' };
import rechtJ from '../../inhalte/rechtliches.json' with { type: 'json' };

const str = (s: unknown) => (typeof s === 'string' ? s.trim() : '');
const an = (x: { aktiv?: boolean }) => x.aktiv !== false;

export const allgemein = allgemeinJ;
export const start = startJ;
export const leistungen = { ...leistungenJ, kacheln: leistungenJ.kacheln.filter(an) };
export const ablauf = {
  ...ablaufJ,
  schritte: (ablaufJ.schritte as { titel: string; text: string; aktiv?: boolean }[]).filter((s) => an(s) && str(s.titel)),
};
export const material = materialJ;
export const ueber = ueberJ;
export const anfrage = anfrageJ;
export const recht = rechtJ;

export interface Projekt { titel: string; leistung: string; material: string; jahr: string; text: string; bild: string; bildAlt: string }
export const projekte = {
  ...projekteJ,
  projekte: (projekteJ.projekte as (Partial<Projekt> & { aktiv?: boolean })[])
    .filter((p) => an(p) && str(p.titel))
    .map((p) => ({ titel: str(p.titel), leistung: str(p.leistung), material: str(p.material), jahr: str(p.jahr), text: str(p.text), bild: str(p.bild), bildAlt: str(p.bildAlt) })),
};

export interface Stimme { zitat: string; name: string; kontext: string; sterne: number; datum: string; quelle: string }
export const stimmen = {
  ...stimmenJ,
  stimmen: (stimmenJ.stimmen as (Partial<Stimme> & { aktiv?: boolean })[])
    .filter((s) => an(s) && str(s.zitat) && str(s.name))
    .map((s) => ({ zitat: str(s.zitat), name: str(s.name), kontext: str(s.kontext), sterne: Math.min(5, Math.max(0, Math.round(Number(s.sterne) || 0))), datum: str(s.datum), quelle: str(s.quelle) })),
};

export const faq = {
  ...faqJ,
  fragen: (faqJ.fragen as { frage: string; antwort: string; aktiv?: boolean }[]).filter((f) => an(f) && str(f.frage) && str(f.antwort)),
};

/* Bereiche: Reihenfolge, an/aus, Navigation */
export type BereichId = 'laufband' | 'leistungen' | 'ablauf' | 'material' | 'berater' | 'projekte' | 'stimmen' | 'ueber-mich' | 'faq' | 'anfrage';
export const BEREICHE: BereichId[] = ['laufband', 'leistungen', 'ablauf', 'berater', 'material', 'projekte', 'stimmen', 'ueber-mich', 'faq', 'anfrage'];
/** Ein Bereich ohne Inhalt bleibt aus, auch wenn er eingeschaltet ist. */
const hatInhalt: Partial<Record<BereichId, boolean>> = {
  leistungen: leistungen.kacheln.length > 0 || leistungenJ.druckraum?.aktiv !== false,
  ablauf: ablauf.schritte.length > 0,
  projekte: projekte.projekte.length > 0,
  stimmen: stimmen.stimmen.length > 0,
  faq: faq.fragen.length > 0,
  material: material.familien.length > 0,
  berater: material.familien.length > 0,
  laufband: material.familien.length > 0,
};
const roh = (bereicheJ.bereiche as { id: string; aktiv?: boolean; nav?: string; inNav?: boolean }[]).filter((b) => BEREICHE.includes(b.id as BereichId));
for (const id of BEREICHE) if (!roh.some((b) => b.id === id)) roh.push({ id, aktiv: false });
export const bereiche = roh
  .filter((b, i) => roh.findIndex((x) => x.id === b.id) === i)
  .map((b) => ({ id: b.id as BereichId, aktiv: b.aktiv !== false && hatInhalt[b.id as BereichId] !== false, nav: str(b.nav), inNav: b.inNav === true }));
export const aktiv = (id: BereichId) => bereiche.some((b) => b.id === id && b.aktiv);
export const nav = bereiche.filter((b) => b.aktiv && b.inNav && b.nav && b.id !== 'laufband');

/* Platzhalter in Texten: {name}, {stadt}, {volumen} … */
const nb = ' ';
const v = site.druckvolumen;
const a = site.adresse;
const ust = [
  site.kleinunternehmer ? 'Kleinunternehmer nach § 19 UStG. Es wird keine Umsatzsteuer berechnet.' : 'Umsatzsteuer wird nach den gesetzlichen Vorschriften berechnet.',
  site.ustId ? `Umsatzsteuer-Identifikationsnummer nach § 27a UStG: ${site.ustId}` : '',
  site.wirtschaftsId ? `Wirtschafts-Identifikationsnummer nach § 139c AO: ${site.wirtschaftsId}` : '',
].filter(Boolean).join('\n\n');

/** Jeder Platzhalter hat eine Textform und eine Form mit Link. */
export const TOKENS: Record<string, { text: string; md?: string }> = {
  name: { text: site.name },
  inhaber: { text: site.inhaber },
  stadt: { text: site.stadt },
  email: { text: site.email, md: `[${site.email}](mailto:${site.email})` },
  telefon: site.telefon
    ? { text: site.telefon, md: `[${site.telefon}](tel:${site.telefon.replace(/[^\d+]/g, '')})` }
    : { text: '[TODO Telefon]' },
  volumen: { text: `${v.x}${nb}×${nb}${v.y}${nb}×${nb}${v.z}${nb}mm` },
  anschrift: { text: a ? `${a.strasse}\n${a.plz} ${a.ort}` : `[TODO Straße und Hausnummer]\n[TODO PLZ] ${site.stadt}` },
  hoster: { text: `${site.hoster.name}, ${site.hoster.anschrift}` },
  stand: { text: site.rechtStand },
  anfragenProStunde: { text: String(site.form.rateLimitPerHour) },
  bestaetigung: { text: site.form.bestaetigungsmail ? 'Sie erhalten außerdem eine kurze Eingangsbestätigung an die angegebene E-Mail-Adresse.' : '' },
  ust: { text: ust },
  jahr: { text: String(new Date().getFullYear()) },
};
