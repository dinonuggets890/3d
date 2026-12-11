/** Kopfbereich der Leistungsseiten: Modell druckt, scannt oder dreht sich als Drahtgitter. */
import { createStage } from '../engine/stage';
import { still, whenVisible } from '../motion';

export default function show(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const mode = (root.dataset.mode || 'layers') as 'layers' | 'points' | 'wire';
  const st = createStage(canvas, {
    model: root.dataset.model || 'zirbel',
    mode,
    slicer: root.dataset.slicer === '1',
    mat: { base: root.dataset.color || '#2E8B47' },
    progress: mode === 'layers' ? 0 : 1,
    nozzle: mode === 'layers',
    pitch: 0.55,
  });
  let visible = false;
  whenVisible(root, (v) => { visible = v; });
  const cycle = () => (mode === 'points' ? st.scan(3.8) : mode === 'layers' ? st.print(8) : undefined);
  cycle();
  if (mode !== 'wire') setInterval(() => { if (visible && !still()) cycle(); }, mode === 'points' ? 6500 : 12000);
}
