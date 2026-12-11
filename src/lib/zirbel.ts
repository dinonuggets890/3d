/**
 * Signet: Zirbelnuss auf Kapitell, aufgebaut aus Druckschichten.
 * Freie, eigene Interpretation in der Farbgebung Grün und Gold, ohne Schild.
 * Koordinaten in einem 64er Raster, gedruckt wird von unten nach oben.
 */
export const LOGO = {
  green: '#2E8B47',
  greenAlt: '#24783C',
  greenLight: '#7CCB7E',
  gold: '#D9A93A',
  goldAlt: '#B98C2C',
  goldLight: '#F4D27A',
} as const;

export interface Pill {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  hl: string;
  /** Druckreihenfolge, 0 = unterste Schicht */
  layer: number;
  /** Position innerhalb der Schicht */
  idx: number;
  kind: 'cone' | 'cap';
}
export interface Volute {
  cx: number;
  cy: number;
  r: number;
  layer: number;
}
export interface SignetGeo {
  box: number;
  pills: Pill[];
  volutes: Volute[];
  layers: { y: number; h: number; x0: number; x1: number }[];
}

const r1 = (n: number) => Math.round(n * 100) / 100;

/** Umriss der Zirbelnuss: schmaler Hals, bauchig, runde Spitze */
export const profile = (t: number) => Math.pow(Math.sin(Math.PI * (0.07 + 0.93 * Math.pow(t, 0.88))), 0.62);

export function signet({ coneRows = 9, seg = 8, gap = 1.2 } = {}): SignetGeo {
  const box = 64;
  const cx = box / 2;
  const pills: Pill[] = [];
  const volutes: Volute[] = [];
  const layers: SignetGeo['layers'] = [];
  const h = 3.4;
  let layer = 0;

  const row = (y: number, width: number, k: number, kind: Pill['kind'], fill: string, hl: string) => {
    const w = (width - (k - 1) * gap) / k;
    let x = cx - width / 2;
    for (let i = 0; i < k; i++) {
      pills.push({ x: r1(x), y: r1(y), w: r1(w), h, fill, hl, layer, idx: i, kind });
      x += w + gap;
    }
    layers.push({ y: r1(y), h, x0: r1(cx - width / 2), x1: r1(cx + width / 2) });
    layer++;
  };

  // Kapitell von unten: Fuß, Blattkranz, Kelch, Abakus mit Voluten
  const capital: [number, number, number][] = [
    // y, Breite, Anzahl
    [59.4, 22, 1],
    [54.8, 30, 3],
    [50.2, 22, 2],
    [45.6, 37, 1],
  ];
  capital.forEach(([y, w, k], i) => {
    row(y, w, k, 'cap', i % 2 ? LOGO.gold : LOGO.goldAlt, LOGO.goldLight);
  });
  volutes.push({ cx: cx - 16.4, cy: 51.4, r: 2.7, layer: layer - 1 }, { cx: cx + 16.4, cy: 51.4, r: 2.7, layer: layer - 1 });

  // Zirbelnuss: bauchig wie im Wappen, Schuppen im Versatz
  const top = 1.6;
  const bottom = 44.2;
  const pitch = (bottom - top) / coneRows;
  const R = 17.4;
  for (let i = 0; i < coneRows; i++) {
    const t = (i + 0.5) / coneRows;
    const width = 2 * R * profile(t);
    const ideal = width / seg;
    let k = Math.max(1, Math.round(ideal));
    if (i === coneRows - 1) k = 1;
    else if (k % 2 !== i % 2) k = Math.abs(ideal - (k - 1)) <= Math.abs(ideal - (k + 1)) && k > 1 ? k - 1 : k + 1;
    const y = bottom - (i + 1) * pitch + (pitch - h) / 2;
    row(y, width, k, 'cone', i % 2 ? LOGO.greenAlt : LOGO.green, LOGO.greenLight);
  }
  return { box, pills, volutes, layers };
}

/** Vereinfachtes Signet für Favicons im 32er Pixelraster */
export function favicon(): { x: number; y: number; w: number; h: number; fill: string }[] {
  return [
    { x: 13, y: 1, w: 6, h: 4, fill: LOGO.green },
    { x: 9, y: 6, w: 14, h: 4, fill: LOGO.greenAlt },
    { x: 7, y: 11, w: 8, h: 4, fill: LOGO.green },
    { x: 17, y: 11, w: 8, h: 4, fill: LOGO.green },
    { x: 9, y: 16, w: 14, h: 4, fill: LOGO.greenAlt },
    { x: 4, y: 21, w: 24, h: 4, fill: LOGO.gold },
    { x: 9, y: 26, w: 14, h: 5, fill: LOGO.goldAlt },
  ];
}
