/**
 * Signet von Zirbelwerk: eine Zirbelnuss aus drei Schichten. Zwischen den Schichten steht als
 * Lücke ein Z, das Teil rechts daneben ist das nachgebaute Ersatzteil.
 * Reihenfolge = Druckreihenfolge, von unten nach oben, das Ersatzteil zuletzt.
 */
export const MARKE_BOX = { x: 9, y: 0, w: 82, h: 100 } as const;
export const MARKE: { d: string; teil?: boolean }[] = [
  { d: 'M20.2 73.75L79.8 73.75Q84 73.75 82.4 77.8C78 91 70 99 58 99L42 99C30 99 22 91 17.6 77.8Q16 73.75 20.2 73.75Z' },
  { d: 'M25.5 37.75L63.2 37.75Q66.2 37.75 63.7 39.63L30.6 64.45Q28.2 66.25 25.2 66.25L14 66.25Q10 66.25 10 62.2C10 52 15.4 43.8 23.2 38.6Q24.4 37.75 25.5 37.75Z' },
  { d: 'M50 1C58 9 72.4 17.6 77.2 26.2Q78.9 30.25 74.6 30.25L25.4 30.25Q21.1 30.25 22.8 26.2C27.6 17.6 42 9 50 1Z' },
  { d: 'M74.5 37.75Q75.6 37.75 76.8 38.6C84.6 43.8 90 52 90 62.2Q90 66.25 86 66.25L39.6 66.25Q36.6 66.25 39.1 64.37L72.6 38.45Q73.5 37.75 74.5 37.75Z', teil: true },
];
/** Farben: auf Hell, auf Dunkel, Ersatzteil. */
export const MARKE_FARBE = { hell: '#0B1713', dunkel: '#ECEFEB', teil: '#FF5A1F' } as const;

/** Umriss eines Teils als Punktfolge. Die Pfade nutzen nur M, L, C, Q und Z mit absoluten Werten. */
function umriss(d: string): [number, number][] {
  const p: [number, number][] = [];
  for (const [, c, roh] of d.matchAll(/([MLCQ])([^MLCQZ]*)/g)) {
    const n = roh.trim().split(/[\s,]+/).map(Number);
    if (c === 'M' || c === 'L') { p.push([n[0], n[1]]); continue; }
    const s = c === 'C' ? 6 : 4;
    for (let k = 0; k < n.length; k += s) {
      const [x0, y0] = p[p.length - 1], q = n.slice(k, k + s);
      for (let i = 1; i <= 12; i++) {
        const t = i / 12, u = 1 - t;
        p.push(s === 6
          ? [u ** 3 * x0 + 3 * u * u * t * q[0] + 3 * u * t * t * q[2] + t ** 3 * q[4], u ** 3 * y0 + 3 * u * u * t * q[1] + 3 * u * t * t * q[3] + t ** 3 * q[5]]
          : [u * u * x0 + 2 * u * t * q[0] + t * t * q[2], u * u * y0 + 2 * u * t * q[1] + t * t * q[3]]);
      }
    }
  }
  return p;
}
export interface Bahn { teil: number; layer: number; x: number; w: number; y: number; h: number }
/** Signet in Druckschichten zerlegt, von unten nach oben. */
export function bahnen(hoehe = 4.2, fuge = 0.7): Bahn[] {
  const out: Bahn[] = [];
  const reihen = MARKE.map((m) => { const p = umriss(m.d), ys = p.map((q) => q[1]); return { p, y0: Math.min(...ys), y1: Math.max(...ys) }; });
  // Schichten zählen über alle Teile: Sockel, Mitte (zwei Teile nebeneinander), Spitze
  const start = [0, 0, 0, 0];
  const anzahl = reihen.map((r) => Math.round((r.y1 - r.y0) / hoehe));
  start[1] = start[3] = anzahl[0];
  start[2] = anzahl[0] + anzahl[1];
  reihen.forEach((r, t) => {
    const s = (r.y1 - r.y0) / anzahl[t];
    for (let i = 0; i < anzahl[t]; i++) {
      const y = r.y1 - (i + 1) * s, m = y + s / 2, xs: number[] = [];
      r.p.forEach((a, k) => { const b = r.p[(k + 1) % r.p.length]; if (a[1] <= m !== b[1] <= m) xs.push(a[0] + ((m - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); });
      const x0 = Math.min(...xs), x1 = Math.max(...xs), f = (n: number) => Math.round(n * 100) / 100;
      out.push({ teil: t, layer: start[t] + i, x: f(x0), w: f(x1 - x0), y: f(y + fuge / 2), h: f(s - fuge) });
    }
  });
  return out;
}
