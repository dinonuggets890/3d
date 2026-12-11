/** Goldener Winkel: Punkte neu verteilen, wenn sich der Winkel ändert. */
const GOLD = 137.508;
export default function phyllo(root: HTMLElement) {
  const input = root.querySelector<HTMLInputElement>('[data-a]')!;
  const out = root.querySelector('[data-out]')!;
  const say = root.querySelector('[data-say]')!;
  const dots = [...root.querySelectorAll<SVGCircleElement>('circle')];
  let raf = 0;
  const draw = () => {
    raf = 0;
    const deg = +input.value;
    out.textContent = `${deg.toFixed(1).replace('.', ',')}°`;
    dots.forEach((c, i) => {
      const a = (i * deg * Math.PI) / 180, r = 8.6 * Math.sqrt(i + 0.6);
      c.setAttribute('cx', (150 + Math.cos(a) * r).toFixed(1));
      c.setAttribute('cy', (150 + Math.sin(a) * r).toFixed(1));
    });
    const d = Math.abs(deg - GOLD);
    say.textContent = d < 0.05
      ? 'Goldener Winkel: Jede Schuppe sitzt so, dass keine genau über einer anderen liegt. Es entstehen zwei gegenläufige Spiralen.'
      : d < 0.6
        ? 'Fast. Schon kleine Abweichungen lassen Lücken entstehen.'
        : 'Bei diesem Winkel stapeln sich die Punkte in Strahlen. Es bleiben Lücken, das Muster wird unruhig.';
  };
  const set = (v: number) => { input.value = String(v); draw(); };
  input.addEventListener('input', () => { if (!raf) raf = requestAnimationFrame(draw); });
  root.querySelector('[data-gold]')?.addEventListener('click', () => set(GOLD));
  root.querySelector('[data-even]')?.addEventListener('click', () => set(135));
}
