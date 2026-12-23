/**
 * Einstieg: merkt sich die Szene und setzt data-s. Alles Weitere sind CSS-Übergänge.
 * Kein Scroll-Handler: Unsichtbare Marken melden, welche Szene in der Bildmitte liegt.
 * Dauerhaft drehen sich nur die drei Räder, und nur solange der Einstieg zu sehen ist.
 */
import { still, onMotion, whenVisible } from './motion';

const root = document.querySelector<HTMLElement>('[data-film]');
if (root) {
  const buehne = root.querySelector<HTMLElement>('.f-stage')!;
  const raeder = [...root.querySelectorAll<HTMLElement>('[data-dreh]')];
  const links = [...root.querySelectorAll<HTMLAnchorElement>('.leiste a')];
  const lauf = () => raeder.map((r) => r.getAnimations()[0]).filter(Boolean);
  let s = 0, sicht = true, tempo = 1, rAF = 0, druckAF = 0, zahlAF = 0;

  /* ---------- Räder: weich anhalten und anlaufen ---------- */
  const drehen = (zielTempo: number, vonNull = false) => {
    cancelAnimationFrame(rAF);
    const a = lauf();
    if (vonNull) { a.forEach((x) => (x.currentTime = 0)); tempo = 0; }
    if (still()) { tempo = zielTempo; a.forEach((x) => x.pause()); return; }
    const von = tempo, t0 = performance.now();
    a.forEach((x) => x.play());
    const f = (t: number) => {
      const k = Math.min(1, (t - t0) / 700);
      tempo = von + (zielTempo - von) * k;
      a.forEach((x) => (x.playbackRate = tempo));
      if (k < 1) rAF = requestAnimationFrame(f);
      else if (!zielTempo) a.forEach((x) => x.pause());
    };
    rAF = requestAnimationFrame(f);
  };

  /* ---------- Messschieber: Zahl läuft mit der Backe ---------- */
  const mass = root.querySelector<SVGTextElement>('[data-mass]')!;
  const zahl = () => {
    cancelAnimationFrame(zahlAF);
    const zeig = (v: number) => (mass.textContent = `${v.toFixed(1).replace('.', ',')} mm`);
    if (still()) return void zeig(63);
    const t0 = performance.now() + 900;
    const f = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 900)), e = k < 0.5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2;
      zeig(87.5 - 24.5 * e);
      if (k < 1) zahlAF = requestAnimationFrame(f);
    };
    zahlAF = requestAnimationFrame(f);
  };

  /* ---------- Druck: die Düse fährt Bahn für Bahn ---------- */
  const duese = root.querySelector<SVGGElement>('[data-duese]')!;
  let bahnen: { el: SVGPathElement; l: number; s: number }[] | undefined, gesamt = 0;
  const drucken = () => {
    cancelAnimationFrame(druckAF);
    if (!bahnen) {
      bahnen = [...root.querySelectorAll<SVGPathElement>('[data-druck] path')].map((el) => { const l = el.getTotalLength(), b = { el, l, s: gesamt }; gesamt += l; return b; });
    }
    const alle = bahnen;
    if (still()) { alle.forEach((b) => { b.el.style.strokeDasharray = 'none'; b.el.style.visibility = ''; }); duese.classList.remove('an'); return; }
    alle.forEach((b) => { b.el.style.strokeDasharray = 'none'; b.el.style.visibility = 'hidden'; });
    let i = 0;
    const t0 = performance.now() + 650;
    const f = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 5200)), weg = gesamt * (k * 0.35 + 0.65 * k * k);
      while (i < alle.length && alle[i].s + alle[i].l <= weg) { const e = alle[i++].el.style; e.strokeDasharray = 'none'; e.visibility = ''; }
      const b = alle[i];
      if (b && t >= t0) {
        const x = weg - b.s, p = b.el.getPointAtLength(x);
        b.el.style.visibility = '';
        b.el.style.strokeDasharray = `${Math.max(0.1, x)} ${b.l + 40}`;
        duese.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
        duese.classList.add('an');
      }
      if (k < 1) druckAF = requestAnimationFrame(f);
      else { alle.forEach((x) => { x.el.style.strokeDasharray = 'none'; x.el.style.visibility = ''; }); duese.classList.remove('an'); }
    };
    druckAF = requestAnimationFrame(f);
  };

  /* ---------- Szene wechseln ---------- */
  const szene = (n: number) => {
    if (n === s) return;
    const alt = s, drehtJetzt = n === 0 || n === 5;
    s = n;
    buehne.dataset.s = String(n);
    buehne.dataset.ton = n >= 2 && n <= 4 ? 'dunkel' : 'hell';
    links.forEach((a, i) => (i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    if (drehtJetzt) drehen(1, alt >= 2 && alt <= 4); else drehen(0);
    if (n === 2) zahl();
    cancelAnimationFrame(druckAF);
    duese.classList.remove('an');
    if (n === 4) drucken();
    dispatchEvent(new Event('zw:ton'));
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) szene(Number((e.target as HTMLElement).dataset.stelle)); }), { rootMargin: '-50% 0px -50% 0px' });
  root.querySelectorAll('[data-stelle]').forEach((m) => io.observe(m));

  whenVisible(buehne, (v) => { sicht = v; if (!v) { cancelAnimationFrame(rAF); lauf().forEach((x) => x.pause()); } else if (s === 0 || s === 5) drehen(1); });
  onMotion(() => { if (sicht) drehen(s === 0 || s === 5 ? 1 : 0); if (s === 4 && still()) drucken(); });
}
