/**
 * Kleines Skript für alle Seiten: Auftritte beim Laden und Scrollen, Grafiken der Leistungen,
 * Kopfzeile, Hero-Animation wiederholen, Datenblatt, Materialberater, Formular.
 * Alles ist optional: ohne JavaScript bleiben Inhalte, Datenblatt, FAQ und Formular nutzbar.
 */
import { adapter, adapterBei } from '../lib/adapter';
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

/* Weich zurückspulen: Der Ablauf fährt von der aktuellen Stelle rückwärts an den Anfang, dann erst geht es neu los. */
const cssAblauf = (el: Element) =>
  el.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation && a.timeline === document.timeline);
const spule = (anims: Animation[], von: number, dann: () => void) => {
  const dauer = Math.min(900, 350 + von * 0.09);
  const t0 = performance.now();
  anims.forEach((a) => a.pause());
  const schritt = (t: number) => {
    const p = Math.min(1, Math.max(0, (t - t0) / dauer));
    const e = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
    anims.forEach((a) => { a.currentTime = von * (1 - e); });
    if (p < 1) requestAnimationFrame(schritt);
    else dann();
  };
  requestAnimationFrame(schritt);
};

/* Leistungs-Grafiken: warten am Anfang, laufen einmal, sobald sie ins Bild kommen, und bleiben dann auf dem
   fertigen Bild stehen (data-rest, Sekunden). Mit der Maus darauf spulen sie zurück (data-weich: blenden aus und ein) und laufen noch einmal. */
if (!still) {
  // Grafiken, deren Form sich mit den Maßen ändert, werden je Bild neu gezeichnet
  const zeichne: Record<string, (card: HTMLElement, sek: number) => void> = {
    rohr: (card, sek) => {
      const { d, t } = adapter(adapterBei(sek));
      $$('[data-p]', card).forEach((p) => p.setAttribute('d', d[p.dataset.p as keyof typeof d]));
      $$('[data-t]', card).forEach((x) => { const n = t[x.dataset.t as keyof typeof t]; if (x.textContent !== n) x.textContent = n; });
    },
  };
  const laeuft = new WeakSet<HTMLElement>();
  const start = (card: HTMLElement) => {
    if (laeuft.has(card)) return;
    laeuft.add(card);
    const rest = Number(card.dataset.rest) * 1000;
    const anims = cssAblauf(card);
    const male = zeichne[card.dataset.zeichne ?? ''];
    if (male) {
      const bild = () => { male(card, Number(anims[0]?.currentTime ?? 0) / 1000); if (laeuft.has(card)) requestAnimationFrame(bild); };
      requestAnimationFrame(bild);
    }
    const los = () => {
      anims.forEach((a) => { a.currentTime = 0; a.play(); });
      setTimeout(() => {
        anims.forEach((a) => { a.pause(); a.currentTime = rest; });
        laeuft.delete(card);
      }, rest);
    };
    const stand = Number(anims[0]?.currentTime ?? 0);
    const bild = 'weich' in card.dataset && stand > 0 ? $('.art', card) : null;
    if (bild) {
      // Grafiken mit Bildwechsel würden rückwärts flackern: ausblenden, an den Anfang, einblenden
      const aus = bild.animate({ opacity: [1, 0] }, { duration: 260, easing: 'ease-in-out', fill: 'forwards' });
      aus.onfinish = () => {
        los();
        bild.animate({ opacity: [0, 1] }, { duration: 320, easing: 'ease-out' });
        aus.cancel();
      };
    } else if (stand > 0) spule(anims, stand, los);
    else los();
  };
  const once = new IntersectionObserver(
    (es) => es.forEach((e) => { if (e.isIntersecting) { once.unobserve(e.target); start(e.target as HTMLElement); } }),
    { threshold: 0.35 },
  );
  $$('.loop[data-rest]').forEach((card) => {
    cssAblauf(card).forEach((a) => { a.pause(); a.currentTime = 0; });
    zeichne[card.dataset.zeichne ?? '']?.(card, 0);
    once.observe(card);
    // Kurz warten, damit beim Scrollen unter dem Mauszeiger nicht jede Kachel zurückspult
    let gleich = 0;
    card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') gleich = window.setTimeout(() => start(card), 120); });
    card.addEventListener('pointerleave', () => clearTimeout(gleich));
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

/* Hero: Klick auf das Logo spult zurück und spielt Vermessen und Drucken noch einmal ab */
const sig = $('[data-signet]');
let spult = false;
sig?.addEventListener('click', () => {
  if (still || spult) return;
  spult = true;
  const anims = cssAblauf(sig);
  const ende = Math.max(...anims.map((a) => Number(a.effect?.getComputedTiming().endTime ?? 0)));
  const jetzt = Math.max(...anims.map((a) => Number(a.currentTime ?? 0)));
  spule(anims, Math.min(ende, jetzt), () => {
    anims.forEach((a) => { a.currentTime = 0; a.play(); });
    spult = false;
  });
});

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
  sheet.addEventListener('change', () => {
    sheet.classList.add('changed');
    const shape = visibleShape();
    if (!shape) return;
    const to = vals(shape);
    const from = prev;
    prev = to;
    if (still) return;
    cancelAnimationFrame(raf);
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 300);
      const e = 1 - Math.pow(1 - k, 4);
      shape.setAttribute('points', pts(from.map((f, i) => f + (to[i] - f) * e)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    shape.setAttribute('points', pts(from));
    raf = requestAnimationFrame(step);
  });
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
