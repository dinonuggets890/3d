/** Gemeinsamer Bewegungsstatus: reduzierte Bewegung oder manuell angehalten. */
const mq = matchMedia('(prefers-reduced-motion: reduce)');
export const still = () => mq.matches || document.documentElement.classList.contains('paused');
export function onMotion(cb: (still: boolean) => void) {
  const f = () => cb(still());
  mq.addEventListener('change', f);
  addEventListener('zw:motion', f);
}
/** Läuft nur, solange das Element sichtbar ist. */
export function whenVisible(el: Element, cb: (visible: boolean) => void, margin = '0px') {
  const io = new IntersectionObserver((e) => cb(e[0].isIntersecting), { rootMargin: margin });
  io.observe(el);
  return () => io.disconnect();
}
export const css = (name: string, el: Element = document.documentElement) =>
  getComputedStyle(el).getPropertyValue(name).trim();
