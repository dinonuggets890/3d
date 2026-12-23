/**
 * Materialien für Datenblatt und Materialberater.
 * Familien mit Varianten: Fasern (CF = Kohlefaser, GF = Glasfaser) sind eine Variante
 * des Grundmaterials, kein eigenes Material.
 * Werte 1 bis 5 sind Richtwerte im Vergleich untereinander, keine Datenblattwerte.
 * temp: Wärmeformbeständigkeit in °C, grob gerundet, je nach Hersteller verschieden.
 * Die Daten stehen in inhalte/material.json und werden im Editor gepflegt.
 */
import inhalt from '../../inhalte/material.json' with { type: 'json' };
import { slug } from '../lib/slug.ts';

export interface Variante {
  id: string;
  name: string;
  lang: string;
  kurz: string;
  werte: { steif: number; zaeh: number; waerme: number; wetter: number; flex: number; mass: number };
  temp: number;
  /** 1 günstig, 2 mittel, 3 höher */
  preis: 1 | 2 | 3;
  /** Aufwand im Druck: 1 einfach, 3 aufwendig */
  aufwand: 1 | 2 | 3;
  /** Optik: 3 = matt und hochwertig, Schichten kaum sichtbar */
  optik: 1 | 2 | 3;
  /** Beständigkeit gegen Öl und Chemikalien, 1 bis 5, nur für den Berater */
  chemie: number;
  /** Unempfindlich gegen Feuchtigkeit, 1 bis 5, nur für den Berater */
  feuchte: number;
  gutFuer: string[];
  beachten: string;
  farbe: string;
}
export interface Familie { id: string; name: string; varianten: Variante[] }

export const ACHSEN = [
  { key: 'steif', label: 'Steifigkeit', kurz: 'Steif' },
  { key: 'zaeh', label: 'Zähigkeit', kurz: 'Zäh' },
  { key: 'waerme', label: 'Wärme', kurz: 'Wärme' },
  { key: 'wetter', label: 'Wetter & UV', kurz: 'Wetter' },
  { key: 'flex', label: 'Flexibilität', kurz: 'Flexibel' },
  { key: 'mass', label: 'Maßhaltigkeit', kurz: 'Präzise' },
] as const;
export type Achse = (typeof ACHSEN)[number]['key'];

export const STUFE = ['', 'gering', 'mäßig', 'mittel', 'hoch', 'sehr hoch'];
export const PREIS = ['', 'günstig', 'mittel', 'höher'];

/** Familien und Varianten aus inhalte/material.json. Kennungen entstehen aus dem Namen. */
const ids = new Set<string>();
const eindeutig = (s: string) => {
  let id = slug(s);
  while (ids.has(id)) id += '-2';
  ids.add(id);
  return id;
};
const stufe = (n: unknown, max: number) => Math.min(max, Math.max(1, Math.round(Number(n) || 1)));
export const familien: Familie[] = (inhalt.familien as unknown as Familie[])
  .filter((f) => f.name?.trim() && f.varianten?.length)
  .map((f) => ({
    id: eindeutig(`fam ${f.name}`).replace(/^fam-/, ''),
    name: f.name.trim(),
    varianten: f.varianten
      .filter((v) => v.name?.trim())
      .map((v) => ({
        ...v,
        id: eindeutig(v.name),
        name: v.name.trim(),
        werte: Object.fromEntries(ACHSEN.map((a) => [a.key, stufe(v.werte?.[a.key], 5)])) as Variante['werte'],
        temp: Number(v.temp) || 0,
        preis: stufe(v.preis, 3) as Variante['preis'],
        aufwand: stufe(v.aufwand, 3) as Variante['aufwand'],
        optik: stufe(v.optik, 3) as Variante['optik'],
        chemie: stufe(v.chemie ?? 3, 5),
        feuchte: stufe(v.feuchte ?? 3, 5),
        gutFuer: (v.gutFuer ?? []).filter((x) => x.trim()),
        farbe: /^#[0-9a-f]{3,8}$/i.test(v.farbe ?? '') ? v.farbe : '#8a8f98',
      })),
  }))
  .filter((f) => f.varianten.length);

/** Familie, die das Datenblatt zuerst zeigt */
export const standardFamilie = Math.max(0, familien.findIndex((f) => f.name.toLowerCase() === String(inhalt.standard ?? '').trim().toLowerCase()));

export const alleVarianten = familien.flatMap((f) => f.varianten.map((v) => ({ ...v, familie: f.id })));

/** Punkte eines Sechsecks im Koordinatensystem mit Mitte 0,0 */
export const radarPunkt = (i: number, v: number, R = 100, n = 6) => {
  const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
  const r = (R * v) / 5;
  return [Math.cos(a) * r, Math.sin(a) * r] as const;
};
export const radarPoints = (vals: number[], R = 100) =>
  vals.map((v, i) => radarPunkt(i, v, R).map((n) => n.toFixed(1)).join(',')).join(' ');
