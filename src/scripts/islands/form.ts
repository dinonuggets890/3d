/** Anfrageformular: Schritte, Prüfung, Auftragszettel und Versand per fetch. Ohne JavaScript bleibt es ein normales Formular. */
const RICHTUNG: Record<string, string[]> = {
  aussen: ['ASA'],
  waerme: ['ASA', 'ABS', 'PA6-CF'],
  flexibel: ['TPU'],
  last: ['PETG', 'PA6-CF'],
  wasser: ['PETG', 'ASA'],
  innen: ['PLA', 'PETG'],
};

export default function form(f: HTMLFormElement) {
  f.noValidate = true;
  const steps = [...f.querySelectorAll<HTMLFieldSetElement>('.step')];
  const prog = [...f.querySelectorAll<HTMLLIElement>('.progress li')];
  const back = f.querySelector<HTMLButtonElement>('[data-back]')!;
  const next = f.querySelector<HTMLButtonElement>('[data-next]')!;
  const submit = f.querySelector<HTMLButtonElement>('[data-submit]')!;
  const status = f.querySelector<HTMLElement>('[data-status]')!;
  const stepLive = f.querySelector('[data-step-live]')!;
  const ticket = document.querySelector<HTMLElement>('[data-ticket]');
  const t = f.querySelector<HTMLInputElement>('[data-t]');
  if (t) t.value = String(Date.now());
  let cur = 0;

  const show = (i: number, focus = true) => {
    cur = i;
    steps.forEach((s, k) => s.classList.toggle('on', k === i));
    prog.forEach((p, k) => { p.classList.toggle('on', k === i); p.classList.toggle('done', k < i); });
    back.hidden = i === 0;
    next.hidden = i === steps.length - 1;
    submit.hidden = i !== steps.length - 1;
    stepLive.textContent = `Schritt ${i + 1} von ${steps.length}: ${steps[i].querySelector('legend')?.childNodes[1]?.textContent ?? ''}`;
    if (focus) {
      const top = f.getBoundingClientRect().top + scrollY - 110;
      if (scrollY > top) scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      steps[i].querySelector<HTMLElement>('input:not([type="hidden"]), textarea')?.focus({ preventScroll: true });
    }
  };

  const err = (name: string, bad: boolean) => {
    const box = f.querySelector<HTMLElement>(`[data-err="${name}"]`);
    if (box) box.hidden = !bad;
    f.querySelectorAll<HTMLInputElement>(`[name="${name}"]`).forEach((el) => {
      if (bad) { el.setAttribute('aria-invalid', 'true'); if (box) el.setAttribute('aria-describedby', box.id || (box.id = `e-${name}`)); }
      else el.removeAttribute('aria-invalid');
    });
    return bad;
  };
  const val = (n: string) => (f.elements.namedItem(n) as HTMLInputElement | null)?.value?.trim() ?? '';
  const checks: Record<number, () => string[]> = {
    0: () => (err('kategorie', !f.querySelector('[name="kategorie"]:checked')) ? ['kategorie'] : []),
    1: () => (err('beschreibung', val('beschreibung').length < 20) ? ['beschreibung'] : []),
    2: () => [],
    3: () => [
      ...(err('name', val('name').length < 2) ? ['name'] : []),
      ...(err('email', !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email'))) ? ['email'] : []),
    ],
  };
  const firstBad = (names: string[]) => f.querySelector<HTMLElement>(`[name="${names[0]}"]`)?.focus();

  next.addEventListener('click', () => {
    const bad = checks[cur]();
    if (bad.length) return firstBad(bad);
    show(Math.min(cur + 1, steps.length - 1));
  });
  back.addEventListener('click', () => show(Math.max(cur - 1, 0)));
  // Enter in einem Textfeld springt weiter statt abzusenden
  f.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT' && cur < steps.length - 1) { e.preventDefault(); next.click(); }
  });
  // Kategorie gewählt: kurz zeigen, dann weiter
  f.querySelectorAll<HTMLInputElement>('[name="kategorie"]').forEach((r) => r.addEventListener('change', () => {
    err('kategorie', false);
    if (cur === 0) setTimeout(() => show(1), 220);
  }));

  // Stückzahl
  const stk = f.querySelector<HTMLInputElement>('[name="stueckzahl"]')!;
  const clamp = (n: number) => Math.max(1, Math.min(100000, Math.round(n) || 1));
  f.querySelector('[data-dec]')?.addEventListener('click', () => { stk.value = String(clamp(+stk.value - 1)); stk.dispatchEvent(new Event('input', { bubbles: true })); });
  f.querySelector('[data-inc]')?.addEventListener('click', () => { stk.value = String(clamp(+stk.value + 1)); stk.dispatchEvent(new Event('input', { bubbles: true })); });

  // Zeichen zählen
  const ta = f.querySelector<HTMLTextAreaElement>('[name="beschreibung"]')!;
  const count = f.querySelector('[data-count]');
  ta.addEventListener('input', () => { if (count) count.textContent = String(ta.value.trim().length); if (ta.value.trim().length >= 20) err('beschreibung', false); });

  // Materialrichtung aus dem Einsatz
  const matHint = f.querySelector('[data-mat-hint]');
  const matDefault = matHint?.textContent ?? '';
  const updateHint = () => {
    const sel = [...f.querySelectorAll<HTMLInputElement>('[name="einsatz[]"]:checked')].map((c) => c.value);
    if (!matHint) return;
    if (!sel.length) { matHint.textContent = matDefault; return; }
    const score = new Map<string, number>();
    sel.forEach((s) => (RICHTUNG[s] ?? []).forEach((m, i) => score.set(m, (score.get(m) ?? 0) + 3 - i)));
    const top = [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([m]) => m);
    matHint.textContent = `Erste Richtung: ${top.join(' oder ')}. Endgültig entscheide ich nach der Vermessung.`;
  };
  f.querySelectorAll('[name="einsatz[]"]').forEach((c) => c.addEventListener('change', updateHint));

  // Auftragszettel
  const label = (name: string) => {
    const el = f.querySelector<HTMLInputElement>(`[name="${name}"]:checked`);
    return el?.closest('label')?.querySelector('b, span')?.textContent?.trim() ?? '';
  };
  const setTk = (k: string, v: string) => {
    const dd = ticket?.querySelector<HTMLElement>(`[data-tk="${k}"]`);
    if (!dd) return;
    const txt = v || 'noch offen';
    if (dd.textContent === txt) return;
    dd.textContent = txt;
    dd.classList.remove('set'); void dd.offsetWidth; dd.classList.add('set');
  };
  const syncTicket = () => {
    setTk('kategorie', label('kategorie'));
    setTk('beschreibung', val('beschreibung').slice(0, 90) + (val('beschreibung').length > 90 ? ' …' : ''));
    setTk('original', label('original'));
    setTk('stueckzahl', String(clamp(+stk.value)));
    setTk('einsatz', [...f.querySelectorAll<HTMLInputElement>('[name="einsatz[]"]:checked')].map((c) => c.nextElementSibling?.textContent).join(', '));
    setTk('name', val('name'));
  };
  f.addEventListener('input', syncTicket);
  f.addEventListener('change', syncTicket);
  const nr = ticket?.querySelector('[data-tk-nr]');
  if (nr) nr.textContent = `Nr. ${new Date().toISOString().slice(2, 10).replace(/-/g, '')}`;

  // Thema aus der Adresse vorwählen, z. B. /anfrage?thema=scan
  const thema = new URLSearchParams(location.search).get('thema');
  const pre = thema ? f.querySelector<HTMLInputElement>(`[name="kategorie"][value="${CSS.escape(thema)}"]`) : null;
  if (pre) { pre.checked = true; syncTicket(); show(1, false); } else show(0, false);

  const say = (cls: 'ok' | 'bad' | '', html: string) => {
    status.className = `status ${cls}`;
    status.innerHTML = html;
    status.hidden = false;
  };
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    for (let i = 0; i < steps.length; i++) {
      const bad = checks[i]();
      if (bad.length) { show(i); firstBad(bad); return; }
    }
    if (f.dataset.preview !== undefined) {
      say('', '<h2>Vorschau</h2><p>Hier sendet das Formular noch nicht. Auf zirbelwerk.de geht die Anfrage direkt an mein Postfach.</p>');
      return;
    }
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    try {
      const res = await fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } });
      const data = await res.json().catch(() => ({ ok: false, nachricht: 'Unerwartete Antwort.' }));
      if (res.ok && data.ok) {
        f.querySelectorAll('.step, .nav, .progress').forEach((el) => ((el as HTMLElement).hidden = true));
        say('ok', '<h2>Vielen Dank.</h2><p>Ihre Anfrage ist angekommen. Ich melde mich bei Ihnen, meistens per E-Mail.</p>');
        status.tabIndex = -1;
        status.focus();
      } else {
        const list = Array.isArray(data.fehler) && data.fehler.length ? `<ul>${data.fehler.map((x: string) => `<li>${x.replace(/</g, '&lt;')}</li>`).join('')}</ul>` : '';
        say('bad', `<h2>Noch nicht gesendet</h2><p>${String(data.nachricht ?? '').replace(/</g, '&lt;')}</p>${list}`);
      }
    } catch {
      say('bad', '<h2>Keine Verbindung</h2><p>Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es noch einmal oder schreiben Sie mir eine E-Mail.</p>');
    } finally {
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
    }
  });
}
