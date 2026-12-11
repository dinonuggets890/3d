/** Materialprüfstand: Prüfung, Proben und Regler ändern die schematische Darstellung. */
import { bahn, TESTS, type Probe, type Test } from '../../lib/pruefstand';

export default function lab(root: HTMLElement) {
  const probes: Probe[] = JSON.parse(root.dataset.mats || '[]');
  const ga = root.querySelector<SVGGElement>('[data-a]')!;
  const gb = root.querySelector<SVGGElement>('[data-b]')!;
  const range = root.querySelector<HTMLInputElement>('[data-l]')!;
  const rlabel = root.querySelector('[data-rlabel]')!;
  const rout = root.querySelector('[data-rout]')!;
  const ticks = root.querySelector('[data-ticks]')!;
  const outA = root.querySelector('[data-out="a"]')!;
  const outB = root.querySelector('[data-out="b"]')!;
  const selA = root.querySelector<HTMLSelectElement>('[data-sel="a"]')!;
  const selB = root.querySelector<HTMLSelectElement>('[data-sel="b"]')!;
  let test: Test = 'biegen';
  let raf = 0, lastA = '', lastB = '';
  const draw = () => {
    raf = 0;
    const L = +range.value / 100;
    const t = TESTS[test];
    rlabel.textContent = t.regler;
    rout.textContent = t.stufen[Math.min(2, Math.floor(L * 3))];
    ticks.innerHTML = t.stufen.map((s) => `<span>${s}</span>`).join('');
    root.style.setProperty('--k', String(L));
    const pa = probes.find((p) => p.id === selA.value)!, pb = probes.find((p) => p.id === selB.value)!;
    const A = bahn(pa, test, L, 74), B = bahn(pb, test, L, 214);
    // Ein gebrochener Balken fällt nur einmal, nicht bei jeder Reglerbewegung
    if (A.svg !== lastA) { ga.innerHTML = A.svg; lastA = A.svg; }
    if (B.svg !== lastB) { gb.innerHTML = B.svg; lastB = B.svg; }
    outA.textContent = A.text;
    outB.textContent = B.text;
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(draw); };
  root.querySelectorAll<HTMLButtonElement>('[data-t]').forEach((b) => b.addEventListener('click', () => {
    test = b.dataset.t as Test;
    root.dataset.test = test;
    root.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    queue();
  }));
  range.addEventListener('input', queue);
  selA.addEventListener('change', queue);
  selB.addEventListener('change', queue);
  draw();
}
