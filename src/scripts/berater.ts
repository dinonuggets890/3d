/**
 * Materialberater: sechs Antworten, dazu ein Urteil für jedes Material.
 * Harte Befunde schließen aus, weiche sind Abstriche, mit denen man leben oder die man lösen kann
 * (etwa Lack gegen UV). Unter den passenden gewinnt das einfachste und günstigste,
 * gewichtet nach der Priorität. Passt nichts, steht vorn, was am nächsten dran ist.
 */
import { alleVarianten } from '../data/materialien';

export type V = (typeof alleVarianten)[number];
export interface Antworten {
  ort: 'innen' | 'aussen';
  /** Einsatztemperatur in °C */
  waerme: number;
  last: 'kaum' | 'normal' | 'stark';
  kontakt: 'trocken' | 'wasser' | 'chemie';
  art: 'starr' | 'elastisch' | 'weich';
  prio: 'ausgewogen' | 'preis' | 'genau' | 'optik';
}
export interface Befund {
  /** Was im Prüfstand passiert */
  was: 'hitze' | 'sonne' | 'last' | 'stoss' | 'biegt' | 'starr' | 'haerte' | 'feuchte' | 'chemie';
  hart: boolean;
  text: string;
  kurz: string;
}
export type Klasse = 'passt' | 'abstriche' | 'raus';
export interface Urteil { v: V; klasse: Klasse; befunde: Befund[]; warum: string[] }

/** Alles, was gegen ein Material spricht. Leer heißt: passt. */
export function befunde(v: V, a: Antworten): Befund[] {
  const w = v.werte;
  const b: Befund[] = [];
  const add = (was: Befund['was'], hart: boolean, kurz: string, text: string) => b.push({ was, hart, kurz, text });
  const starr = a.art === 'starr';
  if (!starr && w.flex < 4) add('starr', true, 'zu starr', 'ist starr und federt nicht');
  if (starr && w.flex >= 4) add('biegt', true, 'zu weich', 'gibt unter Last nach');
  if (v.temp < a.waerme) add('hitze', true, `bis ${v.temp} °C`, `wird schon ab etwa ${v.temp} °C weich`);
  else if (v.temp < a.waerme + 10) add('hitze', false, 'knapp', `hat bei ${a.waerme} °C kaum noch Reserve`);
  if (a.ort === 'aussen' && w.wetter <= 2) add('sonne', true, 'UV', 'versprödet auf Dauer in der Sonne');
  else if (a.ort === 'aussen' && w.wetter === 3) add('sonne', false, 'UV-Schutz', 'braucht draußen einen UV-Schutz, etwa Lack');
  if (a.kontakt === 'chemie' && v.chemie <= 2) add('chemie', true, 'Chemie', 'verträgt Öl und Lösemittel schlecht');
  else if (a.kontakt === 'chemie' && v.chemie === 3) add('chemie', false, 'Stoff prüfen', 'hält nicht jedem Stoff stand, das prüfe ich vorher');
  if (a.kontakt === 'wasser' && v.feuchte <= 2) add('feuchte', false, 'nimmt Wasser auf', 'nimmt Feuchtigkeit auf und wird dadurch etwas weicher');
  if (starr && a.last === 'stark') {
    if (w.steif <= 2) add('last', true, 'Last', 'ist für hohe Last nicht steif genug');
    else if (w.steif === 3) add('last', false, 'dicker', 'muss für hohe Last dicker ausgelegt werden');
  }
  if (starr && a.last !== 'kaum' && w.zaeh <= 2) add('stoss', a.last === 'stark' && w.steif < 5, 'Stöße', 'bricht bei Stößen eher');
  if (a.art === 'weich' && w.flex === 4) add('haerte', false, 'fester', 'federt, ist aber fester als gewünscht');
  if (a.art === 'elastisch' && w.flex === 5) add('haerte', false, 'weicher', 'ist weicher als gewünscht');
  return b.sort((x, y) => Number(y.hart) - Number(x.hart));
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
  if (a.kontakt === 'chemie') s += v.chemie * 0.8;
  if (a.kontakt === 'wasser') s += v.feuchte * 0.3;
  // Mehr Wärmereserve als nötig kostet nur: Hochleistung erst, wenn sie gebraucht wird
  return s + w.mass * 0.05 - Math.max(0, v.temp - a.waerme) / 40;
}

function warum(v: V, a: Antworten) {
  const w = v.werte;
  const r: string[] = [];
  if (a.art === 'weich' && w.flex >= 5) r.push('weich und dehnbar, dämpft und dichtet');
  if (a.art === 'elastisch' && w.flex === 4) r.push('federt und behält dabei seine Form');
  if (a.waerme >= 60 && v.temp >= a.waerme) r.push(`formstabil bis etwa ${v.temp} °C`);
  if (a.ort === 'aussen' && w.wetter >= 4) r.push('UV- und wetterbeständig');
  if (a.kontakt === 'chemie' && v.chemie >= 4) r.push(v.chemie >= 5 ? 'sehr beständig gegen Öl und Chemikalien' : 'beständig gegen Öl und Fett');
  if (a.kontakt === 'wasser' && v.feuchte >= 4) r.push('nimmt kaum Feuchtigkeit auf');
  if (a.art === 'starr' && a.last === 'stark' && w.steif >= 4) r.push(w.steif >= 5 ? 'sehr steif, auch unter hoher Last' : 'steif genug für hohe Last');
  if (a.art === 'starr' && a.last === 'normal' && w.zaeh >= 3) r.push(w.zaeh >= 4 ? 'zäh, bricht nicht so schnell' : 'zäh genug für den Alltag');
  if ((a.prio === 'genau' || a.last === 'kaum') && w.mass >= 4) r.push(w.mass >= 5 ? 'sehr maßhaltig, saubere Kanten' : 'maßhaltig');
  if (a.prio === 'optik' && v.optik >= 3) r.push('matte, hochwertige Oberfläche');
  if (v.preis === 1) r.push('günstig im Druck');
  return r.slice(0, 3);
}

/** Alle Materialien, das beste zuerst. */
export function urteilen(a: Antworten): Urteil[] {
  // Starr oder flexibel ist nicht verhandelbar, deshalb zählt das am meisten.
  // Bei Hitze zählt, wie viel fehlt: Hält nichts stand, steht vorn, was am meisten aushält.
  const hart = (v: V, x: Befund) => (x.was === 'biegt' || x.was === 'starr' ? 60 : x.was === 'hitze' ? 10 + (a.waerme - v.temp) / 10 : 10);
  const schwere = (v: V, b: Befund[]) => b.reduce((n, x) => n + (x.hart ? hart(v, x) : 1), 0);
  return alleVarianten
    .map((v) => ({ v, b: befunde(v, a), s: punkte(v, a) }))
    .sort((x, y) => schwere(x.v, x.b) - schwere(y.v, y.b) || y.s - x.s)
    .map(({ v, b }) => ({ v, befunde: b, warum: warum(v, a), klasse: b.some((x) => x.hart) ? 'raus' : b.length ? 'abstriche' : 'passt' }));
}
