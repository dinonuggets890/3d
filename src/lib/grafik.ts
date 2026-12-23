/** Kleine Helfer für die Grafiken der Leistungen: Ablauf als CSS und Körper in isometrischer Ansicht. */

/**
 * Ablauf aus Zeitpunkten in Sekunden. Die Klasse trägt das letzte Bild auch als Grundzustand:
 * ohne Bewegung und beim Drucken steht das fertige Bild da.
 */
export function ablaufCss(name: string, dauer: number, stand: [number, string][]) {
  const pct = (t: number) => `${Math.round((t / dauer) * 100000) / 1000}%`;
  const ende = stand[stand.length - 1][1];
  return `@keyframes ${name}{${stand.map(([t, css], i) => `${i === 0 && t > 0 ? '0%,' : ''}${pct(t)}${i === stand.length - 1 && t < dauer ? ',100%' : ''}{${css}}`).join('')}}.${name}{${ende};animation:${name} ${dauer}s linear both}`;
}
export const WEICH = ';animation-timing-function:cubic-bezier(.77,0,.175,1)';
export const AUS = ';animation-timing-function:cubic-bezier(.23,1,.32,1)';

export type P2 = [number, number];
const r1 = (n: number) => Math.round(n * 10) / 10;
export const iso = (x: number, y: number, z: number): P2 => [r1((x - y) * 0.866), r1(-(x + y) * 0.5 - z)];
const pfad = (p: P2[]) => `M${p.map((q) => q.join(' ')).join('L')}Z`;

/** Grundriss von z0 bis z1 hochgezogen. Liefert die sichtbaren Flächen, hinten zuerst, oben zuletzt. */
export function koerper(plan: P2[], z0: number, z1: number) {
  const flaeche = plan.reduce((s, p, i) => { const q = plan[(i + 1) % plan.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const seiten = plan
    .map((p, i) => {
      const q = plan[(i + 1) % plan.length];
      const nx = (q[1] - p[1]) * Math.sign(flaeche), ny = -(q[0] - p[0]) * Math.sign(flaeche);
      return { p, q, nx, ny, tiefe: Math.min(p[0] + p[1], q[0] + q[1]) };
    })
    .filter((s) => s.nx + s.ny < -0.01)
    .sort((a, b) => b.tiefe - a.tiefe)
    .map(({ p, q, nx, ny }) => ({ k: Math.abs(nx) > Math.abs(ny) ? 'fl' : 'fr', d: pfad([iso(...p, z0), iso(...q, z0), iso(...q, z1), iso(...p, z1)]) }));
  return [...seiten, { k: 'fo', d: pfad(plan.map((p) => iso(...p, z1))) }];
}
/** Raum über einem Grundriss: Umriss aller Flächen, als Ausschnitt für ein Teil, das von oben einfährt */
export const schacht = (plan: P2[], z0: number, z1: number) =>
  [pfad(plan.map((p) => iso(...p, z0))), pfad(plan.map((p) => iso(...p, z1))), ...plan.map((p, i) => { const q = plan[(i + 1) % plan.length]; return pfad([iso(...p, z0), iso(...q, z0), iso(...q, z1), iso(...p, z1)]); })];
