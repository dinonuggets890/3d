/** Parametrisches Modell: Regler ändern Zeichnung und 3D-Modell gleichzeitig (Ereignis "zeig:form" an show.ts). */
import { zeichnung, type Knopf } from '../../lib/knopf-zeichnung';
import { massKnopf } from '../gl/teile';

export default function cad(root: HTMLElement) {
  const inputs = [...root.querySelectorAll<HTMLInputElement>('[data-p]')];
  const body = root.querySelector<SVGPathElement>('[data-body]')!;
  const bore = root.querySelector<SVGPathElement>('[data-bore]')!;
  const axis = root.querySelector<SVGPathElement>('[data-axis]')!;
  const dims = root.querySelector<SVGGElement>('[data-dims]')!;
  const cssD = CSS.supports('d', 'path("M0 0")');
  const setD = (el: SVGPathElement, d: string) => (cssD ? el.style.setProperty('d', `path("${d}")`) : el.setAttribute('d', d));
  let raf = 0;
  const update = () => {
    raf = 0;
    const w = Object.fromEntries(inputs.map((i) => [i.dataset.p!, +i.value])) as unknown as Knopf;
    root.dataset.form = JSON.stringify(w);
    root.dispatchEvent(new CustomEvent('zeig:form', { detail: massKnopf(w) }));
    const z = zeichnung(w);
    setD(body, z.body);
    setD(bore, z.bore);
    axis.setAttribute('d', z.axis);
    dims.innerHTML = z.dims;
  };
  inputs.forEach((i) => i.addEventListener('input', () => {
    const out = root.querySelector(`[data-out="${i.dataset.p}"]`);
    if (out) out.textContent = `${i.value} ${i.dataset.unit}`;
    if (!raf) raf = requestAnimationFrame(update);
  }));
}
