/** Hero: Neigen mit dem Zeiger und erneutes Drucken. */
import { still } from '../motion';

export default function hero(root: HTMLElement) {
  const btn = root.querySelector<HTMLButtonElement>('[data-replay]');
  btn?.addEventListener('click', () => {
    if (document.documentElement.classList.contains('paused')) {
      document.documentElement.classList.remove('paused');
      try { localStorage.removeItem('zw-motion'); } catch {}
      dispatchEvent(new Event('zw:motion'));
      document.querySelector('[data-motion-toggle]')?.setAttribute('aria-pressed', 'false');
    }
    root.classList.add('reset');
    void root.offsetWidth;
    root.classList.remove('reset');
  });

  if (matchMedia('(hover: none)').matches) return;
  let raf = 0;
  const section = root.closest('section') ?? root;
  section.addEventListener('pointermove', (e) => {
    if (still()) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const r = root.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / r.width;
      const y = (e.clientY - (r.top + r.height / 2)) / r.height;
      root.style.setProperty('--ry', `${(x * 10).toFixed(2)}deg`);
      root.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`);
    });
  });
  section.addEventListener('pointerleave', () => {
    root.style.setProperty('--ry', '0deg');
    root.style.setProperty('--rx', '0deg');
  });
}
