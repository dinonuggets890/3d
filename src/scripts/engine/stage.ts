/**
 * Bühne: Canvas mit Drehen per Zeiger und Tastatur, Ein-/Ausblenden zwischen
 * Ansichten, Druck- und Scananimation. Zeichnet nur, wenn sich etwas ändert.
 */
import { Renderer, type Mode, type Mat } from './render';
import { model } from './models';
import { still, onMotion, whenVisible, css } from '../motion';

export interface StageState {
  model: string;
  mode: Mode;
  progress: number;
  sweep: number;
  mat: Mat;
  slicer: boolean;
  infill: boolean;
  nozzle: boolean;
  plate: boolean;
  crack: boolean;
  yaw: number;
  pitch: number;
  zoom: number;
}

export function createStage(canvas: HTMLCanvasElement, init: Partial<StageState> = {}, onFrame?: (s: StageState) => void) {
  const R = new Renderer(canvas);
  const s: StageState = {
    model: 'zirbel', mode: 'layers', progress: 1, sweep: 1, mat: { base: '#2E8B47' },
    slicer: false, infill: true, nozzle: true, plate: true, crack: false,
    yaw: 0.7, pitch: 0.6, zoom: 1, ...init,
  };
  let prev: { mode: Mode; t: number } | null = null;
  let visible = false;
  let raf = 0;
  let last = 0;
  let vel = 0;
  let dragging = false;
  let autoSpin = true;
  let printing: null | { from: number; to: number; dur: number; t: number } = null;
  let scanning: null | { dur: number; t: number } = null;
  let dirty = true;
  let ink = '#1B1D1F', accent = '#FF6A3D';

  // Canvas trägt color: var(--ink), so löst der Browser light-dark() auf
  const readColors = () => {
    ink = getComputedStyle(canvas).color || ink;
    accent = css('--hot', canvas) || accent;
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    let busy = false;
    const calm = still();
    if (!dragging) {
      if (Math.abs(vel) > 0.0004) { s.yaw += vel; vel *= 0.93; busy = true; }
      else if (autoSpin && !calm) { s.yaw += dt * 0.22; busy = true; }
    }
    if (printing) {
      printing.t += dt / printing.dur;
      const k = Math.min(1, printing.t);
      s.progress = printing.from + (printing.to - printing.from) * k;
      if (k >= 1) printing = null;
      busy = true;
    }
    if (scanning) {
      scanning.t += dt / scanning.dur;
      s.sweep = Math.min(1, scanning.t);
      if (scanning.t >= 1) scanning = null;
      busy = true;
    }
    if (prev) { prev.t += dt / 0.45; if (prev.t >= 1) prev = null; busy = true; }
    render();
    onFrame?.(s);
    if ((busy || dirty) && visible) loop();
    dirty = false;
  };
  const loop = () => { if (!raf) raf = requestAnimationFrame(frame); };

  const render = () => {
    const m = model(s.model);
    R.clear();
    const base = { progress: s.progress, sweep: s.sweep, mat: s.mat, ink, accent, slicer: s.slicer, infill: s.infill, crack: s.crack };
    const view = { yaw: s.yaw, pitch: s.pitch, zoom: s.zoom };
    if (prev) {
      const k = prev.t * prev.t * (3 - 2 * prev.t);
      R.draw(m, view, { ...base, mode: prev.mode, alpha: 1 - k, plate: s.plate, nozzle: false, progress: prev.mode === 'layers' ? Math.max(s.progress, 0.999) : s.progress });
      R.draw(m, view, { ...base, mode: s.mode, alpha: k, plate: false, nozzle: s.nozzle && s.mode === 'layers' });
    } else {
      R.draw(m, view, { ...base, mode: s.mode, plate: s.plate, nozzle: s.nozzle && s.mode === 'layers' });
    }
  };

  const ro = new ResizeObserver(() => { R.resize(); readColors(); dirty = true; loop(); });
  ro.observe(canvas);
  whenVisible(canvas, (v) => { visible = v; if (v) { last = 0; loop(); } }, '100px');
  onMotion(() => { dirty = true; loop(); });
  new MutationObserver(() => { readColors(); dirty = true; loop(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readColors(); dirty = true; loop(); });

  // Drehen mit Zeiger
  let px = 0, py = 0, lastDx = 0;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; autoSpin = false; px = e.clientX; py = e.clientY; vel = 0;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('grab');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - px, dy = e.clientY - py;
    px = e.clientX; py = e.clientY;
    s.yaw += dx * 0.011;
    s.pitch = Math.max(0.22, Math.min(1.18, s.pitch + dy * 0.006));
    lastDx = dx * 0.011;
    dirty = true; loop();
  });
  const end = () => { if (!dragging) return; dragging = false; vel = still() ? 0 : lastDx; canvas.classList.remove('grab'); loop(); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('keydown', (e) => {
    const k = e.key;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '-'].includes(k)) return;
    e.preventDefault(); autoSpin = false;
    if (k === 'ArrowLeft') s.yaw -= 0.15;
    if (k === 'ArrowRight') s.yaw += 0.15;
    if (k === 'ArrowUp') s.pitch = Math.max(0.22, s.pitch - 0.08);
    if (k === 'ArrowDown') s.pitch = Math.min(1.18, s.pitch + 0.08);
    if (k === '+') s.zoom = Math.min(1.6, s.zoom + 0.1);
    if (k === '-') s.zoom = Math.max(0.6, s.zoom - 0.1);
    dirty = true; loop();
  });

  readColors();
  return {
    state: s,
    set(p: Partial<StageState>) {
      if (p.mode && p.mode !== s.mode) prev = still() ? null : { mode: s.mode, t: 0 };
      Object.assign(s, p);
      dirty = true; loop();
    },
    print(dur = 6, from = 0) {
      if (still()) { s.progress = 1; printing = null; } else { s.progress = from; printing = { from, to: 1, dur, t: 0 }; }
      dirty = true; loop();
    },
    scan(dur = 3.2) {
      if (still()) { s.sweep = 1; scanning = null; } else { s.sweep = 0; scanning = { dur, t: 0 }; }
      dirty = true; loop();
    },
    stopPrint() { printing = null; },
    spin(on: boolean) { autoSpin = on; loop(); },
    refresh() { readColors(); dirty = true; loop(); },
  };
}
export type Stage = ReturnType<typeof createStage>;
