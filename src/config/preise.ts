/**
 * Preisorientierung für /ablauf-preise. Keine Festpreisliste.
 * ab: Zahl in Euro eintragen, solange null steht dort [PREIS].
 */
export const preise = [
  { id: 'ersatzteil', titel: 'Ersatzteil inklusive Konstruktion', ab: null as number | null, text: 'Vermessen, im CAD konstruieren, drucken, Passprobe.' },
  { id: 'datei', titel: 'Druck nach vorhandener Datei', ab: null as number | null, text: 'Sie haben ein fertiges Modell, ich drucke es im passenden Material.' },
  { id: 'scan', titel: '3D-Scan eines Bauteils', ab: null as number | null, text: 'Form erfassen und als Datei liefern, etwa für Ihre eigene Konstruktion.' },
];

/** Typische Dauer, zum Beispiel "meist wenige Tage nach Erhalt des Originals". null zeigt einen Platzhalter. */
export const lieferzeit = null as string | null;

export const faktoren = [
  { id: 'konstruktion', titel: 'Konstruktionsaufwand', kurz: 'Konstruktion', stufen: ['Datei vorhanden', 'Anpassen', 'Neu konstruieren'], text: 'Den größten Unterschied macht die Konstruktion. Liegt ein fertiges Modell vor, fällt sie weg. Ein gebrochenes Teil mit Rastnasen und Passungen braucht mehr Zeit im CAD.' },
  { id: 'material', titel: 'Material', stufen: ['PLA, PETG', 'ABS, ASA, TPU', 'GF, CF, PA6-CF'], text: 'Technische und faserverstärkte Materialien kosten mehr und brauchen mehr Sorgfalt beim Druck, etwa Trocknung und verschleißfeste Düsen.' },
  { id: 'groesse', titel: 'Größe', stufen: ['Handgroß', 'Mittel', 'Über 256 mm, geteilt'], text: 'Größere Teile brauchen mehr Material und Druckzeit. Was nicht auf die Druckplatte passt, teile ich und verschraube oder verklebe es.' },
  { id: 'menge', titel: 'Stückzahl', stufen: ['Ein Stück', 'Einige', 'Kleinserie'], text: 'Konstruktion und Einrichtung fallen nur einmal an. Bei mehreren Stück verteilt sich das, der Preis pro Teil sinkt meist.' },
] as const;
