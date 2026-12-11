/**
 * Materialberater: fünf Antworten, eine Empfehlung mit Begründung.
 * Erst wird ausgeschlossen, was nicht passt (mit Grund), dann unter dem Rest
 * das einfachste und günstigste Material gewählt, gewichtet nach der Priorität.
 * Passt nichts, wird das Material vorgeschlagen, das am nächsten dran ist.
 */
import { alleVarianten, familien } from '../data/materialien';

type V = (typeof alleVarianten)[number];
export interface Antworten {
  ort: 'innen' | 'aussen';
  waerme: 'normal' | 'warm' | 'heiss';
  last: 'kaum' | 'normal' | 'stark';
  art: 'starr' | 'flexibel';
  prio: 'ausgewogen' | 'preis' | 'genau' | 'optik';
}
const TEMP = { normal: 0, warm: 80, heiss: 120 } as const;

/** Alle Gründe, warum ein Material nicht passt. Leer heißt: passt. */
export function gruende(v: V, a: Antworten): string[] {
  const w = v.werte;
  const g: string[] = [];
  if (a.art === 'flexibel' && w.flex < 4) g.push('ist starr, nicht gummiartig');
  if (a.art === 'starr' && w.flex >= 4) g.push('gibt unter Last nach');
  if (a.ort === 'aussen' && w.wetter < 4) g.push('ist nicht dauerhaft UV- und wetterfest');
  const t = TEMP[a.waerme];
  if (t && v.temp < t) g.push(`wird schon ab ca. ${v.temp} °C weich`);
  if (a.art === 'starr' && a.last === 'stark' && w.steif < 4) g.push('ist für hohe Last nicht steif genug');
  if (a.art === 'starr' && a.last !== 'kaum' && w.zaeh < 3) g.push('bricht bei Stößen eher');
  return g;
}

function punkte(v: V, a: Antworten) {
  const w = v.werte;
  let s =
    a.prio === 'preis' ? -v.preis * 3 - v.aufwand * 1.2
    : a.prio === 'genau' ? w.mass * 3 - v.preis * 0.8 - v.aufwand * 0.3
    : a.prio === 'optik' ? v.optik * 3 - v.preis * 0.8 + w.mass * 0.3
    : -v.preis * 2 - v.aufwand * 1.2;
  if (a.last === 'stark') s += w.steif * 0.8 + w.zaeh * 0.4;
  if (a.last === 'normal') s += w.zaeh * 0.4;
  if (a.last === 'kaum') s += w.mass * 0.3;
  if (a.ort === 'aussen') s += w.wetter * 0.3;
  if (a.art === 'flexibel') s += w.flex;
  return s + w.mass * 0.05;
}

function warum(v: V, a: Antworten) {
  const w = v.werte;
  const r: string[] = [];
  if (a.art === 'flexibel') r.push('flexibel und gummiartig, dämpft und dichtet');
  if (a.ort === 'aussen' && w.wetter >= 4) r.push('UV- und wetterbeständig');
  if (a.waerme !== 'normal' && v.temp >= TEMP[a.waerme]) r.push(`formstabil bis ca. ${v.temp} °C`);
  if (a.art === 'starr' && a.last === 'stark') r.push(w.steif >= 5 ? 'sehr steif und fest, auch unter Dauerlast' : 'steif und fest genug für hohe Last');
  if (a.art === 'starr' && a.last === 'normal') r.push(w.zaeh >= 4 ? 'zäh, bricht nicht so schnell' : 'zäh genug für den Alltag');
  if ((a.prio === 'genau' || a.last === 'kaum') && w.mass >= 4) r.push(w.mass >= 5 ? 'sehr maßhaltig, saubere Kanten' : 'maßhaltig');
  if (a.prio === 'optik' && v.optik >= 3) r.push('matte, hochwertige Oberfläche');
  if (v.preis === 1) r.push('günstig im Druck');
  else if (a.prio === 'preis') r.push('das günstigste Material, das alles erfüllt');
  return [...new Set(r)].slice(0, 3);
}

export function empfehlen(a: Antworten) {
  // Starr oder flexibel ist nicht verhandelbar, deshalb zählt dieser Grund dreifach
  const gewicht = (g: string[]) => g.reduce((n, x) => n + (/gummiartig|nachgeben|gibt unter/.test(x) ? 3 : 1), 0);
  const bewertet = alleVarianten
    .map((v) => ({ v, g: gruende(v, a), s: punkte(v, a) }))
    .sort((x, y) => gewicht(x.g) - gewicht(y.g) || y.s - x.s);
  const passend = bewertet.filter((x) => x.g.length === 0);
  const top = bewertet[0];
  const exakt = top.g.length === 0;
  const auch = passend.slice(1, 3).map((x) => x.v);
  // Raus: je Familie das Grundmaterial, wenn es nicht passt, mit dem ersten Grund
  const raus = familien
    .map((f) => bewertet.find((x) => x.v.id === f.varianten[0].id)!)
    .filter((x) => x.g.length > 0 && x.v.id !== top.v.id)
    .slice(0, 3)
    .map((x) => ({ name: x.v.name, grund: x.g[0] }));
  return {
    v: top.v,
    exakt,
    warum: exakt ? warum(top.v, a) : [],
    vorbehalt: exakt ? '' : `${top.v.name} kommt am nächsten, ${top.g[0]}.`,
    auch,
    raus,
  };
}
