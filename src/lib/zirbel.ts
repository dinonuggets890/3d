/**
 * Logo: Zirbelzapfen aus neun Schuppen. Acht sind da, die mittlere ist grün:
 * das Teil, das genau in die Lücke passt.
 * Die Form entsteht aus einem Rautengitter, das am Umriss des Zapfens abgeschnitten wird.
 * Einheiten: 760 × 1040, Nullpunkt oben links.
 */
type P = [number, number];
export const Z = { w: 760, h: 1040 } as const;

/** Gitter: Breite und Höhe einer Raute, Fuge dazwischen, Mitte der grünen Schuppe */
const SX = 380, SY = 440, FUGE = 42, MX = Z.w / 2, MY = 580;
/** Halbe Breite und halbe Höhe einer Schuppe nach Abzug der Fuge */
const kante = Math.hypot(SX / 2, SY / 2);
export const S = { x: MX, y: MY, w: SX / 2 - (FUGE / 2) * (kante / (SY / 2)), h: SY / 2 - (FUGE / 2) * (kante / (SX / 2)) } as const;

const r1 = (n: number) => Math.round(n * 10) / 10;
const bez = (a: P, b: P, c: P, d: P, t: number): P => {
  const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [k[0] * a[0] + k[1] * b[0] + k[2] * c[0] + k[3] * d[0], k[0] * a[1] + k[1] * b[1] + k[2] * c[1] + k[3] * d[1]];
};

/** Umriss: Spitze oben, bauchig, unten rund. Rechte Hälfte, die linke ist gespiegelt. */
const N = 40;
const rechts: P[] = [
  ...Array.from({ length: N }, (_, i) => bez([380, 0], [500, 70], [760, 320], [760, 620], i / N)),
  ...Array.from({ length: N + 1 }, (_, i) => bez([760, 620], [760, 860], [600, 1040], [380, 1040], i / N)),
];
const umriss: P[] = [...rechts, ...rechts.slice(1, -1).reverse().map(([x, y]): P => [Z.w - x, y])];

/** Umriss an den vier Kanten einer Raute abschneiden (beide Formen sind konvex) */
const schneiden = (cx: number, cy: number): P[] => {
  let out = umriss;
  for (const [sx, sy] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {
    const f = ([x, y]: P) => (sx * (x - cx)) / S.w + (sy * (y - cy)) / S.h - 1;
    const neu: P[] = [];
    out.forEach((p, i) => {
      const q = out[(i + 1) % out.length], a = f(p), b = f(q);
      if (a <= 0) neu.push(p);
      if (a < 0 !== b < 0 && a !== b) { const t = a / (a - b); neu.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    out = neu;
    if (out.length < 3) return [];
  }
  return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.5; });
};

/** Vieleck als Pfad, echte Ecken mit Radius r gerundet */
const rund = (p: P[], r: number) => {
  const n = p.length;
  const at = (i: number) => p[((i % n) + n) % n];
  const ecke = p.map((c, i) => {
    const a = at(i - 1), b = at(i + 1);
    const w = Math.atan2(b[1] - c[1], b[0] - c[0]) - Math.atan2(c[1] - a[1], c[0] - a[0]);
    return Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) > 0.4;
  });
  // Von der Ecke aus ein Stück am Rand entlang, höchstens bis kurz vor die nächste Ecke
  const lauf = (i: number, dir: 1 | -1) => {
    let rest = r, j = i;
    for (;;) {
      const a = at(j), b = at(j + dir), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const max = ecke[((j + dir) % n + n) % n] ? l * 0.45 : l;
      if (rest <= max || max < l) { const t = Math.min(rest, max) / l; return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as P, weg: Math.abs(j - i) }; }
      rest -= l; j += dir;
    }
  };
  const weg = new Set<number>();
  const mit = p.map((c, i) => {
    if (!ecke[i]) return null;
    const v = lauf(i, -1), z = lauf(i, 1);
    for (let k = 1; k <= v.weg; k++) weg.add((i - k + n) % n);
    for (let k = 1; k <= z.weg; k++) weg.add((i + k) % n);
    return `${r1(v.p[0])} ${r1(v.p[1])}Q${r1(c[0])} ${r1(c[1])} ${r1(z.p[0])} ${r1(z.p[1])}`;
  });
  const teile = p.map((c, i) => mit[i] ?? (weg.has(i) ? null : `${r1(c[0])} ${r1(c[1])}`)).filter(Boolean);
  return `M${teile.join('L')}Z`;
};

const R = 26;
/** Die dunklen Schuppen */
export const schuppen: string[] = [];
for (let a = -3; a <= 3; a++)
  for (let c = -1; c <= 1; c++) {
    if (a === 0 && c === 0) continue;
    const p = schneiden(MX + c * SX + (a % 2 ? SX / 2 : 0), MY + (a * SY) / 2);
    if (p.length > 2) schuppen.push(rund(p, R));
  }
/** Die grüne Schuppe in der Mitte */
export const passt = rund([[S.x, S.y - S.h], [S.x + S.w, S.y], [S.x, S.y + S.h], [S.x - S.w, S.y]], R);

/** Alle dunklen Schuppen als ein Pfad */
export const logoPath = () => schuppen.join('');

/** Komplettes Logo als SVG-Datei, mit Rand. Ohne zweite Farbe einfarbig. */
export const logoSvg = (fill: string, gruen = fill, pad = 40) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${Z.w + 2 * pad} ${Z.h + 2 * pad}" width="${Z.w + 2 * pad}" height="${Z.h + 2 * pad}"><title>Zirbelwerk</title><path fill="${fill}" d="${logoPath()}"/><path fill="${gruen}" d="${passt}"/></svg>`;
