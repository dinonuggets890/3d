/** Druckraum: isometrischer Quader in echter Größe, Teil darin, Teilung bei Übermaß. */
type P3 = [number, number, number];
const pt = (p: [number, number]) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

export default function volume(root: HTMLElement) {
  const raum = JSON.parse(root.dataset.raum!) as P3, [X, Y, Z] = raum;
  const S = 107 / Math.max(...raum); // Pixel je mm
  const iso = (x: number, y: number, z: number): [number, number] => [(x - X / 2 - (y - Y / 2)) * 0.866 * S, (x - X / 2 + y - Y / 2) * 0.5 * S - z * S];
  const teil = (x0: number, y0: number, z0: number, L: number, B: number, H: number, cls = '') => {
    const f = (c: string, ...e: P3[]) => `<polygon class="${c}" points="${e.map(([x, y, z]) => pt(iso(x0 + x, y0 + y, z0 + z))).join(' ')}"/>`;
    return `<g class="${cls}">${f('f2', [L, 0, 0], [L, B, 0], [L, B, H], [L, 0, H])}${f('f1', [0, B, 0], [L, B, 0], [L, B, H], [0, B, H])}${f('f3', [0, 0, H], [L, 0, H], [L, B, H], [0, B, H])}</g>`;
  };
  const kante = (a: P3, b: P3, hinten = false) => { const p = iso(...a), q = iso(...b); return `<line class="edge${hinten ? ' back' : ''}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`; };
  const cube = root.querySelector<SVGGElement>('[data-cube]')!, parts = root.querySelector<SVGGElement>('[data-parts]')!;
  const urteil = root.querySelector<HTMLElement>('[data-verdict]')!;
  const felder = [...root.querySelectorAll<HTMLInputElement>('[data-d]')];
  const l = iso(X, Y / 2, 0);
  cube.innerHTML = [
    kante([0, 0, 0], [X, 0, 0], true), kante([0, 0, 0], [0, Y, 0], true), kante([0, 0, 0], [0, 0, Z], true),
    kante([X, 0, 0], [X, Y, 0]), kante([0, Y, 0], [X, Y, 0]), kante([X, 0, 0], [X, 0, Z]), kante([0, Y, 0], [0, Y, Z]), kante([X, Y, 0], [X, Y, Z]),
    kante([0, 0, Z], [X, 0, Z]), kante([0, 0, Z], [0, Y, Z]), kante([X, 0, Z], [X, Y, Z]), kante([0, Y, Z], [X, Y, Z]),
  ].join('') + `<text class="lbl" x="${l[0] + 8}" y="${l[1] + 14}">${Y} mm</text>`;

  // Längste Seite des Teils an die längste Seite des Druckraums legen
  const rang = [0, 1, 2].sort((a, b) => raum[b] - raum[a]);
  const zeichne = () => {
    const d = felder.map((i) => Math.max(1, Math.min(2000, +i.value || 1))).sort((a, b) => b - a);
    const m: P3 = [0, 0, 0];
    rang.forEach((achse, i) => (m[achse] = d[i]));
    const n = m.map((v, i) => Math.ceil(v / raum[i])), anzahl = n[0] * n[1] * n[2], s = m.map((v, i) => v / n[i]);
    let svg = '';
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++)
      svg += teil((X - s[0]) / 2 + i * (s[0] + 14), (Y - s[1]) / 2 + j * (s[1] + 14), k * (s[2] + 14), s[0], s[1], s[2], i + j + k ? 'over' : '');
    parts.innerHTML = svg;
    urteil.textContent = anzahl === 1 ? 'Passt in einem Stück.' : `Zu groß für ein Stück. Es werden etwa ${anzahl} Teile, die ich verbinde.`;
    urteil.classList.toggle('split', anzahl > 1);
    // Ausschnitt so wählen, dass alles im Bild bleibt
    const w = Math.max(...n), k = Math.min(1, 1.25 / w);
    cube.style.transform = parts.style.transform = `scale(${k.toFixed(3)})`;
  };
  felder.forEach((i) => i.addEventListener('input', zeichne));
  zeichne();
}
