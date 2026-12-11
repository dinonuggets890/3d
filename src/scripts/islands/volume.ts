/** Bauraum-Check: isometrischer Würfel, Teil als Quader, Teilung bei Übermaß. */
const BAU = 256;
const S = 0.42; // Pixel je mm
const iso = (x: number, y: number, z: number): [number, number] => [
  (x - y) * Math.cos(Math.PI / 6) * S,
  (x + y) * Math.sin(Math.PI / 6) * S - z * S,
];
const pt = (p: [number, number]) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

function box(x0: number, y0: number, z0: number, L: number, B: number, H: number, cls = '') {
  const P = (x: number, y: number, z: number) => pt(iso(x0 + x - BAU / 2, y0 + y - BAU / 2, z0 + z));
  const top = [P(0, 0, H), P(L, 0, H), P(L, B, H), P(0, B, H)];
  const right = [P(L, 0, 0), P(L, B, 0), P(L, B, H), P(L, 0, H)];
  const front = [P(0, B, 0), P(L, B, 0), P(L, B, H), P(0, B, H)];
  return `<g class="${cls}"><polygon class="f2" points="${right.join(' ')}"/><polygon class="f1" points="${front.join(' ')}"/><polygon class="f3" points="${top.join(' ')}"/></g>`;
}

export default function volume(root: HTMLElement) {
  const cube = root.querySelector('[data-cube]')!;
  const parts = root.querySelector('[data-parts]')!;
  const verdict = root.querySelector<HTMLElement>('[data-verdict]')!;
  const inputs = [...root.querySelectorAll<HTMLInputElement>('[data-d]')];

  // Bauraum
  const c = (x: number, y: number, z: number) => iso(x - BAU / 2, y - BAU / 2, z);
  const E = (a: [number, number, number], b: [number, number, number], back = false) => {
    const p = c(...a), q = c(...b);
    return `<line class="edge${back ? ' back' : ''}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`;
  };
  const B = BAU;
  cube.innerHTML = [
    E([0, 0, 0], [B, 0, 0], true), E([0, 0, 0], [0, B, 0], true), E([0, 0, 0], [0, 0, B], true),
    E([B, 0, 0], [B, B, 0]), E([0, B, 0], [B, B, 0]), E([B, 0, 0], [B, 0, B]), E([0, B, 0], [0, B, B]), E([B, B, 0], [B, B, B]),
    E([0, 0, B], [B, 0, B]), E([0, 0, B], [0, B, B]), E([B, 0, B], [B, B, B]), E([0, B, B], [B, B, B]),
  ].join('') + (() => { const p = c(B, B / 2, 0); return `<text class="lbl" x="${p[0] + 8}" y="${p[1] + 14}">256 mm</text>`; })();

  const render = () => {
    const d = inputs.map((i) => Math.max(1, Math.min(2000, +i.value || 1)));
    // Teil so legen, dass die längste Seite in X liegt
    const [L, Bb, H] = [...d].sort((a, b) => b - a);
    const n = [L, Bb, H].map((v) => Math.ceil(v / BAU));
    const total = n[0] * n[1] * n[2];
    let svg = '';
    if (total === 1) {
      svg = box((BAU - L) / 2, (BAU - Bb) / 2, 0, L, Bb, H);
      verdict.textContent = 'Passt in einem Stück.';
      verdict.classList.remove('split');
    } else {
      // Erstes Segment im Bauraum, Rest daneben angedeutet
      const segL = L / n[0], segB = Bb / n[1], segH = H / n[2];
      for (let k = n[2] - 1; k >= 0; k--)
        for (let j = n[1] - 1; j >= 0; j--)
          for (let i = n[0] - 1; i >= 0; i--) {
            const inside = i === 0 && j === 0 && k === 0;
            svg += box((BAU - segL) / 2 + i * (segL + 14), (BAU - segB) / 2 + j * (segB + 14), k * (segH + 14), segL, segB, segH, inside ? '' : 'over');
          }
      verdict.textContent = `Zu groß für ein Stück. Etwa ${total} Teile, danach verschraubt oder verklebt.`;
      verdict.classList.add('split');
    }
    parts.innerHTML = svg;
    const scale = Math.min(1, 300 / ((Math.max(L, Bb) * n[0]) * 0.9 * S + 200));
    (parts as SVGGElement).style.transform = `scale(${scale.toFixed(3)})`;
    (cube as SVGGElement).style.transform = `scale(${scale.toFixed(3)})`;
  };
  inputs.forEach((i) => i.addEventListener('input', render));
  render();
}
