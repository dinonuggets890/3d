/**
 * Materialprüfstand: schematische Darstellung aus den qualitativen Stufen (1 bis 3).
 * Keine Messwerte. Läuft im Build (Startzustand) und im Browser.
 */
type W = number | [number, number] | null;
export type Test = 'biegen' | 'waerme' | 'sonne';
export interface Probe { id: string; name: string; farbe: string; werte: Record<string, W> }

const lo = (v: W, leer = 2) => (v === null ? leer : Array.isArray(v) ? v[0] : v);
const X0 = 86, X1 = 440, H = 18;
const f = (n: number) => n.toFixed(1);

function mischen(hex: string, ziel: string, k: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex), b = p(ziel);
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
}

/** Balken als Polygon, Biegelinie eines Kragträgers */
function balken(d: number, y0: number, von = 0, bis = 1) {
  const n = 24, top: string[] = [], bot: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = von + ((bis - von) * i) / n;
    const x = X0 + (X1 - X0) * t;
    const y = y0 + (d * (3 * t * t - t * t * t)) / 2;
    top.push(`${f(x)},${f(y)}`);
    bot.unshift(`${f(x)},${f(y + H)}`);
  }
  return [...top, ...bot].join(' ');
}

export function bahn(p: Probe, test: Test, L: number, y0: number) {
  const w = p.werte;
  let d = 0, bruch = false, schaden = 0, text = '', offen = false;
  if (test === 'biegen') {
    const flex = lo(w.flexibilitaet), steif = lo(w.steifigkeit), zaeh = lo(w.zaehigkeit);
    d = L * (flex >= 3 ? 118 : (4 - steif) * 24 + 6);
    const grenze = flex >= 3 ? 9 : zaeh === 1 ? 0.62 : zaeh === 2 ? 0.88 : 9;
    bruch = L > grenze;
    text = bruch ? `${p.name} bricht bei hoher Last.`
      : d < 22 ? `${p.name} bleibt fast gerade.`
      : d < 55 ? `${p.name} biegt sich etwas und hält.`
      : `${p.name} gibt deutlich nach${flex >= 3 ? ' und federt zurück' : ''}.`;
  } else if (test === 'waerme') {
    offen = w.waerme === null;
    const r = lo(w.waerme);
    d = 8 + Math.max(0, L * 3.2 - r - 0.15) * 46;
    text = d < 12 ? `${p.name} bleibt formstabil.` : d < 40 ? `${p.name} wird weich und gibt nach.` : `${p.name} verformt sich deutlich.`;
    if (offen) text += ' Hängt vom Grundmaterial ab.';
  } else {
    offen = w.aussen === null;
    const r = lo(w.aussen);
    schaden = Math.max(0, Math.min(1, (L * 3.2 - r - 0.1) / 1.6));
    d = 4;
    text = schaden === 0 ? `${p.name} bleibt stabil und farbtreu.` : schaden < 0.5 ? `${p.name} bleicht aus und wird spröder.` : `${p.name} versprödet und bekommt Risse.`;
    if (offen) text += ' Hängt vom Grundmaterial ab.';
  }

  const farbe = schaden ? mischen(p.farbe, '#D8CFA6', schaden * 0.75) : p.farbe;
  let svg = '';
  if (bruch) {
    const stub = balken(0, y0, 0, 0.08);
    const rest = balken(0, y0, 0.1, 1);
    svg += `<polygon points="${stub}" fill="${farbe}" class="beam"/>`;
    svg += `<g class="fall" style="transform-origin:${X0 + 30}px ${y0 + H}px"><polygon points="${rest}" fill="${farbe}" class="beam"/>`;
    svg += `<line x1="${X1 - 6}" y1="${y0 + H}" x2="${X1 - 6}" y2="${y0 + H + 26}" class="rope"/><rect x="${X1 - 6 - 26}" y="${y0 + H + 26}" width="52" height="38" rx="3" class="weight"/></g>`;
    svg += `<path d="M${X0 + 30} ${y0 - 2}l-5 7 6 4-5 9" class="crack"/>`;
  } else {
    svg += `<polygon points="${balken(d, y0)}" fill="${farbe}" class="beam"/>`;
    if (offen) svg += `<polygon points="${balken(d * 0.35, y0)}" class="ghost"/>`;
    if (test === 'biegen' || test === 'waerme') {
      const yEnd = y0 + d + H;
      const g = test === 'biegen' ? L : 0.25;
      svg += `<line x1="${X1 - 6}" y1="${f(yEnd)}" x2="${X1 - 6}" y2="${f(yEnd + 26)}" class="rope"/>`;
      svg += `<rect x="${f(X1 - 6 - (14 + g * 12))}" y="${f(yEnd + 26)}" width="${f(28 + g * 24)}" height="${f(20 + g * 18)}" rx="3" class="weight"/>`;
    }
    if (schaden > 0.2) {
      const n = Math.round(schaden * 7);
      for (let i = 0; i < n; i++) {
        const x = X0 + 40 + ((X1 - X0 - 60) * (i + 0.5)) / n;
        const y = y0 + (d * (3 * ((x - X0) / (X1 - X0)) ** 2 - ((x - X0) / (X1 - X0)) ** 3)) / 2;
        svg += `<path d="M${f(x)} ${f(y)}l3 5-4 4 3 5" class="crack"/>`;
      }
    }
  }
  svg += `<rect x="${X0 - 52}" y="${y0 - 26}" width="56" height="${H + 52}" rx="6" class="clamp"/>`;
  svg += `<text x="${X0 - 24}" y="${y0 - 34}" text-anchor="middle" class="pl">${p.name}</text>`;
  return { svg, text };
}

export const TESTS: Record<Test, { titel: string; regler: string; stufen: [string, string, string] }> = {
  biegen: { titel: 'Biegen', regler: 'Last', stufen: ['gering', 'mittel', 'hoch'] },
  waerme: { titel: 'Wärme', regler: 'Temperatur', stufen: ['kühl', 'warm', 'heiß'] },
  sonne: { titel: 'Sonne', regler: 'Zeit im Freien', stufen: ['Wochen', 'Monate', 'Jahre'] },
};
