/**
 * Kleines Skript für alle Seiten: Auftritte beim Laden und Scrollen, Grafiken der Leistungen,
 * Kopfzeile, Hero-Animation wiederholen, Datenblatt, Materialberater, Formular.
 * Alles ist optional: ohne JavaScript bleiben Inhalte, Datenblatt, FAQ und Formular nutzbar.
 */
import { adapter, adapterBei } from '../lib/adapter';
import { neuStart } from './blende';
import { berater } from './pruefstand';
import { alleVarianten } from '../data/materialien';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Hero-Auftritt, einmal beim Laden. Alles auf einmal, damit auf kleinen Bildschirmen nichts unsichtbar bleibt. */
requestAnimationFrame(() => requestAnimationFrame(() => $$('.hero [data-reveal], .hero [data-reveal-words]').forEach((el) => el.classList.add('in'))));

/* Auftritt beim Scrollen: Überschriften und Flächen, je einmal. Was beim Laden schon zu sehen ist, bleibt stehen. */
if (!still) {
  const rein = new IntersectionObserver(
    (es) => es.filter((e) => e.isIntersecting).forEach((e, i) => {
      rein.unobserve(e.target);
      (e.target as HTMLElement).style.setProperty('--w', `${[0, 70, 120, 150][Math.min(i, 3)]}ms`);
      e.target.classList.remove('warte');
    }),
    { rootMargin: '0px 0px -7% 0px' },
  );
  $$('main .title[data-worte], [data-rein]').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('warte');
    rein.observe(el);
  });
  // Browser ohne scrollgesteuerte Animationen: dieselben Abläufe einmal nach Zeit
  if (!CSS.supports('animation-timeline: view()')) {
    const ersatz = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { ersatz.unobserve(e.target); e.target.classList.add('los'); } }),
      { threshold: 0.6 },
    );
    $$('[data-scroll]').forEach((el) => { el.classList.add('zeit'); ersatz.observe(el); });
  }
}

const cssAblauf = (el: Element) =>
  el.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation && a.timeline === document.timeline);

/* Leistungs-Grafiken: warten am Anfang, laufen einmal, sobald sie ins Bild kommen, und bleiben dann auf dem
   fertigen Bild stehen (data-rest, Sekunden). Mit der Maus darauf laufen sie noch einmal, ein Klick setzt sie jederzeit zurück. */
if (!still) {
  // Grafiken, deren Form sich mit den Maßen ändert, werden je Bild neu gezeichnet
  const zeichne: Record<string, (card: HTMLElement, sek: number) => void> = {
    rohr: (card, sek) => {
      const { d, t } = adapter(adapterBei(sek));
      $$('[data-p]', card).forEach((p) => p.setAttribute('d', d[p.dataset.p as keyof typeof d]));
      $$('[data-t]', card).forEach((x) => { const n = t[x.dataset.t as keyof typeof t]; if (x.textContent !== n) x.textContent = n; });
    },
  };
  const laeuft = new Map<HTMLElement, number>(); // Kachel und ihr Zeitgeber fürs Ende
  const start = (card: HTMLElement) => {
    const rest = Number(card.dataset.rest) * 1000;
    const anims = cssAblauf(card);
    const male = zeichne[card.dataset.zeichne ?? ''];
    const lief = laeuft.has(card);
    clearTimeout(laeuft.get(card));
    anims.forEach((a) => { a.currentTime = 0; a.play(); });
    laeuft.set(card, window.setTimeout(() => {
      anims.forEach((a) => { a.pause(); a.currentTime = rest; });
      laeuft.delete(card);
    }, rest));
    if (!male) return;
    male(card, 0);
    if (lief) return;
    const bild = () => { male(card, Number(anims[0]?.currentTime ?? 0) / 1000); if (laeuft.has(card)) requestAnimationFrame(bild); };
    requestAnimationFrame(bild);
  };
  const nochmal = (card: HTMLElement) => neuStart($('.art', card)!, () => start(card));
  const once = new IntersectionObserver(
    (es) => es.forEach((e) => { if (e.isIntersecting) { once.unobserve(e.target); start(e.target as HTMLElement); } }),
    { threshold: 0.35 },
  );
  $$('.loop[data-rest]').forEach((card) => {
    cssAblauf(card).forEach((a) => { a.pause(); a.currentTime = 0; });
    zeichne[card.dataset.zeichne ?? '']?.(card, 0);
    once.observe(card);
    // Kurz warten, damit beim Scrollen unter dem Mauszeiger nicht jede Kachel neu anläuft
    let gleich = 0;
    card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') gleich = window.setTimeout(() => { if (!laeuft.has(card)) nochmal(card); }, 120); });
    card.addEventListener('pointerleave', () => clearTimeout(gleich));
    $('.art', card)?.addEventListener('click', () => { clearTimeout(gleich); once.unobserve(card); nochmal(card); });
  });
  // Gedruckt wird immer das fertige Bild
  addEventListener('beforeprint', () => {
    $$('.warte').forEach((el) => el.classList.remove('warte'));
    $$('.loop[data-rest]').forEach((card) => { 
      if (laeuft.has(card)) return;
      cssAblauf(card).forEach((a) => { a.currentTime = Number(card.dataset.rest) * 1000; });
      zeichne[card.dataset.zeichne ?? '']?.(card, Number(card.dataset.rest));
    });
  });
}

