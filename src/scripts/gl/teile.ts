/**
 * Bauteile als gestapelte Umrisse. Jedes Teil ist so aufgebaut, wie es auch gedruckt wird:
 * eine Liste von Körpern mit Grundriss und Höhe. Daraus entstehen Druck, Punktwolke und CAD-Linien.
 */
import { Shape, Path, Vector2 } from 'three';

export interface Koerper { shape: Shape; z0: number; z1: number; farbe?: string }
export interface Teil { koerper: Koerper[]; r: number }

const TAU = Math.PI * 2;
const P = (r: number, a: number) => new Vector2(Math.cos(a) * r, Math.sin(a) * r);

export function kreis(r: number, x = 0, y = 0, loch = false) {
  const s = loch ? new Path() : new Shape();
  s.absarc(x, y, r, 0, TAU, false);
  return s;
}
export function rrect(w: number, h: number, r: number, x = 0, y = 0, loch = false) {
  const s = loch ? new Path() : new Shape();
  const l = x - w / 2, b = y - h / 2, R = x + w / 2, t = y + h / 2;
  s.moveTo(l + r, b).lineTo(R - r, b).quadraticCurveTo(R, b, R, b + r).lineTo(R, t - r).quadraticCurveTo(R, t, R - r, t)
    .lineTo(l + r, t).quadraticCurveTo(l, t, l, t - r).lineTo(l, b + r).quadraticCurveTo(l, b, l + r, b);
  return s as Shape;
}
const mitLoechern = (s: Shape, ...l: (Path | Shape)[]) => { s.holes.push(...(l as Path[])); return s; };

/* ---------- Zahnrad ---------- */
export interface Rad { n: number; m: number; dicke?: number; bohrung?: number; nabe?: number; fenster?: number }
export const teilkreis = (r: Rad) => (r.m * r.n) / 2;

/** Punkte eines Zahns von linker zu rechter Flanke, Mitte bei Winkel a. */
function zahn(r: Rad, a: number) {
  const rp = teilkreis(r), ra = rp + r.m * 0.92, rf = rp - r.m * 1.12;
  const h = Math.PI / (2 * r.n);
  const w = (t: number) => h * (1.62 - 0.98 * t - 0.22 * Math.sin(t * Math.PI)); // halbe Zahnbreite über die Höhe
  const T = [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1];
  const pts: Vector2[] = [];
  for (const t of T) pts.push(P(rf + (ra - rf) * t, a - w(t)));
  for (const f of [-0.4, 0.4]) pts.push(P(ra + r.m * 0.03, a + w(1) * f));
  for (const t of [...T].reverse()) pts.push(P(rf + (ra - rf) * t, a + w(t)));
  return pts;
}
/** Zackige Bruchkante zwischen den Zahnfüßen. */
function bruch(r: Rad, a: number) {
  const rf = teilkreis(r) - r.m * 1.12, h = (Math.PI / (2 * r.n)) * 1.62;
  const zack = [0.1, 0.34, 0.16, 0.42, 0.2, 0.36, 0.05];
  return zack.map((z, i) => P(rf + r.m * z, a - h + ((i + 0.5) / zack.length) * 2 * h));
}
function innen(r: Rad, s: Shape) {
  const rf = teilkreis(r) - r.m * 1.12, nabe = r.nabe ?? 0.5, f = r.fenster ?? 0;
  if (f) {
    const ri = nabe + 0.16, ro = rf - r.m * 1.25;
    for (let i = 0; i < f; i++) {
      const a0 = (i / f) * TAU + 0.16, a1 = ((i + 1) / f) * TAU - 0.16;
      const c = 0.1;
      const p = new Path();
      const da = c / ro, di = c / ri;
      p.moveTo(...(P(ri, a0 + di).toArray() as [number, number]));
      p.absarc(0, 0, ri, a0 + di, a1 - di, false);
      const e1 = P(ri, a1), e2 = P(ri + c, a1); p.quadraticCurveTo(e1.x, e1.y, e2.x, e2.y);
      const e3 = P(ro - c, a1); p.lineTo(e3.x, e3.y);
      const e4 = P(ro, a1), e5 = P(ro, a1 - da); p.quadraticCurveTo(e4.x, e4.y, e5.x, e5.y);
      p.absarc(0, 0, ro, a1 - da, a0 + da, true);
      const e6 = P(ro, a0), e7 = P(ro - c, a0); p.quadraticCurveTo(e6.x, e6.y, e7.x, e7.y);
      const e8 = P(ri + c, a0); p.lineTo(e8.x, e8.y);
      const e9 = P(ri, a0), e0 = P(ri, a0 + di); p.quadraticCurveTo(e9.x, e9.y, e0.x, e0.y);
      s.holes.push(p);
    }
  }
  s.holes.push(bohrung(r.bohrung ?? 0.24));
  return s;
}
/** Wellenbohrung mit Abflachung (D-Welle). */
function bohrung(r: number) {
  const p = new Path(), a = 0.72;
  p.absarc(0, 0, r, a, TAU - a, false);
  p.closePath();
  return p;
}
export function rad(r: Rad, ohneZahn = false): Teil {
  const pts: Vector2[] = [];
  for (let i = 0; i < r.n; i++) {
    const a = (i / r.n) * TAU;
    pts.push(...(ohneZahn && i === 0 ? bruch(r, a) : zahn(r, a)));
  }
  const d = r.dicke ?? 0.5, nabe = r.nabe ?? 0.5;
  return {
    r: teilkreis(r) + r.m,
    koerper: [
      { shape: innen(r, new Shape(pts)), z0: 0, z1: d },
      { shape: mitLoechern(kreis(nabe) as Shape, bohrung(r.bohrung ?? 0.24)), z0: d - 0.03, z1: d + 0.3 },
    ],
  };
}
/** Der abgebrochene Zahn 0, passt genau in die Lücke. */
export function bruchstueck(r: Rad): Teil {
  return { r: r.m * 2, koerper: [{ shape: new Shape([...zahn(r, 0), ...bruch(r, 0).reverse()]), z0: 0, z1: r.dicke ?? 0.5 }] };
}

