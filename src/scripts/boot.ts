/**
 * Startskript, auf jeder Seite. Klein halten: Thema, Bewegung, Erscheinen,
 * Lichtkegel auf Karten und das Nachladen der interaktiven Inseln.
 */
const d = document.documentElement;
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string | null) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};

// Farbschema: automatisch → hell → dunkel
const themeBtns = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
const themeLabel = { '': 'automatisch', light: 'hell', dark: 'dunkel' } as Record<string, string>;
const setThemeLabel = () =>
  themeBtns.forEach((b) => b.setAttribute('aria-label', `Farbschema: ${themeLabel[d.dataset.theme ?? '']}. Wechseln`));
setThemeLabel();
themeBtns.forEach((b) => b.addEventListener('click', () => {
  const next = { '': 'light', light: 'dark', dark: '' }[d.dataset.theme ?? ''] ?? '';
  if (next) d.dataset.theme = next; else delete d.dataset.theme;
  store.set('zw-theme', next || null);
  setThemeLabel();
}));

// Animationen anhalten (WCAG 2.2.2)
const motionBtns = document.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]');
const syncMotion = () => {
  const p = d.classList.contains('paused');
  motionBtns.forEach((b) => {
    b.setAttribute('aria-pressed', String(p));
    b.setAttribute('aria-label', p ? 'Animationen fortsetzen' : 'Animationen anhalten');
  });
};
syncMotion();
motionBtns.forEach((b) => b.addEventListener('click', () => {
  d.classList.toggle('paused');
  store.set('zw-motion', d.classList.contains('paused') ? 'paused' : null);
  syncMotion();
  dispatchEvent(new Event('zw:motion'));
}));

// Erscheinen ohne scroll-gesteuerte Animationen
if (!CSS.supports('animation-timeline: view()')) {
  d.classList.add('js-io');
  const io = new IntersectionObserver(
    (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }),
    { rootMargin: '0px 0px -8% 0px' },
  );
  document.querySelectorAll('.rise, .print').forEach((el) => io.observe(el));
  const fil = document.querySelector<HTMLElement>('.filament');
  if (fil && !CSS.supports('animation-timeline: scroll()')) {
    let raf = 0;
    addEventListener('scroll', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = d.scrollHeight - innerHeight;
        fil.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      });
    }, { passive: true });
  }
}

// Lichtkegel folgt dem Zeiger
let spotRaf = 0;
document.addEventListener('pointermove', (e) => {
  const el = (e.target as Element).closest?.<HTMLElement>('.spot');
  if (!el || e.pointerType === 'touch') return;
  cancelAnimationFrame(spotRaf);
  spotRaf = requestAnimationFrame(() => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
}, { passive: true });

// Interaktive Inseln erst laden, wenn sie in die Nähe kommen
type Mod = { default: (el: HTMLElement) => void };
const islands: Record<string, () => Promise<Mod>> = {
  hero: () => import('./islands/hero'),
  engine: () => import('./islands/engine'),
  ablauf: () => import('./islands/ablauf'),
  radar: () => import('./islands/radar'),
  materials: () => import('./islands/materials'),
  lab: () => import('./islands/lab'),
  volume: () => import('./islands/volume'),
  cad: () => import('./islands/cad'),
  plate: () => import('./islands/plate'),
  multicolor: () => import('./islands/multicolor'),
  repair: () => import('./islands/repair'),
  phyllo: () => import('./islands/phyllo'),
  jig: () => import('./islands/jig'),
  show: () => import('./islands/show'),
  form: () => import('./islands/form'),
  faq: () => import('./islands/faq'),
  mixer: () => import('./islands/mixer'),
};
const mount = (el: HTMLElement) => {
  const key = el.dataset.island!;
  islands[key]?.()
    .then((m) => { m.default(el); el.dataset.ready = ''; })
    .catch((err) => console.error(`Insel ${key}:`, err));
};
const lazy = new IntersectionObserver(
  (es) => es.forEach((e) => { if (e.isIntersecting) { lazy.unobserve(e.target); mount(e.target as HTMLElement); } }),
  { rootMargin: '300px 0px' },
);
document.querySelectorAll<HTMLElement>('[data-island]').forEach((el) => {
  if (el.dataset.eager !== undefined) mount(el); else lazy.observe(el);
});
