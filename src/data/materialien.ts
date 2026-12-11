/**
 * Materialien für Datenblatt und Materialberater.
 * Familien mit Varianten: Fasern (CF = Kohlefaser, GF = Glasfaser) sind eine Variante
 * des Grundmaterials, kein eigenes Material.
 * Werte 1 bis 5 sind Richtwerte im Vergleich untereinander, keine Datenblattwerte.
 * temp: Wärmeformbeständigkeit in °C, grob gerundet, je nach Hersteller verschieden.
 */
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

export const familien: Familie[] = [
  {
    id: 'pla', name: 'PLA',
    varianten: [
      {
        id: 'pla', name: 'PLA', lang: 'Polylactid', farbe: '#43a35e',
        kurz: 'Der Klassiker für Modelle und Teile ohne Hitze.',
        werte: { steif: 4, zaeh: 2, waerme: 1, wetter: 1, flex: 1, mass: 5 }, temp: 55, preis: 1, aufwand: 1, optik: 2,
        gutFuer: ['Prototypen und Modelle', 'Halter für innen', 'Passproben'],
        beachten: 'Wird schon bei mäßiger Wärme weich, etwa im Auto im Sommer.',
      },
    ],
  },
  {
    id: 'petg', name: 'PETG',
    varianten: [
      {
        id: 'petg', name: 'PETG', lang: 'Polyethylenterephthalat-Glykol', farbe: '#3a86c8',
        kurz: 'Zäher Allrounder für Teile, die etwas aushalten müssen.',
        werte: { steif: 3, zaeh: 4, waerme: 2, wetter: 3, flex: 2, mass: 4 }, temp: 70, preis: 1, aufwand: 1, optik: 2,
        gutFuer: ['Ersatzteile für Haushalt und Garten', 'Clips und Halter', 'Kontakt mit Wasser'],
        beachten: 'Für Dauereinsatz in praller Sonne nicht die erste Wahl.',
      },
      {
        id: 'petg-cf', name: 'PETG-CF', lang: 'PETG mit Kohlefaser', farbe: '#2f3236',
        kurz: 'Steifer als PETG, matt und sehr maßhaltig.',
        werte: { steif: 4, zaeh: 3, waerme: 2, wetter: 3, flex: 1, mass: 5 }, temp: 75, preis: 2, aufwand: 2, optik: 3,
        gutFuer: ['Steife Halter und Rahmen', 'Maßhaltige Funktionsteile', 'Sichtteile'],
        beachten: 'Etwas spröder als reines PETG.',
      },
    ],
  },
  {
    id: 'abs', name: 'ABS',
    varianten: [
      {
        id: 'abs', name: 'ABS', lang: 'Acrylnitril-Butadien-Styrol', farbe: '#9aa0a6',
        kurz: 'Bewährter Technikkunststoff für warme Umgebungen.',
        werte: { steif: 3, zaeh: 4, waerme: 4, wetter: 2, flex: 2, mass: 3 }, temp: 95, preis: 1, aufwand: 2, optik: 1,
        gutFuer: ['Teile nahe Wärmequellen', 'Gehäuse für Elektronik', 'Auto-Innenraum'],
        beachten: 'Vergilbt und versprödet auf Dauer in der Sonne.',
      },
      {
        id: 'abs-cf', name: 'ABS-CF', lang: 'ABS mit Kohlefaser', farbe: '#2f3236',
        kurz: 'Steifer und formstabiler als ABS, mit matter Oberfläche.',
        werte: { steif: 4, zaeh: 3, waerme: 4, wetter: 2, flex: 1, mass: 4 }, temp: 100, preis: 2, aufwand: 2, optik: 3,
        gutFuer: ['Steife Teile bei Wärme', 'Vorrichtungen', 'Halter im Innenraum'],
        beachten: 'Weniger schlagzäh als reines ABS.',
      },
    ],
  },
  {
    id: 'asa', name: 'ASA',
    varianten: [
      {
        id: 'asa', name: 'ASA', lang: 'Acrylnitril-Styrol-Acrylat', farbe: '#d8d2c4',
        kurz: 'Wie ABS, aber für draußen gemacht.',
        werte: { steif: 3, zaeh: 4, waerme: 4, wetter: 5, flex: 2, mass: 3 }, temp: 95, preis: 2, aufwand: 2, optik: 2,
        gutFuer: ['Balkon und Garten', 'Anbauteile an Auto und Fahrrad', 'Abdeckungen im Freien'],
        beachten: 'Etwas teurer als ABS.',
      },
      {
        id: 'asa-cf', name: 'ASA-CF', lang: 'ASA mit Kohlefaser', farbe: '#2f3236',
        kurz: 'Wetterfest und steif, mit matter Kohlefaser-Optik.',
        werte: { steif: 4, zaeh: 3, waerme: 4, wetter: 5, flex: 1, mass: 4 }, temp: 100, preis: 3, aufwand: 2, optik: 3,
        gutFuer: ['Steife Außenteile', 'Halter unter Last im Freien', 'Sichtteile draußen'],
        beachten: 'Weniger schlagzäh als reines ASA.',
      },
    ],
  },
  {
    id: 'pa', name: 'PA6',
    varianten: [
      {
        id: 'pa6-cf', name: 'PA6-CF', lang: 'Polyamid 6 mit Kohlefaser', farbe: '#3b3e42',
        kurz: 'Das Schwergewicht für Teile, die richtig arbeiten müssen.',
        werte: { steif: 5, zaeh: 4, waerme: 5, wetter: 3, flex: 1, mass: 4 }, temp: 150, preis: 3, aufwand: 3, optik: 3,
        gutFuer: ['Zahnräder und Mechanik', 'Heiße Umgebung', 'Hoch belastete Vorrichtungen'],
        beachten: 'Aufwendig im Druck, daher teurer.',
      },
      {
        id: 'pa6-gf', name: 'PA6-GF', lang: 'Polyamid 6 mit Glasfaser', farbe: '#cfd3d6',
        kurz: 'Zäh, fest und hitzebeständig, verzeiht auch einen Stoß.',
        werte: { steif: 4, zaeh: 5, waerme: 5, wetter: 3, flex: 1, mass: 4 }, temp: 150, preis: 3, aufwand: 3, optik: 2,
        gutFuer: ['Belastete Teile mit Stößen', 'Heiße Umgebung', 'Robuste Gehäuse'],
        beachten: 'Etwas weniger steif als PA6-CF.',
      },
    ],
  },
  {
    id: 'tpu', name: 'TPU',
    varianten: [
      {
        id: 'tpu', name: 'TPU', lang: 'Thermoplastisches Polyurethan', farbe: '#e0663a',
        kurz: 'Gummiartig und flexibel: dämpft, dichtet, greift.',
        werte: { steif: 1, zaeh: 5, waerme: 2, wetter: 4, flex: 5, mass: 2 }, temp: 60, preis: 2, aufwand: 2, optik: 1,
        gutFuer: ['Puffer, Füße, Dichtungen', 'Schutzkappen und Griffe', 'Kantenschutz'],
        beachten: 'Gibt unter Last nach, nicht für tragende Teile.',
      },
    ],
  },
];

export const alleVarianten = familien.flatMap((f) => f.varianten.map((v) => ({ ...v, familie: f.id })));

/** Punkte eines Sechsecks im Koordinatensystem mit Mitte 0,0 */
export const radarPunkt = (i: number, v: number, R = 100, n = 6) => {
  const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
  const r = (R * v) / 5;
  return [Math.cos(a) * r, Math.sin(a) * r] as const;
};
export const radarPoints = (vals: number[], R = 100) =>
  vals.map((v, i) => radarPunkt(i, v, R).map((n) => n.toFixed(1)).join(',')).join(' ');
