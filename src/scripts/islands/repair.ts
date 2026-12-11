/** Vergleichsregler und ein kurzer Hinweis-Schwenk beim ersten Erscheinen. */
import { still } from '../motion';

export default function repair(root: HTMLElement) {
  const frame = root.querySelector<HTMLElement>('.frame')!;
  const range = root.querySelector<HTMLInputElement>('.range')!;
  const set = (v: number) => frame.style.setProperty('--split', `${v}%`);
  range.addEventListener('input', () => set(+range.value));
  if (still()) return;
  let touched = false;
  range.addEventListener('pointerdown', () => (touched = true), { once: true });
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const t0 = performance.now();
    const tick = (now: number) => {
      if (touched) return;
      const t = (now - t0) / 2400;
      if (t >= 1) { set(50); range.value = '50'; return; }
      const v = 50 + Math.sin(t * Math.PI * 2) * 26 * (1 - t);
      set(v);
      range.value = String(Math.round(v));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { threshold: 0.6 });
  io.observe(frame);
}
