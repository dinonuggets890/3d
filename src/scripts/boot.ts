/**
 * Startskript, auf jeder Seite. Klein halten: Bewegung, Textauftritte, Kopfzeile und das Nachladen der Inseln.
 */
import { still } from './motion';
const d = document.documentElement;
const merke = (v: string | null) => { try { v === null ? localStorage.removeItem('zw-motion') : localStorage.setItem('zw-motion', v); } catch {} };

/* ---------- Animationen anhalten (WCAG 2.2.2) ---------- */
const motionBtns = document.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]');
const syncMotion = () => {
  const p = d.classList.contains('paused');
  motionBtns.forEach((b) => {
    b.setAttribute('aria-pressed', String(p));
    b.setAttribute('aria-label', p ? 'Animationen fortsetzen' : 'Animationen anhalten');
    b.title = p ? 'Animationen fortsetzen' : 'Animationen anhalten';
  });
};
syncMotion();
motionBtns.forEach((b) => b.addEventListener('click', () => {
  d.classList.toggle('paused');
  merke(d.classList.contains('paused') ? 'paused' : null);
  syncMotion();
  dispatchEvent(new Event('zw:motion'));
}));

/* ---------- Auftritte: Überschriften zeilenweise aus der Maske, Rest steigt sanft auf ---------- */
function teile(el: HTMLElement) {
  if ([...el.children].some((c) => c.tagName !== 'BR')) return false;
  const worte: HTMLElement[] = [];
  for (const n of [...el.childNodes]) {
    if (n.nodeType !== 3) continue;
    const f = document.createDocumentFragment();
    for (const t of n.textContent!.split(/([ \n\t]+)/)) {
      if (!t) continue;
      if (/^[ \n\t]+$/.test(t)) { f.append(' '); continue; }
      const a = document.createElement('span'), i = document.createElement('span');
      a.className = 'wort'; i.textContent = t; a.append(i); f.append(a); worte.push(i);
    }
    n.replaceWith(f);
  }
  // Verzögerung je Zeile, damit ganze Zeilen gemeinsam kommen
  let y = -1e9, z = -1, k = 0;
  const tops = worte.map((w) => w.parentElement!.offsetTop);
  worte.forEach((w, i) => { if (tops[i] > y + 4) { y = tops[i]; z++; k = 0; } w.style.setProperty('--d', `${z * 90 + k++ * 22}ms`); });
  return true;
}
if (!still()) {
  d.classList.add('motion');
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
    e.target.classList.add('in');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  document.fonts.ready.then(() => {
    document.querySelectorAll<HTMLElement>('.print').forEach((el) => { teile(el); io.observe(el); });
  });
  document.querySelectorAll<HTMLElement>('.rise').forEach((el) => {
    const g = el.parentElement!, i = [...g.children].indexOf(el);
    el.style.setProperty('--d', `${Math.min(i, 5) * 80}ms`);
    io.observe(el);
  });
}

/* ---------- Text, der beim Scrollen Wort für Wort hell wird ---------- */
document.querySelectorAll<HTMLElement>('[data-lese]').forEach((el) => {
  const w: HTMLElement[] = [];
  const geh = (n: Node) => [...n.childNodes].forEach((c) => {
    if (c.nodeType === 3) {
      const f = document.createDocumentFragment();
      c.textContent!.split(/(\s+)/).forEach((t) => { if (!t.trim()) return f.append(t ? ' ' : ''); const s = document.createElement('span'); s.textContent = t; w.push(s); f.append(s); });
      c.replaceWith(f);
    } else geh(c);
  });
  geh(el);
  el.classList.add('lese');
  const f = () => {
    const r = el.getBoundingClientRect(), t = still() ? 1 : (innerHeight * 0.86 - r.top) / (r.height + innerHeight * 0.36);
    if (r.top > innerHeight || r.bottom < 0) { if (r.bottom < 0) w.forEach((s) => s.style.setProperty('--h', '1')); return; }
    w.forEach((s, i) => s.style.setProperty('--h', Math.min(1, Math.max(0, t * (w.length + 6) - i) / 6).toFixed(2)));
  };
  addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); addEventListener('zw:motion', f); f();
});

/* ---------- Kopfzeile: Farbton vom Abschnitt darunter, beim Runterscrollen weg ---------- */
const hdr = document.querySelector<HTMLElement>('.hdr');
if (hdr) {
  let alt = scrollY, lauf = 0;
  const f = () => {
    lauf = 0;
    const y = scrollY, x = document.elementsFromPoint(innerWidth / 2, 36).find((e) => !hdr.contains(e) && e.closest('main, footer'));
    const s = x?.closest<HTMLElement>('[data-ton], .band');
    hdr.dataset.ton = s && (s.dataset.ton ? s.dataset.ton === 'dunkel' : true) ? 'dunkel' : 'hell';
    hdr.classList.toggle('oben', y < 24);
    if (Math.abs(y - alt) > 6) { hdr.classList.toggle('weg', y > alt && y > 240 && !hdr.contains(document.activeElement)); alt = y; }
  };
  const an = () => { if (!lauf) lauf = requestAnimationFrame(f); };
  addEventListener('scroll', an, { passive: true }); addEventListener('resize', an); addEventListener('zw:ton', an);
  hdr.addEventListener('focusin', () => hdr.classList.remove('weg'));
  f();
}

/* ---------- Interaktive Inseln erst laden, wenn sie in die Nähe kommen ---------- */
type Mod = { default: (el: HTMLElement) => void };
const islands: Record<string, () => Promise<Mod>> = {
  film: () => import('./islands/film'),
  show: () => import('./islands/show'),
  materialbuehne: () => import('./islands/materialbuehne'),
  ablauf: () => import('./islands/ablauf'),
  materials: () => import('./islands/materials'),
  volume: () => import('./islands/volume'),
  cad: () => import('./islands/cad'),
  plate: () => import('./islands/plate'),
  multicolor: () => import('./islands/multicolor'),
  repair: () => import('./islands/repair'),
  phyllo: () => import('./islands/phyllo'),
  jig: () => import('./islands/jig'),
  form: () => import('./islands/form') as unknown as Promise<Mod>,
  faq: () => import('./islands/faq'),
  mixer: () => import('./islands/mixer'),
  lab: () => import('./islands/lab'),
};
const mount = (el: HTMLElement) => {
  for (const key of el.dataset.island!.split(' '))
    islands[key]?.()
      .then((m) => { m.default(el); el.dataset.ready = ''; })
      .catch((err) => { console.error(`Insel ${key}:`, err); el.classList.add('ohne-gl'); });
};
const lazy = new IntersectionObserver(
  (es) => es.forEach((e) => { if (e.isIntersecting) { lazy.unobserve(e.target); mount(e.target as HTMLElement); } }),
  { rootMargin: '500px 0px' },
);
document.querySelectorAll<HTMLElement>('[data-island]').forEach((el) => {
  if (el.dataset.eager !== undefined) mount(el); else lazy.observe(el);
});
