/** Auswahl im Anfrageformular. Seite und PHP-Backend (api/config.php) nutzen dieselbe Liste. */
export const kategorien = [
  { id: 'ersatzteil', label: 'Ersatzteil' },
  { id: 'scan', label: '3D-Scan' },
  { id: 'konstruktion', label: 'Konstruktion' },
  { id: 'kleinserie', label: 'Kleinserie' },
  { id: 'prototyp', label: 'Prototyp' },
  { id: 'sonstiges', label: 'Etwas anderes' },
] as const;
