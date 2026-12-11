/** Parametrisches Modell: Regler ändern Zeichnung und Drahtgitter gleichzeitig. */
import { createStage } from '../engine/stage';
import { knopfParam, defineModel } from '../engine/models';
import { zeichnung, type Knopf } from '../../lib/knopf-zeichnung';

export default function cad(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const inputs = [...root.querySelectorAll<HTMLInputElement>('[data-p]')];
  const body = root.querySelector<SVGPathElement>('[data-body]')!;
  const bore = root.querySelector<SVGPathElement>('[data-bore]')!;
  const axis = root.querySelector<SVGPathElement>('[data-axis]')!;
  const dims = root.querySelector<SVGGElement>('[data-dims]')!;
  const cssD = CSS.supports('d', 'path("M0 0")');
  const werte = () => Object.fromEntries(inputs.map((i) => [i.dataset.p!, +i.value])) as unknown as Knopf;
  const setD = (el: SVGPathElement, d: string) => (cssD ? el.style.setProperty('d', `path("${d}")`) : el.setAttribute('d', d));

  defineModel('param', knopfParam(werte()));
  const stage = createStage(canvas, { model: 'param', mode: 'wire', progress: 1, nozzle: false, plate: true, yaw: 0.7, pitch: 0.62 });

  let raf = 0;
  const update = () => {
    raf = 0;
    const w = werte();
    defineModel('param', knopfParam(w));
    stage.refresh();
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