/* Kopfzeile: Linie nach dem Scrollen, aktiver Abschnitt */
const header = $('[data-header]');
if (header) {
  const top = document.createElement('div');
  top.style.cssText = 'position:absolute;top:0;height:1px;width:1px';
  document.body.prepend(top);
  new IntersectionObserver(([e]) => header.classList.toggle('scrolled', !e.isIntersecting)).observe(top);
  const links = $$<HTMLAnchorElement>('.nav a', header);
  const spy = new IntersectionObserver(
    (es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.setAttribute('aria-current', String(a.hash === `#${e.target.id}`)));
    }),
    { rootMargin: '-45% 0px -50% 0px' },
  );
  $$('main section[id]').forEach((s) => spy.observe(s));
  const menu = $('#menu');
  // Menüknopf sagt Screenreadern, ob das Menü offen ist
  const menuBtn = $('.menu-btn', header);
  menu?.addEventListener('toggle', (e) => menuBtn?.setAttribute('aria-expanded', String((e as ToggleEvent).newState === 'open')));
  $$('a', menu ?? document.createElement('div')).forEach((a) => a.addEventListener('click', () => (menu as HTMLElement & { hidePopover?: () => void }).hidePopover?.()));
}

/* Hero: Klick auf das Logo spielt Vermessen und Drucken noch einmal ab */
const sig = $('[data-signet]');
if (sig && !still) sig.addEventListener('click', () => neuStart($('svg', sig)!, () => cssAblauf(sig).forEach((a) => { a.currentTime = 0; a.play(); })));

/* Ablauf: hängt am Scrollen. Ein Klick spielt ihn nach Zeit ab, bis zu der Stelle, an der man gerade ist. */
const schritte = $('.schritte[data-scroll]');
if (schritte && !still) {
  const spur = $('.spur', schritte)!, li = $$('li:not(.spur)', schritte);
  let laufend: Animation[] = [];
  schritte.addEventListener('click', () => {
    if (getSelection()?.toString()) return; // Text markiert
    const blass = li.map((x) => x.animate({ opacity: 0.3 }, { duration: 200, easing: 'ease', fill: 'forwards' }));
    neuStart(spur, () => {
      laufend.forEach((a) => a.cancel());
      const achse = matchMedia('(min-width: 900px)').matches ? 'X' : 'Y';
      const zug = { duration: 2400, easing: 'cubic-bezier(.45,0,.55,1)' };
      laufend = [
        $('.bahn', spur)!.animate([{ transform: `scale${achse}(0)`, offset: 0 }], zug),
        $('.kopf', spur)!.animate([{ transform: `translate${achse}(0)`, offset: 0 }], zug),
        ...li.map((x, i) => {
          const p = i / li.length; // Weg bis zu diesem Schritt, umgerechnet in Zeit
          return x.animate([{ opacity: 0.3, offset: 0 }], { duration: 300, delay: 2400 * (p < 0.5 ? Math.sqrt(p / 2) : 1 - Math.sqrt((1 - p) / 2)), easing: 'ease', fill: 'backwards' });
        }),
      ];
    });
    setTimeout(() => blass.forEach((a) => a.cancel()), 260);
  });
}

