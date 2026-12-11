/** Mischpult: Regler bewegen den Zeiger. Gewichte sind grobe Orientierung, keine Kalkulation. */
const GEWICHT: Record<string, number[]> = {
  konstruktion: [0, 2, 4],
  material: [0, 1, 2.5],
  groesse: [0, 1, 2.5],
  menge: [0, 1.2, 2.4],
};

export default function mixer(root: HTMLElement) {
  const inputs = [...root.querySelectorAll<HTMLInputElement>('[data-f]')];
  const needle = root.querySelector<SVGGElement>('[data-needle]')!;
  const level = root.querySelector('[data-level]')!;
  const drivers = root.querySelector('[data-drivers]')!;
  const per = root.querySelector('[data-per]')!;
  const update = () => {
    let sum = 0;
    const treiber: string[] = [];
    inputs.forEach((i) => {
      const v = +i.value;
      const stufen: string[] = JSON.parse(i.dataset.stufen || '[]');
      i.setAttribute('aria-valuetext', stufen[v]);
      const out = root.querySelector(`[data-val="${i.dataset.f}"]`);
      if (out) out.textContent = stufen[v];
      sum += GEWICHT[i.dataset.f!][v];
      if (v === 2) treiber.push(stufen[v]);
    });
    const k = Math.min(1, sum / 11.4);
    needle.style.setProperty('--a', `${(-80 + k * 160).toFixed(1)}deg`);
    level.textContent = k < 0.28 ? 'gering' : k < 0.62 ? 'mittel' : 'hoch';
    drivers.textContent = treiber.length ? `Preistreiber: ${treiber.join(', ')}.` : 'Kein großer Preistreiber dabei.';
    const menge = +(inputs.find((i) => i.dataset.f === 'menge')?.value ?? 0);
    const kon = +(inputs.find((i) => i.dataset.f === 'konstruktion')?.value ?? 0);
    per.textContent = menge > 0 && kon > 0 ? 'Die Konstruktion fällt nur einmal an. Pro Stück wird es mit der Menge meist günstiger.' : '';
  };
  inputs.forEach((i) => i.addEventListener('input', update));
  update();
}
