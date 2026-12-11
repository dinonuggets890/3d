/** Kleinserie: Stückzahl und Teilgröße ändern, Platte und Druckläufe folgen. */
import { anordnen } from '../../lib/platte';

export default function plate(root: HTMLElement) {
  const P = +(root.dataset.platte || 256), g = +(root.dataset.abstand || 5);
  const inputs = [...root.querySelectorAll<HTMLInputElement>('[data-p]')];
  const parts = root.querySelector<SVGGElement>('[data-parts]')!;
  const stack = root.querySelector<HTMLElement>('[data-stack]')!;
  const proEl = root.querySelector('[data-pro]')!;
  const laufEl = root.querySelector('[data-laeufe]')!;
  const live = root.querySelector('[data-live]')!;
  let raf = 0, last = '';
  const update = () => {
    raf = 0;
    const v = Object.fromEntries(inputs.map((i) => [i.dataset.p!, +i.value])) as { n: number; l: number; b: number };
    const e = anordnen(v, P, g);
    if (e.svg !== last) { parts.innerHTML = e.svg; last = e.svg; }
    proEl.textContent = String(e.pro);
    laufEl.textContent = String(e.laeufe);
    stack.innerHTML = Array.from({ length: Math.min(4, Math.max(0, e.laeufe - 1)) }, (_, k) => `<i style="--k:${k + 1}"></i>`).join('');
    live.textContent = `${e.pro} Teile pro Platte${e.gedreht ? ', gedreht angeordnet' : ''}. ${e.laeufe} ${e.laeufe === 1 ? 'Drucklauf' : 'Druckläufe'} für ${v.n} Stück.`;
  };
  inputs.forEach((i) => i.addEventListener('input', () => {
    const out = root.querySelector(`[data-out="${i.dataset.p}"]`);
    if (out) out.textContent = `${i.value} ${i.dataset.unit}`;
    if (!raf) raf = requestAnimationFrame(update);
  }));
  update();
}
