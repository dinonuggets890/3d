/**
 * Adapter zwischen zwei Rohren: Umriss, Rohre und Maße aus drei Zahlen.
 * Gebraucht beim Bauen (Endbild in Leistungen.astro) und im Browser (main.ts), wo sich die Maße ändern
 * und das Teil in jedem Bild neu gerechnet wird.
 */
export interface Masse { l: number; r: number; lang: number } // Rohr links, Rohr rechts, Länge in mm

const K = 1.5; // halber Durchmesser in Bildpunkten je mm
const W = 12; // Wandstärke
const M = 125; // Mittelachse

export function adapter({ l, r, lang }: Masse) {
  const n = (x: number) => Math.round(x * 10) / 10;
  const a = n(280 - lang * 1.49), b = n(280 + lang * 1.49);
  const rl = n(l * K), rr = n(r * K);
  const pf = (x: number, y1: number, y2: number) => `M${x} ${y1}V${y2}M${x} ${y1}l-4 8h8zM${x} ${y2}l-4-8h8z`;
  return {
    d: {
      rohrL: `M20 ${M - rl}H${a + 50}V${M + rl}H20`,
      rohrR: `M540 ${M - rr}H${b - 50}V${M + rr}H540`,
      koerper: `M${a} ${M - rl - W}H${a + 76}L${b - 76} ${M - rr - W}H${b}V${M + rr + W}H${b - 76}L${a + 76} ${M + rl + W}H${a}Z`,
      innen: `M${a} ${M - rl}H${a + 50}V${M + rl}H${a}M${b} ${M - rr}H${b - 50}V${M + rr}H${b}`,
      massL: pf(50, M - rl + 2, M + rl - 2),
      massR: pf(448, M - rr + 2, M + rr - 2),
      massU: `M${a} ${M + rl + 20}V236M${b} ${M + rr + 20}V236M${a + 4} 228H${b - 4}M${a + 2} 228l8-4v8zM${b - 2} 228l-8-4v8z`,
    },
    t: { l: `Ø ${Math.round(l)}`, r: `Ø ${Math.round(r)}`, lang: `${Math.round(lang)}` },
  };
}

/** Ablauf: [Sekunde, Maße]. Dazwischen gleiten die Maße in 0,8 s zum nächsten Stand. */
const STAND: [number, Masse][] = [
  [0, { l: 40, r: 20, lang: 90 }],
  [4.2, { l: 50, r: 20, lang: 90 }],
  [5.7, { l: 50, r: 34, lang: 90 }],
  [7.2, { l: 36, r: 16, lang: 74 }],
];
export const adapterEnde = STAND[STAND.length - 1][1];
export const adapterDauer = 8.3;

export function adapterBei(sek: number): Masse {
  let m = STAND[0][1];
  for (let i = 1; i < STAND.length; i++) {
    const p = Math.min(1, Math.max(0, (sek - STAND[i][0]) / 0.8));
    const e = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
    const z = STAND[i][1];
    m = { l: m.l + (z.l - m.l) * e, r: m.r + (z.r - m.r) * e, lang: m.lang + (z.lang - m.lang) * e };
  }
  return m;
}
