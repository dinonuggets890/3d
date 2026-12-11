/** Mehrfarbdruck: Farben je Bereich, Werkzeugwechsel zählen, Druck Schicht für Schicht abspielen. */
import { still, whenVisible } from '../motion';

export default function multicolor(root: HTMLElement) {
  const items = [...root.querySelectorAll<SVGGraphicsElement>('[data-k]')].sort((a, b) => +a.dataset.k! - +b.dataset.k!);
  const noz = root.querySelector<SVGGElement>('[data-noz]')!;
  const dock = root.querySelector<HTMLElement>('[data-dock]')!;
  const colorsEl = root.querySelector('[data-colors]')!;
  const swapsEl = root.querySelector('[data-swaps]')!;
  const live = root.querySelector('[data-live]')!;
  const radios = [...root.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  const nameOf = (c: string) => radios.find((r) => r.value === c)?.parentElement?.textContent?.trim() ?? c;
  const farbe = (region: string) => radios.find((r) => r.dataset.region === region && r.checked)?.value ?? '#2E8B47';
  const seq = () => items.map((el) => farbe(el.dataset.r!));
  const stats = () => {
    const s = seq();
    let swaps = 0;
    for (let i = 1; i < s.length; i++) if (s[i] !== s[i - 1]) swaps++;
    return { distinct: [...new Set(s)], swaps };
  };
  const renderDock = (distinct: string[], active?: string) => {
    dock.innerHTML = distinct.map((c, i) => `<span class="${c === active ? 'on' : ''}" style="--c:${c}"><i></i>Werkzeug ${i + 1}</span>`).join('');
  };
  const update = () => {
    ['cone', 'cap', 'accent'].forEach((r) => root.style.setProperty(`--c-${r}`, farbe(r)));
    const { distinct, swaps } = stats();
    colorsEl.textContent = String(distinct.length);
    swapsEl.textContent = String(swaps);
    renderDock(distinct);
    live.textContent = `${distinct.length} ${distinct.length === 1 ? 'Farbe' : 'Farben'}: ${distinct.map(nameOf).join(', ')}. ${swaps} Werkzeugwechsel.`;
  };

  let raf = 0;
  const moveNoz = (el: SVGGraphicsElement) => {
    const b = el.getBBox();
    const x = el.dataset.dir === 'r' ? b.x : b.x + b.width;
    noz.style.transform = `translate(${x.toFixed(2)}px, ${b.y.toFixed(2)}px)`;
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (still()) { delete root.dataset.printing; return; }
    const colors = seq();
    const { distinct } = stats();
    items.forEach((el) => el.classList.remove('on'));
    root.dataset.printing = '';
    let idx = 0, current = '', next = performance.now() + 350;
    const step = (now: number) => {
      while (now >= next && idx < items.length) {
        const c = colors[idx];
        if (c !== current) {
          const swap = current !== '';
          current = c;
          root.style.setProperty('--tool', c);
          renderDock(distinct, c);
          if (swap) { next = now + 280; break; }
        }
        const el = items[idx];
        el.classList.add('on');
        moveNoz(el);
        idx++;
        next += 70;
      }
      if (idx < items.length) raf = requestAnimationFrame(step);
      else setTimeout(() => { delete root.dataset.printing; renderDock(distinct); }, 700);
    };
    raf = requestAnimationFrame(step);
  };

  radios.forEach((r) => r.addEventListener('change', update));
  root.querySelector('[data-run]')?.addEventListener('click', run);
  update();
  let shown = false;
  whenVisible(root, (v) => { if (v && !shown) { shown = true; setTimeout(run, 400); } });
}
