/**
 * Schichtmodelle für die Druckvorschau. Jedes Modell ist ein Stapel von
 * Schichten, jede Schicht ein Außenring plus optionale Löcher (x, y Paare).
 * Einheiten frei, Höhe etwa 0 bis 1 (z nach oben).
 */
export interface Ring { p: Float32Array; hole: boolean }
export interface Layer { z: number; rings: Ring[] }
export interface Model { id: string; name: string; layers: Layer[]; h: number; r: number; seg: number; fit?: { r: number; h: number } }

const TAU = Math.PI * 2;

/** Außenkontur gegen den Uhrzeigersinn, Löcher im Uhrzeigersinn (nonzero) */
function ring(n: number, rf: (a: number) => number, cx = 0, cy = 0, hole = false): Ring {
  const p = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const a = ((hole ? n - i : i) / n) * TAU;
    const r = rf(a);
    p[2 * i] = cx + Math.cos(a) * r;
    p[2 * i + 1] = cy + Math.sin(a) * r;
  }
  return { p, hole };
}

function poly(points: [number, number][], hole = false): Ring {
  const p = new Float32Array(points.length * 2);
  points.forEach(([x, y], i) => { p[2 * i] = x; p[2 * i + 1] = y; });
  return { p, hole };
}

function stack(n: number, h: number, f: (t: number, i: number) => Ring[]): Layer[] {
  const layers: Layer[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    layers.push({ z: (i / n) * h, rings: f(t, i) });
  }
  return layers;
}

const SEG = 96;

/** Zirbelnuss auf Kapitell, wie das Signet */
function zirbel(): Model {
  const H = 1.45;
  const cap = 0.36; // Anteil Kapitell
  const layers = stack(78, H, (t) => {
    const z = t * H;
    if (z < cap) {
      const u = z / cap;
      // Fuß, Blattkranz, Kelch, Abakus mit Voluten
      if (u < 0.2) return [ring(SEG, () => 0.36)];
      if (u < 0.5) return [ring(SEG, (a) => 0.42 * (1 + 0.07 * Math.max(0, Math.cos(8 * a))))];
      if (u < 0.75) return [ring(SEG, (a) => 0.33 * (1 + 0.05 * Math.cos(8 * a)))];
      return [ring(SEG, (a) => {
        const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
        const sq = 0.5 / Math.pow(Math.pow(c, 4) + Math.pow(s, 4), 0.25);
        return sq * (1 - 0.06 * Math.pow(Math.cos(2 * a), 2));
      })];
    }
    const v = (z - cap) / (H - cap);
    const prof = Math.pow(Math.sin(Math.PI * (0.07 + 0.93 * Math.pow(v, 0.88))), 0.62);
    const R = 0.5 * Math.max(prof, 0.06);
    // Schuppen: zwei gegenläufige Spiralen (8 und 13)
    return [ring(SEG, (a) => {
      const s1 = Math.cos(8 * a + v * 26);
      const s2 = Math.cos(13 * a - v * 40);
      return R * (1 + 0.05 * Math.max(s1, s2));
    })];
  });
  return { id: 'zirbel', name: 'Zirbelnuss', layers, h: H, r: 0.55, seg: SEG };
}

/** Drehknopf mit Rändel, D-Welle und Markierung */
function knopf(): Model {
  const H = 0.62;
  const layers = stack(46, H, (t) => {
    const flange = t < 0.12;
    const top = t > 0.86;
    let R = flange ? 0.56 : 0.5;
    if (top) R *= 1 - (t - 0.86) * 1.4;
    const outer = ring(SEG, (a) => {
      let r = R * (flange ? 1 : 1 + 0.03 * Math.cos(30 * a));
      if (top && Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) + Math.PI / 2) < 0.09) r *= 0.82;
      return r;
    });
    if (t > 0.8) return [outer];
    const hole = ring(40, (a) => {
      const r = 0.14;
      const x = Math.cos(a) * r;
      return x > 0.09 ? 0.09 / Math.max(Math.cos(a), 0.01) : r;
    }, 0, 0, true);
    return [outer, hole];
  });
  return { id: 'knopf', name: 'Drehknopf', layers, h: H, r: 0.6, seg: SEG };
}

/** Halteclip: C-Profil mit Lasche und Schraubloch, liegend gedruckt */
function clip(): Model {
  const H = 0.5;
  const pts: [number, number][] = [];
  const R = 0.5, r = 0.35, open = 0.62;
  const a0 = -Math.PI / 2 + open, span = TAU - 2 * open;
  for (let i = 0; i <= 56; i++) { const a = a0 + (i / 56) * span; pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
  for (let i = 56; i >= 0; i--) { const a = a0 + (i / 56) * span; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const body = poly(pts);
  const tab = poly([[-0.2, 0.42], [0.2, 0.42], [0.2, 0.8], [-0.2, 0.8]]);
  const screw = ring(28, () => 0.075, 0, 0.63, true);
  return { id: 'clip', name: 'Halteclip', layers: stack(26, H, () => [body, tab, screw]), h: H, r: 0.82, seg: 114 };
}

/** Zahnrad mit Nabe und Passfedernut */
function zahnrad(): Model {
  const H = 0.42;
  const teeth = 18;
  const layers = stack(34, H, (t) => {
    const hub = t > 0.6;
    const outer = hub
      ? ring(64, () => 0.22)
      : ring(216, (a) => {
          const k = Math.cos(teeth * a);
          return 0.5 * (1 + 0.1 * Math.max(-1, Math.min(1, k * 1.8)));
        });
    const hole = ring(40, (a) => {
      const inKey = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.32;
      return inKey ? 0.13 : 0.1;
    }, 0, 0, true);
    return [outer, hole];
  });
  return { id: 'zahnrad', name: 'Zahnrad', layers, h: H, r: 0.58, seg: 216 };
}

/** Parametrischer Drehknopf für die CAD-Seite. Maße in Millimetern. */
export interface KnopfMass { d: number; h: number; bohrung: number; rippen: number }
const MM = 1 / 48;
export function knopfParam({ d, h, bohrung, rippen }: KnopfMass): Model {
  const R0 = (d / 2) * MM, H = h * MM, rb = (bohrung / 2) * MM;
  const n = Math.max(10, Math.round(h * 1.2));
  const layers = stack(n, H, (t) => {
    const flange = t < 0.14;
    const top = t > 0.84;
    let R = flange ? R0 * 1.1 : R0;
    if (top) R *= 1 - (t - 0.84) * 1.3;
    const outer = ring(SEG, (a) => R * (flange ? 1 : 1 + 0.035 * Math.cos(rippen * a)));
    if (t > 0.78) return [outer];
    const flat = rb * 0.62;
    const hole = ring(40, (a) => (Math.cos(a) * rb > flat ? flat / Math.max(Math.cos(a), 0.01) : rb), 0, 0, true);
    return [outer, hole];
  });
  return { id: 'param', name: 'Drehknopf', layers, h: H, r: R0 * 1.12, seg: SEG, fit: { r: 30 * MM * 1.12, h: 34 * MM } };
}

const cache: Record<string, Model> = {};
export const defineModel = (id: string, m: Model) => { cache[id] = m; };
const makers: Record<string, () => Model> = { zirbel, knopf, clip, zahnrad };
export const model = (id: string): Model => (cache[id] ??= (makers[id] ?? zirbel)());
export const modelIds = Object.keys(makers);
