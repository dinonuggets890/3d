/** Teile auf der Druckplatte anordnen. Reine Geometrie, keine Zeit- oder Preisangaben. */
export interface Eingabe { n: number; l: number; b: number }
export interface Ergebnis { pro: number; laeufe: number; gedreht: boolean; svg: string }

export function anordnen({ n, l, b }: Eingabe, P = 256, g = 5): Ergebnis {
  const passt = (w: number, h: number) => ({ c: Math.floor((P + g) / (w + g)), r: Math.floor((P + g) / (h + g)) });
  const a = passt(l, b), c = passt(b, l);
  const gedreht = c.c * c.r > a.c * a.r;
  const { c: cols, r: rows } = gedreht ? c : a;
  const w = gedreht ? b : l, h = gedreht ? l : b;
  const pro = cols * rows;
  const laeufe = pro ? Math.ceil(n / pro) : 0;
  const belegt = Math.min(n, pro);
  const x0 = (P - (cols * w + (cols - 1) * g)) / 2;
  const y0 = (P - (rows * h + (rows - 1) * g)) / 2;
  const rr = Math.min(4, w / 5, h / 5).toFixed(1);
  let svg = '';
  for (let i = 0; i < pro; i++) {
    const x = x0 + (i % cols) * (w + g), y = y0 + Math.floor(i / cols) * (h + g);
    const cls = i < belegt ? 'part' : 'part ghost';
    svg += `<rect class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}" rx="${rr}" style="--i:${i}"/>`;
  }
  return { pro, laeufe, gedreht, svg };
}
