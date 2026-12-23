/**
 * Wie ein Material im 3D-Bild wirkt: Farbfeld dahinter, Teilfarbe, Glanz und Fasern.
 * Bekannte Namen haben eine feste Farbwelt. Neue Materialien aus dem Editor bekommen eine aus der Reihe.
 */
export interface Bild { grund: string; ton: 'hell' | 'dunkel'; farbe: string; rauh: number; lack: number; faser: number }
const WELT: Record<string, Partial<Bild>> = {
  pla: { grund: '#CFE5D6', farbe: '#1F7A4D', rauh: 0.42, lack: 0.15 },
  petg: { grund: '#BFD8E6', farbe: '#1D6FA3', rauh: 0.16, lack: 1 },
  'petg-cf': { grund: '#8FBDD6' },
  abs: { grund: '#33524A', farbe: '#A9B0AC' },
  'abs-cf': { grund: '#9DB8AC' },
  asa: { grund: '#124132', farbe: '#F1F0EA' },
  'asa-cf': { grund: '#F2B632' },
  'pa6-cf': { grund: '#8FD3B6' },
  'pa6-gf': { grund: '#1F4C6B', farbe: '#D9CFB4' },
  tpu: { grund: '#0B1F18', farbe: '#FF5A1F', rauh: 0.72 },
};
const REIHE = ['#CFE5D6', '#BFD8E6', '#124132', '#F2B632', '#33524A'];
const hell = (c: string) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255; };
const lang = (c: string) => (c.length === 4 ? `#${[...c.slice(1)].map((x) => x + x).join('')}` : c.slice(0, 7));

export function materialbild(v: { id: string; name: string; farbe: string }, i: number): Bild {
  const w = WELT[v.id] ?? {};
  const faser = /cf\b/i.test(v.name) ? 1 : /gf\b/i.test(v.name) ? 0.7 : 0;
  const grund = w.grund ?? REIHE[i % REIHE.length];
  let farbe = w.farbe ?? (faser === 1 ? '#202422' : lang(v.farbe));
  // Teil muss sich vom Grund abheben
  if (Math.abs(hell(farbe) - hell(grund)) < 0.12) farbe = hell(grund) > 0.5 ? '#202422' : '#F1F0EA';
  return { grund, farbe, faser, ton: hell(grund) > 0.5 ? 'hell' : 'dunkel', rauh: w.rauh ?? (faser ? 0.7 : 0.55), lack: w.lack ?? 0 };
}
