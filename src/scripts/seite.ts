/**
 * Bedienung der Startseite: aktiver Menüpunkt, Datenblatt, Materialberater und Formular.
 * Ohne JavaScript bleiben Datenblatt, FAQ und Formular trotzdem nutzbar.
 */
import { empfehlen, type Antworten } from './berater';
import { alleVarianten } from '../data/materialien';
import { still, onMotion } from './motion';
import './druckraum';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/* Menü: aktiver Abschnitt, und zu nach dem Antippen */
const links = $$<HTMLAnchorElement>('.hdr .nl');
const spy = new IntersectionObserver(
  (es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.setAttribute('aria-current', String(a.hash === `#${e.target.id}`))); }),
  { rootMargin: '-45% 0px -50% 0px' },
);
$$('main > section').forEach((s) => spy.observe(s));
$$('#mnav a').forEach((a) => a.addEventListener('click', () => $('#mnav')!.hidePopover()));

/* Datenblatt: Umschalten macht das CSS, hier folgt nur die Kopfzeile */
const sheet = $('[data-sheet]');
let showVariant: ((id: string) => void) | undefined;
if (sheet) {
  sheet.addEventListener('change', () => {
    sheet.classList.add('changed');
    const v = $$('article[data-v]', sheet).find((a) => a.getClientRects().length);
    if (v) sheet.dataset.ton = v.dataset.ton!;
    dispatchEvent(new Event('zw:ton'));
  });
  showVariant = (id) => {
    const v = alleVarianten.find((x) => x.id === id);
    if (!v) return;
    const fam = $<HTMLInputElement>(`#fam-${v.familie}`, sheet), va = $<HTMLInputElement>(`#var-${id}`, sheet);
    if (fam) fam.checked = true;
    if (va) va.checked = true;
    sheet.dispatchEvent(new Event('change'));
    sheet.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' });
  };
}

/* Leistungen: gewählte Zeile zeigt ihre Animation. Am Handy laufen die, die gerade im Bild sind. */
const liste = $('[data-leistungen]');
if (liste) {
  const zeilen = $$('li', liste), breit = matchMedia('(min-width: 1000px)'), imBild = new Set<Element>();
  let war = 0;
  const spielen = () => zeilen.forEach((z) => $('.kachel', z)!.classList.toggle('an', imBild.has(z) && !still() && (!breit.matches || z.classList.contains('wahl'))));
  const waehlen = (z: HTMLElement) => {
    if (z.classList.contains('wahl')) return;
    clearTimeout(war);
    const alt = $('li.wahl', liste);
    zeilen.forEach((x) => { x.classList.toggle('wahl', x === z); x.classList.toggle('war', x === alt); });
    war = window.setTimeout(() => alt?.classList.remove('war'), 660);
    spielen();
  };
  const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? imBild.add(e.target.closest('li')!) : imBild.delete(e.target.closest('li')!))); spielen(); }, { threshold: 0.35 });
  zeilen.forEach((z) => {
    io.observe($('.kachel', z)!);
    const l = $('.zeile', z)!;
    l.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') waehlen(z); });
    l.addEventListener('focus', () => waehlen(z));
  });
  // Ohne Maus auf der Liste wandert die Auswahl mit dem Scrollen mit
  const mitte = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && breit.matches && !liste.matches(':hover')) waehlen(e.target.closest('li')!); }), { rootMargin: '-45% 0px -45% 0px' });
  zeilen.forEach((z) => mitte.observe($('.zeile', z)!));
  onMotion(spielen); breit.addEventListener('change', spielen);
}

/* Leistung angeklickt: im Formular ist die passende Auswahl schon gesetzt */
$$('a[data-kategorie]').forEach((a) => a.addEventListener('click', () => {
  const r = $<HTMLInputElement>(`[data-form] input[name="kategorie"][value="${a.dataset.kategorie}"]`);
  if (r) { r.checked = true; r.dispatchEvent(new Event('input', { bubbles: true })); }
}));

/* Materialberater */
const ber = $('[data-berater]');
const LABEL: Record<string, string> = { innen: 'drinnen', aussen: 'draußen', warm: 'warm', heiss: 'heiß', kaum: 'kaum Last', stark: 'starke Last', flexibel: 'flexibel', preis: 'günstig', genau: 'passgenau', optik: 'Optik' };
let berText = '';
if (ber) {
  const form = $<HTMLFormElement>('form', ber)!;
  const name = $('[data-b-name]', ber)!;
  const pick = name.parentElement!;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  let current = '';
  const update = () => {
    const a = Object.fromEntries(new FormData(form)) as unknown as Antworten;
    const r = empfehlen(a);
    current = r.v.id;
    if (name.textContent !== r.v.name) {
      name.textContent = r.v.name;
      pick.classList.remove('swap'); void pick.offsetWidth; pick.classList.add('swap');
    }
    $('[data-b-kick]', ber)!.textContent = r.exakt ? 'Empfehlung' : 'Am nächsten dran';
    $('[data-b-why]', ber)!.innerHTML = r.warum.map((w) => `<li>${esc(w[0].toUpperCase() + w.slice(1))}</li>`).join('');
    const vb = $('[data-b-vb]', ber)!;
    vb.hidden = r.exakt;
    vb.textContent = r.exakt ? '' : `${r.vorbehalt} Das klären wir am besten direkt.`;
    const also = $('[data-b-also]', ber)!;
    also.hidden = !r.auch.length;
    const alt = (v: { id: string; name: string }) => (sheet ? `<button type="button" data-v="${v.id}">${esc(v.name)}</button>` : `<b>${esc(v.name)}</b>`);
    also.innerHTML = r.auch.length ? `Auch möglich: ${r.auch.map(alt).join(' oder ')}` : '';
    const out = $('[data-b-out]', ber)!;
    $('[data-b-outwrap]', ber)!.hidden = !r.raus.length;
    out.innerHTML = r.raus.map((x) => `<li><span><b>${esc(x.name)}</b> ${esc(x.grund)}</span></li>`).join('');
    const tags = Object.values(a).map((x) => LABEL[x]).filter(Boolean);
    berText = `${r.v.name}${tags.length ? ` (${tags.join(', ')})` : ''}`;
  };
  form.addEventListener('change', update);
  update();
  $('[data-b-show]', ber)?.addEventListener('click', () => showVariant?.(current));
  $('[data-b-also]', ber)!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-v]');
    if (b) showVariant?.(b.dataset.v!);
  });
  $('[data-b-ask]', ber)?.addEventListener('click', () => {
    const f = $('[data-form]');
    if (!f) return;
    $<HTMLInputElement>('[data-mat-in]', f)!.value = berText;
    $('[data-mat-name]', f)!.textContent = berText;
    $('[data-mat]', f)!.hidden = false;
    setTimeout(() => $<HTMLTextAreaElement>('textarea', f)?.focus({ preventScroll: true }), 600);
  });
}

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
