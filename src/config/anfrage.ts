/** Formularfelder, die Seite und PHP-Backend gemeinsam nutzen. */
export const kategorien = [
  { id: 'ersatzteil', label: 'Ersatzteil nachbauen', text: 'Ein Teil ist kaputt oder fehlt.' },
  { id: 'scan', label: '3D-Scan', text: 'Ein Bauteil soll digital erfasst werden.' },
  { id: 'cad', label: 'CAD-Konstruktion', text: 'Ein Teil soll konstruiert oder angepasst werden.' },
  { id: 'kleinserie', label: 'Funktionsteile & Kleinserie', text: 'Ein oder mehrere Teile mit Funktion.' },
  { id: 'unternehmen', label: 'Vorrichtung für Betriebe', text: 'Vorrichtung, Lehre, Betriebsmittel.' },
  { id: 'prototyp', label: 'Prototyp & Mehrfarbdruck', text: 'Ein Modell zum Anfassen und Testen.' },
  { id: 'sonstiges', label: 'Etwas anderes', text: 'Beschreiben Sie es einfach.' },
] as const;

export const einsatz = [
  { id: 'innen', label: 'Innenraum' },
  { id: 'aussen', label: 'Draußen, Sonne, Regen' },
  { id: 'waerme', label: 'Wärme' },
  { id: 'wasser', label: 'Wasser, Feuchtigkeit' },
  { id: 'last', label: 'Mechanische Last' },
  { id: 'flexibel', label: 'Soll nachgeben' },
] as const;

export const original = [
  { id: 'ganz', label: 'Ja, vollständig' },
  { id: 'gebrochen', label: 'Ja, aber gebrochen' },
  { id: 'masse', label: 'Nein, aber Maße oder Zeichnung' },
  { id: 'nein', label: 'Nein, es fehlt ganz' },
] as const;
