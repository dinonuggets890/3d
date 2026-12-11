/** Hilfen für Materialwerte: Stufen 1 bis 3, Bereiche oder "hängt ab" (null). */
export type Stufe = number | [number, number] | null;
export const ACHSEN = [
  { key: 'steifigkeit', label: 'Steifigkeit' },
  { key: 'zaehigkeit', label: 'Zähigkeit' },
  { key: 'waerme', label: 'Wärme' },
  { key: 'aussen', label: 'Außen/UV' },
  { key: 'flexibilitaet', label: 'Flexibilität' },
  { key: 'masshaltigkeit', label: 'Maßhaltigkeit' },
] as const;
export const span = (v: Stufe): [number, number] => (v === null ? [1, 3] : Array.isArray(v) ? v : [v, v]);
export const wort = (v: Stufe) => {
  if (v === null) return 'je nach Grundmaterial';
  const w = ['', 'niedrig', 'mittel', 'hoch'];
  const [a, b] = span(v);
  return a === b ? w[a] : `${w[a]} bis ${w[b]}`;
};
export const radarPoints = (vals: number[], cx = 150, cy = 150, R = 104) =>
  vals.map((v, i) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / vals.length;
    const r = (R * v) / 3;
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');
