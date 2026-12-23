/**
 * Prüfstand und Materialfeld des Beraters.
 * Ein Arm an der Wand trägt ein Gewicht und reagiert auf jede Antwort: Er federt, hängt durch,
 * bleicht aus oder bricht, je nach Material. Darunter wandern alle Materialien in ihre Reihe.
 */
import { urteilen, type Antworten, type Urteil, type V } from './berater';
import { neuStart } from './blende';

type Finder = <T extends Element = HTMLElement>(s: string, r?: ParentNode) => T | null;
const $: Finder = (s, r = document) => r.querySelector(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode) => [...r.querySelectorAll<T>(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gross = (s: string) => s[0].toUpperCase() + s.slice(1);

/* ---------- Der Arm: ein Kragbalken, in zwei Stücken, damit er brechen kann ---------- */
const ARM = { x: 58, y: 76, l: 214, bruch: 0.4 };
const punkt = (d: number, s: number) => ({ x: ARM.x + ARM.l * s - (0.3 * d * d * s * s) / ARM.l, y: ARM.y + (d * s * s * (3 - s)) / 2 });
function stueck(d: number, von: number, bis: number, zacke?: 'l' | 'r') {
  const oben: string[] = [], unten: string[] = [];
  const N = 12;
  for (let i = 0; i <= N; i++) {
    const s = von + ((bis - von) * i) / N;
    const p = punkt(d, s), q = punkt(d, s + 0.01);
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    const h = 13 - 5 * s;
    const nx = -(q.y - p.y) / len, ny = (q.x - p.x) / len;
    oben.push(`${(p.x - nx * h).toFixed(1)} ${(p.y - ny * h).toFixed(1)}`);
    unten.push(`${(p.x + nx * h).toFixed(1)} ${(p.y + ny * h).toFixed(1)}`);
  }
  const b = punkt(d, ARM.bruch);
  const riss = `${(b.x + 5).toFixed(1)} ${(b.y - 4).toFixed(1)}L${(b.x - 4).toFixed(1)} ${(b.y + 3).toFixed(1)}`;
  if (!zacke) return `M${oben.join('L')}L${unten.reverse().join('L')}Z`;
  return zacke === 'r'
    ? `M${oben.join('L')}L${riss}L${unten.reverse().join('L')}Z`
    : `M${oben.join('L')}L${unten.reverse().join('L')}L${riss.split('L').reverse().join('L')}Z`;
}

const LAST = { kaum: { f: 0.35, g: 0.62 }, normal: { f: 0.65, g: 0.85 }, stark: { f: 1, g: 1.1 } };
const NACHGIEBIG = [0, 84, 58, 15, 8, 4]; // Durchbiegung je Steifigkeit

function pruefstand(svg: SVGSVGElement) {
  const heil = $<SVGPathElement>('[data-a0]', svg)!;
  const innen = $<SVGPathElement>('[data-a1]', svg)!, aussen = $<SVGPathElement>('[data-a2]', svg)!, faser = $$<SVGPathElement>('[data-faser]', svg);
  const teil = $<SVGGElement>('[data-teil]', svg)!, last = $<SVGGElement>('[data-last]', svg)!, gewicht = $<SVGGElement>('[data-gewicht]', svg)!;
  const spuren = $<SVGGElement>('[data-spuren]', svg)!;
  // Zustand: Durchbiegung (Feder), Fall des abgebrochenen Stücks, Größe des Gewichts
  const z = { d: 0, dv: 0, fall: 0, fv: 0, g: 0.85 };
  const ziel = { d: 8, bricht: false, g: 0.85, zaeh: 1 };
  const maxFall = () => 236 - 44 * z.g - 14 - punkt(z.d, 0.9).y - 8;

  const malen = () => {
    // Nur zeichnen, was man sieht: den heilen Arm oder die beiden Stücke
    const entzwei = z.fall > 0;
    if (entzwei !== svg.classList.contains('bruch')) svg.classList.toggle('bruch', entzwei);
    const mitFaser = !!svg.dataset.faser;
    if (!entzwei) {
      const g = stueck(z.d, 0, 1);
      heil.setAttribute('d', g);
      if (mitFaser) faser[0].setAttribute('d', g);
    } else {
      const a = stueck(z.d, 0, ARM.bruch, 'r'), b = stueck(z.d, ARM.bruch, 1, 'l');
      innen.setAttribute('d', a);
      aussen.setAttribute('d', b);
      if (mitFaser) { faser[1].setAttribute('d', a); faser[2].setAttribute('d', b); }
    }
    const br = punkt(z.d, ARM.bruch), sp = punkt(z.d, 0.9), f = Math.max(0, z.fall);
    teil.setAttribute('transform', f ? `translate(0 ${f.toFixed(1)}) rotate(${Math.min(16, f * 0.2).toFixed(1)} ${br.x.toFixed(1)} ${br.y.toFixed(1)})` : '');
    last.setAttribute('transform', `translate(${sp.x.toFixed(1)} ${(sp.y + 8 + f).toFixed(1)})`);
    gewicht.setAttribute('transform', `translate(0 14) scale(${z.g.toFixed(3)})`);
    if (!svg.dataset.schaden) return;
    const m = punkt(z.d, 0.5);
    spuren.setAttribute('transform', `translate(0 ${(m.y - ARM.y).toFixed(1)}) rotate(${((Math.atan2(punkt(z.d, 0.7).y - punkt(z.d, 0.3).y, ARM.l * 0.4) * 180) / Math.PI).toFixed(1)} ${m.x.toFixed(1)} ${ARM.y})`);
  };

  let raf = 0, vor = 0;
  const schritt = (t: number) => {
    let dt = Math.min(0.05, (t - vor) / 1000);
    vor = t;
    for (; dt > 0; dt -= 1 / 240) {
      const h = Math.min(dt, 1 / 240);
      // Hitze zieht den Arm langsam nach unten, sonst federt er
      const k = ziel.zaeh < 1 ? 26 : 150, c = ziel.zaeh < 1 ? 9 : 8.5;
      z.dv += ((ziel.d - z.d) * k - z.dv * c) * h;
      z.d += z.dv * h;
      z.g += (ziel.g - z.g) * Math.min(1, 9 * h);
      if (ziel.bricht) {
        z.fv += 1500 * h;
        z.fall += z.fv * h;
        if (z.fall > maxFall()) { z.fall = maxFall(); z.fv = Math.abs(z.fv) < 60 ? 0 : -z.fv * 0.28; }
      } else { z.fv = 0; z.fall += -z.fall * Math.min(1, 11 * h); if (z.fall < 0.3) z.fall = 0; }
    }
    malen();
    const ruhe = Math.abs(z.dv) < 0.4 && Math.abs(z.d - ziel.d) < 0.15 && Math.abs(z.g - ziel.g) < 0.003 && (ziel.bricht ? z.fv === 0 : z.fall === 0);
    raf = ruhe ? 0 : requestAnimationFrame(schritt);
  };
  let bruchZeit = 0, vorher = '';

  let zuletzt: [Antworten, Urteil] | undefined;
  const zeige = (a: Antworten, u: Urteil) => {
    zuletzt = [a, u];
    const schaden = u.befunde.find((b) => b.hart)?.was ?? '';
    const w = u.v.werte;
    ziel.g = LAST[a.last].g;
    ziel.zaeh = schaden === 'hitze' ? 0 : 1;
    ziel.d = schaden === 'hitze' ? 84 : Math.min(84, NACHGIEBIG[w.steif] * LAST[a.last].f * (w.flex >= 4 ? 1.35 : 1));
    const bricht = schaden === 'last' || schaden === 'stoss' || schaden === 'sonne';
    const jetzt = `${u.v.id}|${a.last}|${schaden}|${a.ort}|${a.kontakt}`;
    const neu = jetzt !== vorher;
    vorher = jetzt;
    svg.style.setProperty('--glut', String(Math.min(1, Math.max(0, (a.waerme - 45) / 150))));
    svg.classList.toggle('warm', a.waerme >= 60);
    $('[data-grad]', svg)!.textContent = `${a.waerme} °C`;
    if (!neu) return; // am Regler gezogen, ohne dass sich am Teil etwas ändert
    svg.style.setProperty('--teil', u.v.farbe);
    svg.dataset.ort = a.ort;
    svg.dataset.kontakt = a.kontakt;
    svg.dataset.schaden = schaden;
    svg.dataset.faser = /-(CF|GF)\b/i.exec(u.v.name)?.[1].toLowerCase() ?? '';
    clearTimeout(bruchZeit);
    if (still) {
      Object.assign(z, { d: ziel.d, dv: 0, g: ziel.g });
      z.fall = bricht ? maxFall() : 0;
      malen();
      return;
    }
    if (!bricht) ziel.bricht = false;
    else if (!ziel.bricht) bruchZeit = window.setTimeout(() => { z.fv = 0; ziel.bricht = true; start(); }, schaden === 'sonne' ? 700 : 320);
    z.dv += 70 + 90 * LAST[a.last].f; // kleiner Ruck, damit man sieht, dass etwas dranhängt
    start();
  };
  // Klick: noch einmal belasten
  if (!still) svg.addEventListener('click', () => neuStart(svg, () => {
    if (!zuletzt) return;
    Object.assign(z, { d: 0, dv: 0, fall: 0, fv: 0, g: 0.85 });
    ziel.bricht = false;
    vorher = '';
    zeige(...zuletzt);
  }));
  return zeige;
  function start() { if (!raf) { vor = performance.now(); raf = requestAnimationFrame(schritt); } }
}

/* ---------- Berater ---------- */
const EMPFEHLUNG = { passt: 'Empfehlung', abstriche: 'Empfehlung, mit Abstrichen', raus: 'Am nächsten dran' };
const ANDERES = { passt: 'Passt auch', abstriche: 'Geht mit Abstrichen', raus: 'Fällt raus' };
export function berater(ber: HTMLElement, zeigeBlatt?: (id: string) => void) {
  const form = $<HTMLFormElement>('form', ber)!;
  const regler = $<HTMLInputElement>('[name="waerme"]', form)!;
  const reihen = Object.fromEntries($$('[data-k]', ber).map((r) => [r.dataset.k!, r]));
  const marken = new Map($$<HTMLButtonElement>('.tok', ber).map((t) => [t.dataset.v!, t]));
  const name = $('[data-b-name]', ber)!;
  const res = $('[data-res]', ber)!;
  const stand = pruefstand($<SVGSVGElement>('[data-stand]', ber)!);
  let liste: Urteil[] = [];
  let gewaehlt = ''; // angetipptes Material, leer heißt Empfehlung
  let ordnung = '';
  let feldSichtbar = false;
  const laufend = new Map<HTMLElement, Animation>();

  const lies = (): Antworten => {
    const d = Object.fromEntries(new FormData(form)) as Record<string, string>;
    return { ...d, waerme: Number(d.waerme) } as unknown as Antworten;
  };

  /** Marken wandern von ihrer alten an ihre neue Stelle */
  const sortieren = (sanft: boolean) => {
    const neu = liste.map((u) => `${u.v.id}:${u.klasse}`).join();
    if (neu === ordnung) return;
    ordnung = neu;
    // Außer Sicht (am Handy, während man oben antwortet) genügt das Umsortieren
    const zeigt = sanft && !still && feldSichtbar;
    const vorher = new Map([...marken].map(([id, t]) => [id, { r: zeigt ? t.getBoundingClientRect() : null, k: t.dataset.klasse }]));
    laufend.forEach((x) => x.cancel());
    laufend.clear();
    for (const u of liste) {
      const t = marken.get(u.v.id)!;
      t.dataset.klasse = u.klasse;
      $('[data-grund]', t)!.textContent = u.befunde[0]?.kurz ?? '';
      $('.tk', reihen[u.klasse])!.append(t);
    }
    for (const [k, r] of Object.entries(reihen)) {
      const n = liste.filter((u) => u.klasse === k).length;
      $('[data-n]', r)!.textContent = String(n);
      r.classList.toggle('leer', !n);
    }
    if (!zeigt) return;
    // Erst alles messen, dann bewegen: sonst rechnet der Browser das Layout für jede Marke neu
    const weg = liste.map((u) => {
      const t = marken.get(u.v.id)!, a = vorher.get(u.v.id)!, b = t.getBoundingClientRect();
      return { t, dx: a.r!.left - b.left, dy: a.r!.top - b.top, wechsel: a.k !== u.klasse };
    });
    let i = 0;
    for (const { t, dx, dy, wechsel } of weg) {
      if (Math.abs(dx) + Math.abs(dy) < 1) continue;
      laufend.set(t, t.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
        duration: wechsel ? 520 : 360, delay: wechsel ? Math.min(i++ * 18, 140) : 0, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards',
      }));
    }
  };

  const zeigen = (a: Antworten) => {
    const top = liste[0];
    const u = liste.find((x) => x.v.id === gewaehlt) ?? top;
    const v: V = u.v;
    if (name.textContent !== v.name) {
      name.textContent = v.name;
      if (!still) name.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 250, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    }
    res.style.setProperty('--c', v.farbe);
    res.dataset.klasse = u.klasse;
    $('[data-b-kick]', ber)!.textContent = (u === top ? EMPFEHLUNG : ANDERES)[u.klasse];
    const zeile = (cls: string, text: string) => { const li = document.createElement('li'); li.className = cls; li.textContent = gross(text); return li; };
    const gruende = [
      ...u.befunde.slice(0, 3).map((b) => zeile(b.hart ? 'nein' : 'naja', b.text)),
      ...(u.klasse === 'raus' ? [] : u.warum.slice(0, Math.max(0, 3 - u.befunde.length)).map((w) => zeile('ja', w))),
    ];
    const why = $('[data-b-why]', ber)!;
    if (why.textContent !== gruende.map((x) => x.textContent).join('')) why.replaceChildren(...gruende);
    $('[data-b-zurueck]', ber)!.hidden = u === top;
    $('[data-b-zurueck]', ber)!.textContent = `Zur Empfehlung: ${top.v.name}`;
    marken.forEach((t, id) => { t.setAttribute('aria-pressed', String(id === v.id)); t.classList.toggle('top', id === top.v.id); });
    stand(a, u);
  };

  let sagen = 0;
  const update = (sanft = true) => {
    const a = lies();
    gewaehlt = '';
    liste = urteilen(a);
    regler.style.setProperty('--p', String((a.waerme - Number(regler.min)) / (Number(regler.max) - Number(regler.min))));
    regler.setAttribute('aria-valuetext', `${a.waerme} Grad Celsius`);
    $('[data-b-grad]', ber)!.textContent = `${a.waerme} °C`;
    $$<HTMLButtonElement>('[data-setz]', ber).forEach((b) => b.classList.toggle('an', Number(b.dataset.setz) === a.waerme));
    $$('[data-grenze]', ber).forEach((g) => g.classList.toggle('weg', Number(g.dataset.grenze) < a.waerme));
    sortieren(sanft);
    zeigen(a);
    // Screenreader hören das Ergebnis, sobald der Regler ruht
    clearTimeout(sagen);
    if (sanft) sagen = window.setTimeout(() => {
      const n = liste.filter((u) => u.klasse === 'passt').length;
      $('[data-b-live]', ber)!.textContent = `${EMPFEHLUNG[liste[0].klasse]}: ${liste[0].v.name}. ${n} von ${liste.length} Materialien passen.`;
    }, 500);
  };
  // Beim Ziehen am Regler kommen mehr Ereignisse als Bilder: je Bild einmal rechnen
  let bild = 0;
  form.addEventListener('input', () => { bild ||= requestAnimationFrame(() => { bild = 0; update(); }); });
  form.addEventListener('submit', (e) => e.preventDefault());
  $$<HTMLButtonElement>('[data-setz]', ber).forEach((b) => b.addEventListener('click', () => { regler.value = b.dataset.setz!; update(); }));
  $('[data-feld]', ber)!.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('.tok');
    if (!t) return;
    clearTimeout(sagen);
    gewaehlt = t.dataset.v!;
    zeigen(lies());
    $('[data-b-live]', ber)!.textContent = `${name.textContent}: ${$('[data-b-kick]', ber)!.textContent}. ${$$('li', $('[data-b-why]', ber)!).map((x) => x.textContent).join('. ')}`;
  });
  $('[data-b-zurueck]', ber)!.addEventListener('click', () => { gewaehlt = ''; zeigen(lies()); });
  update(false);

  // Hitze und Tropfen bewegen sich nur, solange man sie sieht
  new IntersectionObserver(([e]) => res.classList.toggle('sichtbar', e.isIntersecting)).observe($('[data-stand]', ber)!);

  new IntersectionObserver(([e]) => { feldSichtbar = e.isIntersecting; }).observe($('[data-feld]', ber)!);

  const aktuell = () => liste.find((x) => x.v.id === gewaehlt)?.v ?? liste[0].v;
  $('[data-b-show]', ber)?.addEventListener('click', () => zeigeBlatt?.(aktuell().id));
  const WORT: Record<string, string> = { aussen: 'draußen', kaum: 'kaum Last', stark: 'starke Last', wasser: 'Wasser', chemie: 'Öl oder Chemie', elastisch: 'elastisch', weich: 'weich', preis: 'günstig', genau: 'passgenau', optik: 'Optik' };
  $('[data-b-ask]', ber)?.addEventListener('click', () => {
    const f = $('[data-form]');
    if (!f) return;
    const a = lies();
    const tags = [WORT[a.ort], a.waerme >= 40 ? `${a.waerme} °C` : '', WORT[a.last], WORT[a.kontakt], WORT[a.art], WORT[a.prio]].filter(Boolean);
    const text = `${aktuell().name}${tags.length ? ` (${tags.join(', ')})` : ''}`;
    $<HTMLInputElement>('[data-mat-in]', f)!.value = text;
    $('[data-mat-name]', f)!.textContent = text;
    $('[data-mat]', f)!.hidden = false;
    setTimeout(() => $<HTMLTextAreaElement>('textarea', f)?.focus({ preventScroll: true }), 600);
  });
}
