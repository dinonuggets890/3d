/** Druckvorschau: Teil, Ansicht, Material und Schichten frei wählbar. */
import { createStage } from '../engine/stage';
import { model } from '../engine/models';

interface M { id: string; name: string; farbe: string; speckle: boolean }
const NAMES: Record<string, string> = { points: 'Scan', wire: 'CAD', layers: 'Druck', slicer: 'Slicer' };

export default function engine(root: HTMLElement) {
  const mats: M[] = JSON.parse(root.dataset.mats || '[]');
  const canvas = root.querySelector('canvas')!;
  const live = root.querySelector('[data-live]')!;
  const hudMode = root.querySelector('[data-hud-mode]')!;
  const hudLayer = root.querySelector('[data-hud-layer]')!;
  const hudTotal = root.querySelector('[data-hud-total]')!;
  const range = root.querySelector<HTMLInputElement>('[data-layer]')!;
  let matId = mats[0]?.id ?? 'pla';
  let viewMode = root.dataset.mode || 'layers';
  const matOf = (id: string) => {
    const m = mats.find((x) => x.id === id) ?? mats[0];
    return { base: m?.farbe ?? '#2E8B47', speckle: m?.speckle, gloss: id === 'petg' ? 0.6 : 0.2 };
  };
  let lastLayer = -1;
  const stage = createStage(canvas, {
    model: root.dataset.model || 'zirbel',
    mode: viewMode === 'slicer' ? 'layers' : (viewMode as 'points' | 'wire' | 'layers'),
    slicer: viewMode === 'slicer',
    mat: matOf(matId),
    progress: 0,
  }, (s) => {
    const n = model(s.model).layers.length;
    const l = Math.round(s.progress * n);
    if (l !== lastLayer) {
      lastLayer = l;
      hudLayer.textContent = String(l).padStart(3, '0');
      hudTotal.textContent = String(n).padStart(3, '0');
      if (document.activeElement !== range) range.value = String(Math.round(s.progress * 100));
    }
  });

  const say = () => {
    const m = model(stage.state.model);
    const mat = mats.find((x) => x.id === matId)?.name ?? '';
    live.textContent = `${m.name}, Ansicht ${NAMES[viewMode]}, Material ${mat}.`;
    hudMode.textContent = NAMES[viewMode];
  };
  const press = (sel: string, attr: string, val: string) =>
    root.querySelectorAll<HTMLButtonElement>(sel).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute(attr) === val)));

  root.querySelectorAll<HTMLButtonElement>('[data-model]').forEach((b) => b.addEventListener('click', () => {
    press('[data-model]', 'data-model', b.dataset.model!);
    stage.set({ model: b.dataset.model! });
    if (viewMode === 'points') stage.scan(); else if (viewMode !== 'wire') stage.print(5);
    say();
  }));
  root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    viewMode = b.dataset.mode!;
    press('[data-mode]', 'data-mode', viewMode);
    const mode = viewMode === 'slicer' ? 'layers' : (viewMode as 'points' | 'wire' | 'layers');
    stage.set({ mode, slicer: viewMode === 'slicer' });
    if (mode === 'points') stage.scan();
    say();
  }));
  root.querySelectorAll<HTMLButtonElement>('[data-mat]').forEach((b) => b.addEventListener('click', () => {
    matId = b.dataset.mat!;
    press('[data-mat]', 'data-mat', matId);
    stage.set({ mat: matOf(matId) });
    say();
  }));
  range.addEventListener('input', () => {
    stage.stopPrint();
    stage.set({ progress: +range.value / 100 });
  });
  root.querySelector('[data-print]')?.addEventListener('click', () => {
    if (viewMode === 'points' || viewMode === 'wire') {
      viewMode = 'layers';
      press('[data-mode]', 'data-mode', 'layers');
      stage.set({ mode: 'layers', slicer: false });
    }
    stage.print(6);
    say();
  });
  root.querySelector('[data-reset]')?.addEventListener('click', () => {
    stage.set({ yaw: 0.7, pitch: 0.6, zoom: 1 });
    stage.spin(true);
  });
  say();
  if (viewMode === 'points') stage.scan(); else stage.print(6);
}