/* ---------- Weitere Teile ---------- */
function haken(): Teil {
  // Halteclip: Sockel mit zwei Löchern, Bogen, Rastnase
  const s = new Shape();
  s.moveTo(-1.7, -1.5).lineTo(1.1, -1.5).quadraticCurveTo(1.25, -1.5, 1.25, -1.35).lineTo(1.25, -1.2).quadraticCurveTo(1.25, -1.05, 1.1, -1.05)
    .lineTo(-0.1, -1.05).quadraticCurveTo(-0.28, -1.02, -0.3, -0.82).lineTo(-0.3, 0.35)
    .absarc(0.42, 0.35, 0.72, Math.PI, 0, true)
    .lineTo(1.14, -0.02).lineTo(0.96, -0.2).quadraticCurveTo(0.93, -0.28, 1.0, -0.34).lineTo(1.34, -0.62).quadraticCurveTo(1.42, -0.66, 1.46, -0.56).lineTo(1.62, -0.05).lineTo(1.62, 0.35)
    .absarc(0.42, 0.35, 1.2, 0, Math.PI, false)
    .lineTo(-0.78, -0.82).quadraticCurveTo(-0.8, -1.02, -1.0, -1.05).lineTo(-1.7, -1.05).quadraticCurveTo(-1.85, -1.05, -1.85, -1.2).lineTo(-1.85, -1.35).quadraticCurveTo(-1.85, -1.5, -1.7, -1.5);
  return { r: 2, koerper: [{ shape: s, z0: 0, z1: 0.8 }] };
}
function knopf(farben = false): Teil {
  const riffel = (r: number, n: number, t: number) => {
    const pts: Vector2[] = [];
    for (let i = 0; i < n * 10; i++) { const a = (i / (n * 10)) * TAU; pts.push(P(r - t * Math.pow(Math.abs(Math.cos((a * n) / 2)), 5), a)); }
    return new Shape(pts);
  };
  const zeiger = rrect(0.16, 0.7, 0.07, 0, 0.72);
  const k: Koerper[] = [
    { shape: kreis(1.55) as Shape, z0: 0, z1: 0.2, farbe: farben ? '#12382D' : undefined },
    { shape: riffel(1.3, 18, 0.13), z0: 0.18, z1: 1.15, farbe: farben ? '#FF5A1F' : undefined },
    { shape: kreis(1.06) as Shape, z0: 1.13, z1: 1.28, farbe: farben ? '#F4F5F2' : undefined },
    { shape: zeiger, z0: 1.27, z1: 1.38, farbe: farben ? '#12382D' : undefined },
  ];
  return { r: 1.6, koerper: k };
}
function halter(): Teil {
  // Winkelhalter mit Rohrschelle: Grundplatte, Aufnahme, zwei Rippen
  const platte = mitLoechern(rrect(3.4, 1.9, 0.32), kreis(0.17, -1.35, 0.6, true), kreis(0.17, 1.35, 0.6, true), kreis(0.17, -1.35, -0.6, true), kreis(0.17, 1.35, -0.6, true), kreis(0.46, 0, 0, true));
  return {
    r: 1.9,
    koerper: [
      { shape: platte, z0: 0, z1: 0.26 },
      { shape: mitLoechern(kreis(0.78) as Shape, kreis(0.46, 0, 0, true)), z0: 0.24, z1: 1.3 },
      { shape: rrect(0.5, 0.16, 0.03, -0.95, 0), z0: 0.24, z1: 0.62 },
      { shape: rrect(0.5, 0.16, 0.03, 0.95, 0), z0: 0.24, z1: 0.62 },
    ],
  };
}
function serie(): Teil {
  const koerper: Koerper[] = [];
  const g: Rad = { n: 12, m: 0.085, dicke: 0.3, bohrung: 0.1, nabe: 0.2 };
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) {
    for (const k of rad(g).koerper) koerper.push({ ...k, z1: k.z0 > 0.1 ? 0.42 : k.z1, shape: verschoben(k.shape, x * 1.28, y * 1.28) });
  }
  return { r: 1.95, koerper };
}
function verschoben(s: Shape, x: number, y: number) {
  const v = new Vector2(x, y);
  const n = new Shape(s.getPoints(14).map((p) => p.clone().add(v)));
  n.holes.push(...s.holes.map((h) => new Path(h.getPoints(14).map((p) => p.clone().add(v)))));
  return n;
}
function vorrichtung(): Teil {
  // Grundplatte mit zwei Backen, dazwischen das Werkstück
  const platte = mitLoechern(rrect(3.6, 2.2, 0.22), kreis(0.15, -1.55, 0.85, true), kreis(0.15, 1.55, 0.85, true), kreis(0.15, -1.55, -0.85, true), kreis(0.15, 1.55, -0.85, true));
  const backe = (v: number) => {
    const s = new Shape();
    s.moveTo(v * 1.45, -0.8).lineTo(v * 1.45, 0.8).lineTo(v * 0.55, 0.8).lineTo(v * 0.55, 0.42);
    s.absarc(0, 0, 0.7, v > 0 ? Math.asin(0.6) : Math.PI - Math.asin(0.6), v > 0 ? -Math.asin(0.6) : Math.PI + Math.asin(0.6), v > 0);
    s.lineTo(v * 0.55, -0.8);
    return s;
  };
  return {
    r: 1.95,
    koerper: [
      { shape: platte, z0: 0, z1: 0.24 },
      { shape: backe(1), z0: 0.22, z1: 0.85 },
      { shape: backe(-1), z0: 0.22, z1: 0.85 },
      { shape: mitLoechern(kreis(0.62) as Shape, kreis(0.3, 0, 0, true)), z0: 0.22, z1: 1.35, farbe: '#F1F2EF' },
    ],
  };
}

