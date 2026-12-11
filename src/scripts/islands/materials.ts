/** Materialberater: bewertet die Materialien nach vier Antworten und markiert sie in der Tabelle. */
type W = number | [number, number] | null;
interface M { id: string; name: string; kurz: string; werte: Record<string, W>; filter: string[]; aufwand: string; preis: string; farbe: string; hinweis: string }
const lo = (v: W) => (v === null ? 1 : Array.isArray(v) ? v[0] : v);
const hi = (v: W) => (v === null ? 3 : Array.isArray(v) ? v[1] : v);

function bewerten(m: M, a: Record<string, string>) {
  let s = 0, ok = true, offen = false;
  const why: string[] = [];
  if (a.ort === 'draussen') {
    if (lo(m.werte.aussen) >= 3) { s += 3; why.push('wetter- und UV-beständig'); }
    else if (hi(m.werte.aussen) >= 3) { s += 1; offen = true; }
    else ok = false;
  }
  const need = ({ nein: 0, warm: 2, heiss: 3 } as Record<string, number>)[a.waerme] ?? 0;
  if (need) {
    if (lo(m.werte.waerme) >= need) { s += 3; why.push(need === 3 ? 'hält auch hohe Wärme aus' : 'bleibt bei Wärme formstabil'); }
    else if (hi(m.werte.waerme) >= need) { s += 1; offen = true; }
    else ok = false;
  }
  if (a.flex === 'ja') { if (lo(m.werte.flexibilitaet) >= 3) { s += 5; why.push('gummiartig und elastisch'); } else ok = false; }
  else if (lo(m.werte.flexibilitaet) >= 3) ok = false;
  const key = ({ steif: 'steifigkeit', zaeh: 'zaehigkeit', genau: 'masshaltigkeit' } as Record<string, string>)[a.prio];
  if (key) {
    s += lo(m.werte[key]) * 2 + (hi(m.werte[key]) - lo(m.werte[key])) * 0.5;
    if (lo(m.werte[key]) >= 3) why.push(({ steif: 'sehr steif', zaeh: 'sehr zäh', genau: 'sehr maßhaltig' } as Record<string, string>)[a.prio]);
  }
  if (a.prio === 'preis') {
    s += (m.preis === 'günstig' ? 6 : m.preis === 'mittel' ? 3 : 0) + (m.aufwand === 'niedrig' ? 2 : 0);
    if (m.preis === 'günstig') why.push('günstig und schnell gedruckt');
  }
  if (m.aufwand === 'hoch' && a.prio !== 'steif' && a.waerme !== 'heiss') s -= 2;
  if (m.preis === 'günstig') s += 0.5;
  return { m, s, ok, offen, why };
}

export default function materials(root: HTMLElement) {
  const mats: M[] = JSON.parse(root.dataset.mats || '[]');
  const pick = root.querySelector<HTMLElement>('[data-pick]')!;
  const why = root.querySelector('[data-why]')!;
  const alt = root.querySelector('[data-alt]')!;
  const res = root.querySelector<HTMLElement>('.res')!;
  const form = root.querySelector('form')!;
  const update = () => {
    const a = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    const r = mats.map((m) => bewerten(m, a)).filter((x) => x.ok).sort((x, y) => y.s - x.s);
    document.querySelectorAll('.mt tbody tr').forEach((tr) => tr.classList.remove('hl'));
    if (!r.length) {
      pick.textContent = 'Gespräch';
      res.style.setProperty('--c', '#A8301A');
      why.textContent = 'Diese Kombination ist anspruchsvoll. Beschreiben Sie mir das Teil, dann suche ich gezielt nach einer Lösung.';
      alt.textContent = '';
      return;
    }
    const [best, ...rest] = r;
    if (pick.textContent !== best.m.name) { pick.textContent = best.m.name; pick.classList.remove('swap'); void pick.offsetWidth; pick.classList.add('swap'); }
    res.style.setProperty('--c', best.m.farbe);
    const grund = best.why.length ? `${best.m.name}: ${best.why.join(', ')}.` : best.m.kurz;
    why.textContent = best.offen ? `${grund} Ob es passt, hängt hier von der genauen Sorte ab.` : grund;
    alt.innerHTML = rest.length ? `Auch möglich: ${rest.slice(0, 2).map((x) => `<a href="#${x.m.id}">${x.m.name}</a>`).join(' oder ')}.` : '';
    [best, ...rest.slice(0, 2)].forEach((x) => document.querySelector(`.mt tbody tr[data-id="${x.m.id}"]`)?.classList.add('hl'));
  };
  form.addEventListener('change', update);
  update();
}
