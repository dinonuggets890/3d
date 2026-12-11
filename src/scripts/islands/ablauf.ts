/** Ablauf: Das Teil im Canvas folgt den Schritten beim Scrollen. */
import { createStage } from '../engine/stage';
import { still } from '../motion';

const GRAU = { base: '#9AA0A6' };
const GRUEN = { base: '#2E8B47', gloss: 0.3 };

export default function ablauf(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const stage = createStage(canvas, { model: 'knopf', mode: 'layers', progress: 1, mat: GRAU, crack: true, nozzle: false, pitch: 0.62 });
  const steps = [...root.querySelectorAll<HTMLElement>('.step')];
  const num = root.querySelector('[data-step-num]')!;
  const name = root.querySelector('[data-step-name]')!;
  let active = '';
  const druck = root.querySelector<HTMLElement>('[data-step="druck"]');

  const activate = (el: HTMLElement) => {
    const id = el.dataset.step!;
    if (id === active) return;
    active = id;
    steps.forEach((s) => s.classList.toggle('on', s === el));
    num.textContent = String(+el.dataset.i! + 1).padStart(2, '0');
    name.textContent = el.querySelector('h3')!.textContent!.trim();
    root.classList.toggle('fit', id === 'passprobe');
    root.style.setProperty('--prog', String((+el.dataset.i! + 1) / steps.length));
    switch (id) {
      case 'anfrage':
      case 'uebergabe':
        stage.set({ mode: 'layers', mat: GRAU, crack: true, progress: 1, nozzle: false, infill: false });
        break;
      case 'scan':
        stage.set({ mode: 'points', crack: false });
        stage.scan(3.2);
        break;
      case 'cad':
        stage.set({ mode: 'wire', crack: false });
        break;
      case 'druck':
        stage.set({ mode: 'layers', mat: GRUEN, crack: false, nozzle: true, infill: true, progress: still() ? 1 : 0.02 });
        break;
      case 'passprobe':
        stage.set({ mode: 'layers', mat: GRUEN, crack: false, progress: 1, nozzle: false });
        break;
    }
  };

  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) activate(e.target as HTMLElement); });
  }, { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach((s) => io.observe(s));
  activate(steps[0]);

  // Druckfortschritt hängt an der Scrollposition im Schritt "Druck"
  let raf = 0;
  addEventListener('scroll', () => {
    if (active !== 'druck' || !druck || still()) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const r = druck.getBoundingClientRect();
      const p = (innerHeight * 0.55 - r.top) / r.height;
      stage.set({ progress: Math.max(0.02, Math.min(1, p * 1.15)) });
    });
  }, { passive: true });
}
