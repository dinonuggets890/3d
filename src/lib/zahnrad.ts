/**
 * Zahnräder als flache Vektorformen: Umriss, Eingriff zweier Räder und die Bahnen einer Druckschicht.
 * Eine Einheit m (Modul) entspricht 30 Zeicheneinheiten. Läuft beim Bauen, nichts davon landet im Browser.
 */
export type P = [number, number];
const r1 = (n: number) => Math.round(n * 10) / 10;
export const M = 30;
export const teilkreis = (z: number) => (M * z) / 2;

/** Eckpunkte des Umrisses, ein Zahn liegt auf Winkel 0. */
export function punkte(z: number): P[] {
  const r = teilkreis(z), p = (2 * Math.PI) / z, out: P[] = [];
  const an = (ra: number, w: number) => out.push([Math.cos(w) * ra, Math.sin(w) * ra]);
  const rf = r - 1.15 * M, ra = r + 0.92 * M, q = p / 4;
  for (let i = 0; i < z; i++) {
    const a = i * p;
    an(rf, a - q * 1.26); an(r, a - q * 0.76); an(ra, a - q * 0.4);
    an(ra, a + q * 0.4); an(r, a + q * 0.76); an(rf, a + q * 1.26);
  }
  return out;
}
export const pfad = (p: P[]) => `M${p.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}Z`;
export const kreis = (x: number, y: number, r: number) => `M${r1(x - r)} ${r1(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
/** Aussparungen: n runde Löcher auf einem Kreis */
export const loecher = (n: number, R: number, r: number): [number, number, number][] =>
  Array.from({ length: n }, (_, i) => { const w = ((i + 0.5) / n) * Math.PI * 2; return [Math.cos(w) * R, Math.sin(w) * R, r]; });
export const rad = (z: number, bohrung: number, l: [number, number, number][] = []) =>
  pfad(punkte(z)) + kreis(0, 0, bohrung) + l.map((k) => kreis(...k)).join('');

/** Lage und Startwinkel eines Rads z2, das unter Winkel w (Grad) in ein Rad z1 mit Startwinkel 0 greift. */
export function eingriff(z1: number, z2: number, w: number) {
  const f = (w * Math.PI) / 180, p1 = (2 * Math.PI) / z1, p2 = (2 * Math.PI) / z2;
  const rest = (((f / p1) % 1) + 1) % 1, d = teilkreis(z1) + teilkreis(z2);
  return { x: r1(Math.cos(f) * d), y: r1(Math.sin(f) * d), dreh: r1(((f + Math.PI + rest * p2 + p2 / 2) * 180) / Math.PI) };
}

/** Umriss um d nach innen versetzt */
export function versatz(p: P[], d: number): P[] {
  const n = p.map((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  return p.map((a, i) => {
    const u = n[(i - 1 + p.length) % p.length], v = n[i], k = d / Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]);
    return [a[0] + (u[0] + v[0]) * k, a[1] + (u[1] + v[1]) * k];
  });
}
/** Eine Druckschicht in der Reihenfolge, in der die Düse fährt: Außenwand, Löcher, dann Füllung unter 45°. */
export function schicht(z: number, bohrung: number, l: [number, number, number][], b = 11): string[] {
  const aussen = punkte(z), lo: [number, number, number][] = [[0, 0, bohrung], ...l];
  const bahnen = [pfad(versatz(aussen, b / 2)), ...lo.map(([x, y, r]) => kreis(x, y, r + b / 2))];
  const innen = versatz(aussen, b - 1), R = teilkreis(z) + M, s = Math.SQRT1_2;
  const dreh = ([x, y]: P): P => [(x + y) * s, (y - x) * s], zurueck = ([x, y]: P): P => [(x - y) * s, (x + y) * s];
  const q = innen.map(dreh), ql = lo.map(([x, y, r]) => [...dreh([x, y]), r + b - 1]);
  let j = 0;
  for (let y = -R + b / 2; y < R; y += b + 1, j++) {
    const xs: number[] = [];
    q.forEach((a, i) => { const c = q[(i + 1) % q.length]; if (a[1] <= y !== c[1] <= y) xs.push(a[0] + ((y - a[1]) / (c[1] - a[1])) * (c[0] - a[0])); });
    xs.sort((m, n) => m - n);
    let st: P[] = [];
    for (let i = 0; i + 1 < xs.length; i += 2) st.push([xs[i], xs[i + 1]]);
    for (const [cx, cy, r] of ql) {
      const h = r * r - (y - cy) ** 2;
      if (h <= 0) continue;
      const u = cx - Math.sqrt(h), v = cx + Math.sqrt(h);
      st = st.flatMap(([m, n]) => (v <= m || u >= n ? [[m, n]] : [[m, u], [v, n]].filter(([g, k]) => k > g)) as P[]);
    }
    st = st.map(([m, n]) => [m + b / 2 - 1, n - b / 2 + 1] as P).filter(([m, n]) => n - m > 2);
    if (j % 2) st = st.reverse().map(([m, n]) => [n, m]);
    for (const [m, n] of st) { const A = zurueck([m, y]), B = zurueck([n, y]); bahnen.push(`M${r1(A[0])} ${r1(A[1])}L${r1(B[0])} ${r1(B[1])}`); }
  }
  return bahnen;
}

/** Das Rad der Seite: 16 Zähne, Modul 3,5 mm, Bohrung 8 mm */
export const HAUPT = { z: 16, bohrung: 34, loch: loecher(8, 142, 32) };