export const HAUPT: Rad = { n: 16, m: 0.23, dicke: 0.52, bohrung: 0.27, nabe: 0.56, fenster: 5 };
export const teile: Record<string, () => Teil> = {
  zahnrad: () => rad(HAUPT),
  ersatzteil: haken,
  bruch: () => ({ ...rad(HAUPT, true) }),
  scan: () => knopf(),
  cad: halter,
  serie,
  vorrichtung,
  mehrfarb: () => knopf(true),
};

/** Drehknopf aus Maßen in Millimetern, für den Konfigurator auf der CAD-Seite. */
export function massKnopf(w: { d: number; h: number; bohrung: number; rippen: number }): Teil {
  const k = 1 / 15, r = (w.d / 2) * k, h = w.h * k, b = (w.bohrung / 2) * k;
  const pts: Vector2[] = [], je = 8;
  for (let i = 0; i < w.rippen * je; i++) { const a = (i / (w.rippen * je)) * TAU; pts.push(P(r - 0.075 * Math.pow(Math.abs(Math.cos((a * w.rippen) / 2)), 4), a)); }
  // Bohrung mit Abflachung: D-Welle
  const loch = () => { const l = new Path(), a = 0.72; l.absarc(0, 0, b, Math.PI / 2 + a, Math.PI / 2 - a + TAU, false); l.closePath(); return l; };
  return { r: 2, koerper: [
    { shape: mitLoechern(kreis(r * 1.08) as Shape, loch()), z0: 0, z1: 0.14 },
    { shape: mitLoechern(new Shape(pts), loch()), z0: 0.14, z1: h },
  ] };
}
