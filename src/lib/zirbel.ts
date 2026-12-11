/**
 * Logo: Zirbelnuss aus runden Druckbahnen, einfarbig.
 * Geometrie aus der Vorlage zirbel_logo_weiss.svg übernommen (verschoben auf 0,0).
 * Jede Reihe ist eine Schicht: Bahnen der Höhe 96, Reihenabstand 130.
 * Reihe 0 ist der Punkt oben, Reihe 9 der Fuß.
 */
export const Z = {
  w: 938,
  h: 1266,
  /** Höhe einer Bahn */
  ph: 96,
  rows: [
    { y: 0, spans: [[421, 517]] },
    { y: 130, spans: [[330, 608]] },
    { y: 260, spans: [[238, 452], [486, 700]] },
    { y: 390, spans: [[153, 341], [375, 563], [597, 785]] },
    { y: 520, spans: [[81, 249], [283, 452], [486, 655], [689, 857]] },
    { y: 650, spans: [[27, 299], [333, 605], [639, 911]] },
    { y: 780, spans: [[0, 209], [243, 452], [486, 695], [729, 938]] },
    { y: 910, spans: [[13, 168], [202, 357], [391, 547], [581, 736], [770, 925]] },
    { y: 1040, spans: [[82, 250], [284, 452], [486, 654], [688, 856]] },
    { y: 1170, spans: [[248, 690]] },
  ] as { y: number; spans: [number, number][] }[],
} as const;

/** Eine Bahn als Pfad (Stadion, bei gleicher Breite und Höhe ein Kreis) */
export const pillPath = (a: number, b: number, y: number, h: number = Z.ph) => {
  const r = h / 2;
  const l = b - a - h;
  return `M${a + r} ${y}h${l}a${r} ${r} 0 0 1 0 ${h}h${-l}a${r} ${r} 0 0 1 0 ${-h}z`;
};

/** Das ganze Logo als ein Pfad */
export const logoPath = () => Z.rows.flatMap((r) => r.spans.map(([a, b]) => pillPath(a, b, r.y))).join('');

/** Komplettes Logo als SVG-Datei in einer Farbe, mit Rand */
export const logoSvg = (fill: string, pad = 40) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${Z.w + 2 * pad} ${Z.h + 2 * pad}" width="${Z.w + 2 * pad}" height="${Z.h + 2 * pad}"><title>Zirbelwerk</title><path fill="${fill}" d="${logoPath()}"/></svg>`;

/** Umriss einer Zirbelnuss für die Scan-Grafik: schmaler Hals, bauchig, runde Spitze */
export const profile = (t: number) => Math.pow(Math.sin(Math.PI * (0.07 + 0.93 * Math.pow(t, 0.88))), 0.62);
