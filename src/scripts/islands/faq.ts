/** FAQ-Suche: filtert die Fragen beim Tippen, öffnet Treffer und Sprungmarken. */
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');

export default function faq(root: HTMLElement) {
  const input = root.querySelector<HTMLInputElement>('#faq-q');
  const count = root.querySelector('[data-count]');
  const items = [...root.querySelectorAll<HTMLDetailsElement>('details.item')];
  const groups = [...root.querySelectorAll<HTMLElement>('.grp')];
  const texts = items.map((d) => norm(d.dataset.text || ''));
  const total = items.length;
  let raf = 0;
  const run = () => {
    raf = 0;
    const words = norm(input?.value.trim() || '').split(/\s+/).filter(Boolean);
    let n = 0;
    items.forEach((d, i) => {
      const hit = words.every((w) => texts[i].includes(w));
      d.hidden = !hit;
      if (hit) n++;
      if (words.length && words.join('').length >= 3) d.open = hit && n <= 3;
    });
    groups.forEach((g) => (g.hidden = !g.querySelector('details.item:not([hidden])')));
    if (count) count.textContent = words.length ? (n ? `${n} von ${total} Fragen` : 'Keine Treffer. Fragen Sie mich direkt über das Formular.') : '';
  };
  input?.addEventListener('input', () => { if (!raf) raf = requestAnimationFrame(run); });
  // Sprungmarke #faq-… öffnet die Frage
  const openHash = () => {
    const el = location.hash.startsWith('#faq-') ? document.getElementById(location.hash.slice(1)) : null;
    if (el instanceof HTMLDetailsElement) { el.open = true; el.scrollIntoView({ block: 'center' }); }
  };
  addEventListener('hashchange', openHash);
  openHash();
}
