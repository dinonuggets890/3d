/** Materialradar: weiches Umschalten zwischen den Materialien. */
import { radarPoints, ACHSEN } from '../../lib/material';
import { still } from '../motion';

interface D { id: string; name: string; lang: string; kurz: string; lo: number[]; hi: number[]; pro: string[]; con: string[] }

export default function radar(root: HTMLElement) {
  const data: D[] = JSON.parse(root.dataset.mats || '[]');
  const lo = root.querySelector<SVGPolygonElement>('[data-lo]')!;
  const hi = root.querySelector<SVGPolygonElement>('[data-hi]')!;
  const q = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  let cur = { lo: [...data[0].lo], hi: [...data[0].hi] };
  let raf = 0;
  const li = (items: string[]) => items.map((t) => `<li>${t.replace(/</g, '&lt;')}</li>`).join('');

  const show = (d: D) => {
    q('[data-name]').textContent = d.name;
    q('[data-lang]').textContent = d.lang;
    q('[data-kurz]').textContent = d.kurz;
    q('[data-pro]').innerHTML = li(d.pro);
    q('[data-con]').innerHTML = li(d.con);
    q('[data-desc]').textContent = `${d.name}: ` + ACHSEN.map((a, i) => `${a.label} ${d.lo[i]}${d.hi[i] !== d.lo[i] ? ' bis ' + d.hi[i] : ''} von 3`).join(', ');
    const from = cur, to = { lo: d.lo, hi: d.hi };
    cancelAnimationFrame(raf);
    if (still()) { lo.setAttribute('points', radarPoints(to.lo)); hi.setAttribute('points', radarPoints(to.hi)); cur = { lo: [...to.lo], hi: [...to.hi] }; return; }
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / 520);
      const k = 1 - Math.pow(1 - t, 3);
      const L = from.lo.map((v, i) => v + (to.lo[i] - v) * k);
      const H = from.hi.map((v, i) => v + (to.hi[i] - v) * k);
      lo.setAttribute('points', radarPoints(L));
      hi.setAttribute('points', radarPoints(H));
      if (t < 1) raf = requestAnimationFrame(step); else cur = { lo: [...to.lo], hi: [...to.hi] };
      if (t < 1) cur = { lo: L, hi: H };
    };
    raf = requestAnimationFrame(step);
  };

  root.querySelectorAll<HTMLButtonElement>('[data-m]').forEach((b) => b.addEventListener('click', () => {
    root.querySelectorAll('[data-m]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const d = data.find((x) => x.id === b.dataset.m);
    if (d) show(d);
  }));
}
