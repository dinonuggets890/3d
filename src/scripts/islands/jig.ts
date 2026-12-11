/** Bohrvorrichtung: Teil einlegen, spannen, bohren, prüfen. */
import { still, whenVisible } from '../motion';

const LABEL: Record<string, string> = { '1': 'Spannen', '2': 'Bohren', '3': 'Nächstes Teil' };
const SAY: Record<string, string> = { '1': 'Teil liegt am Anschlag.', '2': 'Teil ist gespannt.', '3': 'Gebohrt. Die Bohrung sitzt an derselben Stelle wie beim letzten Teil.' };

export default function jig(root: HTMLElement) {
  const btn = root.querySelector<HTMLButtonElement>('[data-next]')!;
  const label = root.querySelector('[data-label]')!;
  const live = root.querySelector('[data-live]')!;
  const countEl = root.querySelector('[data-count]')!;
  const work = root.querySelector<SVGGElement>('.work')!;
  const steps = [...root.querySelectorAll<HTMLLIElement>('.steps li')];
  let count = 1, busy = false, demo = true;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, still() ? 0 : ms));
  const mark = (i: number) => steps.forEach((li, k) => (k === i ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current')));
  const set = (s: string) => {
    root.dataset.step = s;
    label.textContent = LABEL[s] ?? '';
    live.textContent = SAY[s] ?? '';
    mark({ '1': 0, '2': 1, '3': 3 }[s] ?? -1);
  };

  async function next() {
    if (busy) return;
    busy = true; btn.disabled = true;
    const s = root.dataset.step;
    if (s === '3') {
      root.dataset.out = '';
      await wait(520);
      work.style.transition = 'none';
      delete root.dataset.out;
      root.dataset.step = '0';
      void work.getBoundingClientRect();
      work.style.transition = '';
      await wait(30);
      set('1');
      await wait(650);
    } else if (s === '1') {
      set('2');
      await wait(650);
    } else if (s === '2') {
      mark(2);
      root.dataset.drilling = '';
      await wait(950);
      delete root.dataset.drilling;
      count += 1;
      countEl.textContent = String(count);
      set('3');
      await wait(400);
    }
    busy = false; btn.disabled = false;
  }

  btn.addEventListener('click', () => { demo = false; next(); });
  set('3');
  // Einmal von selbst vorführen, sobald die Vorrichtung sichtbar ist
  let shown = false;
  whenVisible(root, async (v) => {
    if (!v || shown || still()) return;
    shown = true;
    await wait(700);
    for (let i = 0; i < 3 && demo; i++) { await next(); await wait(500); }
  });
}