/* Datenblatt: Sechseck gleitet vom alten zum neuen Material */
const sheet = $('[data-sheet]');
let showVariant: ((id: string) => void) | undefined;
if (sheet) {
  const visibleShape = () => $$<SVGPolygonElement>('polygon.shape', sheet).find((p) => p.getClientRects().length > 0);
  const vals = (p?: SVGPolygonElement) => (p?.dataset.vals ?? '0,0,0,0,0,0').split(',').map(Number);
  const pts = (v: number[]) =>
    v.map((n, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      return `${(Math.cos(a) * n * 20).toFixed(1)},${(Math.sin(a) * n * 20).toFixed(1)}`;
    }).join(' ');
  let prev = vals(visibleShape());
  let raf = 0;
  const gleite = (shape: SVGPolygonElement, from: number[], to: number[], dauer: number) => {
    cancelAnimationFrame(raf);
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / dauer));
      const e = 1 - Math.pow(1 - k, 4);
      shape.setAttribute('points', pts(from.map((f, i) => f + (to[i] - f) * e)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    shape.setAttribute('points', pts(from));
    raf = requestAnimationFrame(step);
  };
  sheet.addEventListener('change', () => {
    sheet.classList.add('changed');
    const shape = visibleShape();
    if (!shape) return;
    const from = prev;
    prev = vals(shape);
    if (!still) gleite(shape, from, prev, 300);
  });
  // Klick auf das Sechseck: es wächst noch einmal aus der Mitte
  if (!still) $$('.radar svg', sheet).forEach((svg) => svg.addEventListener('click', () => neuStart(svg, () => {
    const shape = visibleShape();
    if (shape) gleite(shape, [0, 0, 0, 0, 0, 0], vals(shape), 700);
  })));
  showVariant = (id) => {
    const v = alleVarianten.find((x) => x.id === id);
    if (!v) return;
    const fam = $<HTMLInputElement>(`#fam-${v.familie}`, sheet);
    if (fam) fam.checked = true;
    const vin = $<HTMLInputElement>(`input[value="${id}"]:not([name="fam"])`, sheet);
    if (vin) vin.checked = true;
    sheet.dispatchEvent(new Event('change', { bubbles: true }));
    sheet.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  };
}

/* Materialberater */
const ber = $('[data-berater]');
if (ber) berater(ber, showVariant);

/* Formular */
const form = $<HTMLFormElement>('[data-form]');
if (form) {
  const t = $<HTMLInputElement>('[data-t]', form);
  if (t) t.value = String(Date.now());
  const status = $('[data-status]', form)!;
  const btn = $<HTMLButtonElement>('[data-submit]', form)!;
  $('[data-mat-x]', form)?.addEventListener('click', () => {
    $<HTMLInputElement>('[data-mat-in]', form)!.value = '';
    $('[data-mat]', form)!.hidden = true;
  });
  const fields = ['kategorie', 'beschreibung', 'name', 'email'];
  const check = () => {
    let first: HTMLElement | null = null;
    for (const n of fields) {
      const els = $$<HTMLInputElement>(`[name="${n}"]`, form);
      const ok = n === 'kategorie' ? els.some((e) => e.checked) : els[0].checkValidity() && els[0].value.trim().length > 0;
      const err = $(`[data-err="${n}"]`, form);
      if (err) err.hidden = ok;
      if (n !== 'kategorie') els[0].setAttribute('aria-invalid', String(!ok));
      if (!ok && !first) first = els[0];
    }
    return first;
  };
  form.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.getAttribute('aria-invalid') === 'true' || el.type === 'radio') check();
  });
  const say = (cls: 'ok' | 'bad', html: string) => {
    status.hidden = false;
    status.className = `status ${cls}`;
    status.innerHTML = html;
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = check();
    if (bad) { bad.focus(); return; }
    if (form.hasAttribute('data-preview')) {
      say('ok', 'Vorschau: Hier sendet das Formular noch nicht. Auf der echten Seite kommt die Anfrage direkt bei mir an.');
      return;
    }
    btn.disabled = true;
    try {
      const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      const j = await r.json().catch(() => ({ ok: false, nachricht: '' }));
      if (r.ok && j.ok) {
        form.reset();
        $('[data-mat]', form)!.hidden = true;
        say('ok', (form.dataset.ok ?? 'Danke, Ihre Anfrage ist angekommen.').replace(/</g, '&lt;'));
      } else {
        const list = (j.fehler ?? []).map((f: string) => `<li>${f.replace(/</g, '&lt;')}</li>`).join('');
        say('bad', `${(j.nachricht || 'Das hat leider nicht geklappt.').replace(/</g, '&lt;')}${list ? `<ul>${list}</ul>` : ''}`);
      }
    } catch {
      say('bad', `Die Verbindung hat nicht geklappt. Bitte versuchen Sie es noch einmal oder schreiben Sie an <a href="mailto:${form.dataset.mail ?? 'info@zirbelwerk.de'}">${form.dataset.mail ?? 'info@zirbelwerk.de'}</a>.`);
    } finally {
      btn.disabled = false;
    }
  });
}
