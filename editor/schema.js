/**
 * Aufbau der Editor-Oberfläche: welche Seiten es gibt, welche Datei jede Seite bearbeitet
 * und welche Felder darin stehen. Wird im Browser geladen (editor/ui/app.js).
 *
 * Feldtypen: text, textarea, number, toggle, select, color, scale, image, strings,
 * list (Liste von Einträgen), group (verschachteltes Objekt), bereich (Bereich an/aus),
 * info (nur Hinweistext).
 */

export const TOKENS = ['{name}', '{inhaber}', '{stadt}', '{email}', '{telefon}', '{volumen}'];
export const TOKENS_RECHT = [...TOKENS, '{anschrift}', '{hoster}', '{ust}', '{bestaetigung}', '{anfragenProStunde}', '{stand}', '{jahr}'];
export const MD = 'Text-Format: **fett**, [Linktext](/datenschutz), Leerzeile für neuen Absatz, Zeilen mit „- “ werden zur Liste.';

export const BEREICH_NAMEN = {
  laufband: 'Laufband mit Materialien',
  leistungen: 'Leistungen',
  ablauf: 'Ablauf',
  material: 'Material-Datenblatt',
  berater: 'Materialberater',
  projekte: 'Bisherige Projekte',
  stimmen: 'Bewertungen',
  'ueber-mich': 'Über mich',
  faq: 'FAQ',
  anfrage: 'Anfrageformular',
};

const kopf = (eyebrow = true) => [
  ...(eyebrow ? [{ type: 'text', key: 'eyebrow', label: 'Kleine Überschrift', hint: 'Steht klein über dem Titel, in Grün.' }] : []),
  { type: 'text', key: 'titel', label: 'Titel', hint: 'Dunkler Teil, bekommt automatisch einen grünen Punkt.' },
  { type: 'text', key: 'rest', label: 'Titel, grauer Teil', hint: 'Optional. Steht grau hinter dem Titel.' },
];

const variante = [
  { type: 'text', key: 'name', label: 'Name', hint: 'z. B. PETG-CF. Daraus entsteht auch die interne Kennung.' },
  { type: 'text', key: 'lang', label: 'Voller Name' },
  { type: 'text', key: 'kurz', label: 'Kurzbeschreibung' },
  { type: 'color', key: 'farbe', label: 'Farbe im Berater' },
  {
    type: 'group', key: 'werte', label: 'Eigenschaften (1 gering bis 5 sehr hoch)', felder: [
      { type: 'scale', key: 'steif', label: 'Steifigkeit', min: 1, max: 5 },
      { type: 'scale', key: 'zaeh', label: 'Zähigkeit', min: 1, max: 5 },
      { type: 'scale', key: 'waerme', label: 'Wärme', min: 1, max: 5 },
      { type: 'scale', key: 'wetter', label: 'Wetter & UV', min: 1, max: 5 },
      { type: 'scale', key: 'flex', label: 'Flexibilität', min: 1, max: 5 },
      { type: 'scale', key: 'mass', label: 'Maßhaltigkeit', min: 1, max: 5 },
    ],
  },
  { type: 'number', key: 'temp', label: 'Formstabil bis (°C)', min: 0, max: 400, step: 5 },
  { type: 'scale', key: 'chemie', label: 'Beständig gegen Öl und Chemie', min: 1, max: 5, hint: 'Nur für den Berater.' },
  { type: 'scale', key: 'feuchte', label: 'Unempfindlich gegen Feuchtigkeit', min: 1, max: 5, hint: 'Nur für den Berater.' },
  { type: 'scale', key: 'preis', label: 'Preisklasse', min: 1, max: 3, labels: ['günstig', 'mittel', 'höher'] },
  { type: 'scale', key: 'aufwand', label: 'Aufwand im Druck', min: 1, max: 3, labels: ['einfach', 'mittel', 'aufwendig'], hint: 'Fließt in die Empfehlung des Beraters ein.' },
  { type: 'scale', key: 'optik', label: 'Optik', min: 1, max: 3, labels: ['normal', 'gut', 'matt, hochwertig'], hint: 'Zählt im Berater bei „Optik“.' },
  { type: 'strings', key: 'gutFuer', label: 'Gut für', neu: 'Neuer Einsatzzweck' },
  { type: 'text', key: 'beachten', label: 'Zu beachten' },
];

const NEUE_VARIANTE = {
  name: 'Neu', lang: '', kurz: '', farbe: '#8a8f98',
  werte: { steif: 3, zaeh: 3, waerme: 3, wetter: 3, flex: 2, mass: 3 },
  temp: 70, chemie: 3, feuchte: 3, preis: 2, aufwand: 2, optik: 2, gutFuer: [], beachten: '',
};

export const SEITEN = [
  {
    id: 'allgemein', titel: 'Allgemein', datei: 'allgemein', ziel: '',
    text: 'Name, Kontakt und Angaben, die auf allen Seiten gebraucht werden.',
    felder: [
      { type: 'text', key: 'name', label: 'Name des Betriebs' },
      { type: 'text', key: 'inhaber', label: 'Inhaber' },
      { type: 'text', key: 'stadt', label: 'Stadt', hint: 'Steht überall, wo {stadt} im Text vorkommt.' },
      { type: 'text', key: 'email', label: 'E-Mail', inputmode: 'email', hint: 'An diese Adresse gehen auch die Anfragen aus dem Formular.' },
      { type: 'text', key: 'telefon', label: 'Telefon', placeholder: '+49 821 …', hint: 'Leer lassen, wenn keine Nummer erscheinen soll. Im Impressum bleibt dann ein Platzhalter.' },
      {
        type: 'group', key: 'adresse', label: 'Anschrift (für Impressum und Datenschutz)', felder: [
          { type: 'text', key: 'strasse', label: 'Straße und Hausnummer' },
          { type: 'text', key: 'plz', label: 'PLZ' },
          { type: 'text', key: 'ort', label: 'Ort' },
        ],
      },
      { type: 'text', key: 'url', label: 'Adresse der Website', hint: 'Mit https://, ohne Schrägstrich am Ende.' },
      {
        type: 'group', key: 'druckvolumen', label: 'Druckbares Volumen in mm', felder: [
          { type: 'number', key: 'x', label: 'Breite', min: 1, max: 5000 },
          { type: 'number', key: 'y', label: 'Tiefe', min: 1, max: 5000 },
          { type: 'number', key: 'z', label: 'Höhe', min: 1, max: 5000 },
        ],
      },
      {
        type: 'group', key: 'seo', label: 'Suchmaschinen', felder: [
          { type: 'text', key: 'titel', label: 'Seitentitel', max: 60, hint: 'Höchstens 60 Zeichen. Steht im Browser-Tab und bei Google.' },
          { type: 'textarea', key: 'beschreibung', label: 'Beschreibung', rows: 3, max: 155, hint: 'Höchstens 155 Zeichen. Der Text unter dem Titel bei Google.' },
        ],
      },
      { type: 'group', key: 'kopf', label: 'Kopfzeile', felder: [{ type: 'text', key: 'knopf', label: 'Knopf rechts oben' }] },
      {
        type: 'group', key: 'fuss', label: 'Fußzeile', felder: [
          { type: 'textarea', key: 'claim', label: 'Satz in der Fußzeile', rows: 2, tokens: TOKENS },
          { type: 'text', key: 'linkAnfrage', label: 'Link zur Anfrage', hint: 'Leer lassen, um den Link auszublenden.' },
        ],
      },
      {
        type: 'group', key: 'seite404', label: 'Seite „Nicht gefunden“', felder: [
          { type: 'text', key: 'titel', label: 'Titel' },
          { type: 'textarea', key: 'text', label: 'Text', rows: 2, md: true },
        ],
      },
      { type: 'toggle', key: 'platzhalterSichtbar', label: 'Offene Platzhalter [TODO …] gelb markieren', hint: 'Hilft beim Finden. Vor dem Livegang alle Platzhalter ausfüllen.' },
    ],
  },
  {
    id: 'bereiche', titel: 'Bereiche', datei: 'bereiche', ziel: '',
    text: 'Welche Bereiche die Startseite zeigt, in welcher Reihenfolge und ob sie oben im Menü stehen. Der Start (Hero) steht immer oben.',
    felder: [
      {
        type: 'list', key: 'bereiche', fixed: true, sortable: true, offen: true,
        itemTitle: (b) => BEREICH_NAMEN[b.id] ?? b.id,
        item: [
          { type: 'text', key: 'nav', label: 'Name im Menü', when: (b) => b.id !== 'laufband' },
          { type: 'toggle', key: 'inNav', label: 'Oben im Menü zeigen', when: (b) => b.id !== 'laufband' },
        ],
      },
    ],
  },
  {
    id: 'start', titel: 'Start', datei: 'start', ziel: '#inhalt',
    text: 'Der große Einstieg ganz oben: Im Logo fehlt ein Teil, es wird vermessen und gedruckt.',
    felder: [
      { type: 'text', key: 'kicker', label: 'Zeile über dem Titel', tokens: TOKENS },
      { type: 'text', key: 'titel', label: 'Großer Titel', hint: 'Ein Punkt am Ende wird grün.' },
      { type: 'textarea', key: 'text', label: 'Text darunter', rows: 3, tokens: TOKENS, md: true },
      { type: 'text', key: 'knopf', label: 'Knopf zur Anfrage', hint: 'Leer lassen, um ihn auszublenden.' },
      {
        type: 'group', key: 'link', label: 'Zweiter Link', felder: [
          { type: 'text', key: 'text', label: 'Text', hint: 'Leer lassen, um ihn auszublenden.' },
          { type: 'select', key: 'ziel', label: 'Springt zu', options: Object.entries(BEREICH_NAMEN).filter(([k]) => k !== 'laufband') },
        ],
      },
      { type: 'toggle', key: 'animation', label: 'Fehlendes Teil wird vermessen und gedruckt (Animation)', hint: 'Aus: Das Logo steht fertig da.' },
    ],
  },
  {
    id: 'leistungen', titel: 'Leistungen', datei: 'leistungen', ziel: '#leistungen', bereich: 'leistungen',
    text: 'Die Kacheln mit den kleinen Animationen. Jede Kachel hat ihre eigene Grafik, deshalb ist die Reihenfolge fest. Ausgeschaltete Kacheln fallen weg, der Rest rückt ohne Lücke nach.',
    felder: [
      ...kopf(),
      { type: 'textarea', key: 'text', label: 'Text neben dem Titel', rows: 2, tokens: TOKENS, md: true },
      {
        type: 'list', key: 'kacheln', label: 'Kacheln', fixed: true, aktiv: true,
        itemTitle: (k) => k.titel || k.id,
        item: [
          { type: 'text', key: 'titel', label: 'Titel' },
          { type: 'textarea', key: 'text', label: 'Text', rows: 3, tokens: TOKENS, md: true },
        ],
      },
      {
        type: 'group', key: 'druckraum', label: 'Kachel Druckraum', felder: [
          { type: 'toggle', key: 'aktiv', label: 'Anzeigen' },
          { type: 'text', key: 'label', label: 'Kleine Überschrift' },
          { type: 'textarea', key: 'text', label: 'Text', rows: 2, tokens: TOKENS, md: true },
          { type: 'info', text: 'Die Maße kommen aus „Allgemein → Druckbares Volumen“.' },
        ],
      },
    ],
  },
  {
    id: 'ablauf', titel: 'Ablauf', datei: 'ablauf', ziel: '#ablauf', bereich: 'ablauf',
    text: 'Die Schritte von der Anfrage bis zum fertigen Teil, in der Reihenfolge, in der sie passieren. Drei bis fünf Schritte sehen am besten aus.',
    felder: [
      ...kopf(),
      { type: 'textarea', key: 'text', label: 'Text neben dem Titel', rows: 2, tokens: TOKENS, md: true },
      {
        type: 'list', key: 'schritte', label: 'Schritte', sortable: true, aktiv: true,
        itemTitle: (s) => s.titel || 'Neuer Schritt',
        neu: () => ({ aktiv: true, titel: '', text: '' }),
        item: [
          { type: 'text', key: 'titel', label: 'Titel' },
          { type: 'textarea', key: 'text', label: 'Text', rows: 3, tokens: TOKENS, md: true },
        ],
      },
    ],
  },
  {
    id: 'material', titel: 'Material', datei: 'material', ziel: '#material', bereich: 'material',
    text: 'Datenblatt mit Sechseck und die Liste der Materialien. Die Materialien gelten auch für Laufband und Berater.',
    felder: [
      ...kopf(),
      { type: 'textarea', key: 'text', label: 'Text neben dem Titel', rows: 3, tokens: TOKENS, md: true },
      { type: 'select', key: 'standard', label: 'Zuerst gezeigt', options: (alle) => (alle.material?.familien ?? []).map((f) => [f.name, f.name]) },
      { type: 'text', key: 'fussnote', label: 'Hinweis unter dem Datenblatt' },
      { type: 'text', key: 'laufband', label: 'Text vor dem Laufband', hint: 'Das Laufband unter dem Start zeigt alle Materialien.' },
      {
        type: 'list', key: 'familien', label: 'Materialien', sortable: true,
        itemTitle: (f) => [f.name, ...(f.varianten ?? []).slice(1).map((v) => v.name)].filter(Boolean).join(' · ') || 'Neues Material',
        neu: () => ({ name: 'Neu', varianten: [{ ...structuredClone(NEUE_VARIANTE), name: 'Neu' }] }),
        item: [
          { type: 'text', key: 'name', label: 'Name des Materials', hint: 'z. B. PETG. Steht als Reiter im Datenblatt.' },
          {
            type: 'list', key: 'varianten', label: 'Varianten', sortable: true,
            hint: 'Die erste Variante ist das Grundmaterial. Weitere, z. B. mit Kohlefaser (CF), Glasfaser (GF) oder anderer Härte, erscheinen als Umschalter.',
            itemTitle: (v) => v.name || 'Neue Variante',
            neu: () => structuredClone(NEUE_VARIANTE),
            item: variante,
          },
        ],
      },
    ],
  },
  {
    id: 'berater', titel: 'Materialberater', datei: 'material', pfad: 'berater', ziel: '#berater', bereich: 'berater',
    text: 'Sechs Fragen, ein Prüfstand und alle Materialien im Vergleich. Die Logik bleibt gleich, die Texte lassen sich anpassen. Gerechnet wird mit den Werten aus „Material“. Bei der Wärme sind die drei Antworten Marken am Regler (20, 80 und 130 °C).',
    felder: [
      { type: 'text', key: 'titel', label: 'Titel' },
      { type: 'text', key: 'rest', label: 'Titel, grauer Teil' },
      {
        type: 'list', key: 'fragen', label: 'Fragen', fixed: true,
        itemTitle: (f) => f.frage,
        item: [
          { type: 'text', key: 'frage', label: 'Frage' },
          { type: 'text', key: 'hinweis', label: 'Hinweis darunter' },
          { type: 'strings', key: 'antworten', label: 'Antworten', fixed: true },
        ],
      },
      { type: 'text', key: 'knopfDatenblatt', label: 'Knopf „Im Datenblatt ansehen“' },
      { type: 'text', key: 'knopfAnfrage', label: 'Knopf „Damit anfragen“' },
      { type: 'textarea', key: 'hinweis', label: 'Hinweis unter der Empfehlung', rows: 2, md: true },
    ],
  },
  {
    id: 'projekte', titel: 'Projekte', datei: 'projekte', ziel: '#projekte', bereich: 'projekte',
    text: 'Bisherige Projekte mit Foto. Der Bereich erscheint erst, wenn er eingeschaltet ist und mindestens ein Projekt mit Titel hat.',
    felder: [
      ...kopf(),
      { type: 'textarea', key: 'text', label: 'Text neben dem Titel', rows: 2, tokens: TOKENS, md: true },
      {
        type: 'list', key: 'projekte', label: 'Projekte', sortable: true, aktiv: true,
        itemTitle: (p) => p.titel || 'Neues Projekt',
        neu: () => ({ aktiv: true, titel: '', leistung: '', material: '', jahr: String(new Date().getFullYear()), text: '', bild: '', bildAlt: '' }),
        item: [
          { type: 'text', key: 'titel', label: 'Titel', placeholder: 'z. B. Halter für Kühlschrankschublade' },
          { type: 'image', key: 'bild', label: 'Foto', hint: 'Querformat 4:3 sieht am besten aus. Wird beim Bauen automatisch verkleinert.' },
          { type: 'text', key: 'bildAlt', label: 'Bildbeschreibung', hint: 'Was ist auf dem Foto zu sehen? Für Screenreader und Google.' },
          { type: 'text', key: 'leistung', label: 'Leistung', vorschlaege: (alle) => (alle.leistungen?.kacheln ?? []).map((k) => k.titel) },
          { type: 'text', key: 'material', label: 'Material', vorschlaege: (alle) => (alle.material?.familien ?? []).flatMap((f) => f.varianten.map((v) => v.name)) },
          { type: 'text', key: 'jahr', label: 'Jahr' },
          { type: 'textarea', key: 'text', label: 'Beschreibung', rows: 4, md: true },
        ],
      },
    ],
  },
  {
    id: 'stimmen', titel: 'Bewertungen', datei: 'stimmen', ziel: '#stimmen', bereich: 'stimmen',
    text: 'Stimmen von Kundinnen und Kunden. Der Bereich erscheint erst, wenn er eingeschaltet ist und mindestens eine Bewertung mit Zitat und Name hat.',
    felder: [
      { type: 'info', text: 'Nur echte Bewertungen mit Zustimmung der Person veröffentlichen, nichts erfinden oder umschreiben. Der Hinweis unten muss stimmen: Er sagt Besuchern, wie Sie sicherstellen, dass die Bewertungen echt sind (§ 5b Abs. 3 UWG).', wichtig: true },
      ...kopf(),
      { type: 'textarea', key: 'text', label: 'Text neben dem Titel', rows: 2, tokens: TOKENS, md: true },
      { type: 'toggle', key: 'sterneZeigen', label: 'Sterne anzeigen' },
      {
        type: 'list', key: 'stimmen', label: 'Bewertungen', sortable: true, aktiv: true,
        itemTitle: (s) => s.name || 'Neue Bewertung',
        neu: () => ({ aktiv: true, zitat: '', name: '', kontext: '', sterne: 5, datum: '', quelle: '' }),
        item: [
          { type: 'textarea', key: 'zitat', label: 'Zitat', rows: 4, hint: 'Wortgetreu. Anführungszeichen kommen automatisch dazu.' },
          { type: 'text', key: 'name', label: 'Name', hint: 'So, wie die Person genannt werden möchte, z. B. „Anna K.“' },
          { type: 'text', key: 'kontext', label: 'Worum ging es', placeholder: 'z. B. Ersatzteil für eine Kaffeemaschine' },
          { type: 'scale', key: 'sterne', label: 'Sterne', min: 1, max: 5 },
          { type: 'text', key: 'datum', label: 'Datum', placeholder: 'z. B. März 2027' },
          { type: 'text', key: 'quelle', label: 'Quelle', placeholder: 'z. B. per E-Mail, Google' },
        ],
      },
      { type: 'textarea', key: 'hinweis', label: 'Hinweis zur Echtheit', rows: 3, md: true },
    ],
  },
  {
    id: 'ueber', titel: 'Über mich', datei: 'ueber', ziel: '#ueber-mich', bereich: 'ueber-mich',
    felder: [
      ...kopf(),
      { type: 'textarea', key: 'text', label: 'Text', rows: 5, tokens: TOKENS, md: true },
      { type: 'image', key: 'bild', label: 'Foto (optional)', hint: 'Hochformat 4:5 passt am besten.' },
      { type: 'text', key: 'bildAlt', label: 'Bildbeschreibung' },
    ],
  },
  {
    id: 'faq', titel: 'FAQ', datei: 'faq', ziel: '#faq', bereich: 'faq',
    felder: [
      ...kopf(),
      {
        type: 'list', key: 'fragen', label: 'Fragen', sortable: true, aktiv: true,
        itemTitle: (f) => f.frage || 'Neue Frage',
        neu: () => ({ aktiv: true, frage: '', antwort: '' }),
        item: [
          { type: 'text', key: 'frage', label: 'Frage' },
          { type: 'textarea', key: 'antwort', label: 'Antwort', rows: 4, tokens: TOKENS, md: true },
        ],
      },
    ],
  },
  {
    id: 'anfrage', titel: 'Anfrage', datei: 'anfrage', ziel: '#anfrage', bereich: 'anfrage',
    felder: [
      { type: 'text', key: 'eyebrow', label: 'Kleine Überschrift' },
      { type: 'text', key: 'titel', label: 'Titel' },
      { type: 'textarea', key: 'text', label: 'Text neben dem Titel', rows: 2, tokens: TOKENS, md: true },
      { type: 'strings', key: 'kategorien', label: 'Auswahl „Worum geht es?“', neu: 'Neue Auswahl' },
      {
        type: 'group', key: 'felder', label: 'Beschriftungen', felder: [
          { type: 'text', key: 'kategorie', label: 'Überschrift der Auswahl' },
          { type: 'text', key: 'nachricht', label: 'Feld Nachricht' },
          { type: 'textarea', key: 'platzhalter', label: 'Beispieltext im Nachrichtenfeld', rows: 2 },
          { type: 'text', key: 'name', label: 'Feld Name' },
          { type: 'text', key: 'email', label: 'Feld E-Mail' },
          { type: 'text', key: 'telefon', label: 'Feld Telefon' },
          { type: 'text', key: 'optional', label: 'Zusatz „optional“' },
          { type: 'text', key: 'senden', label: 'Knopf' },
        ],
      },
      {
        type: 'group', key: 'fehler', label: 'Fehlermeldungen', felder: [
          { type: 'text', key: 'kategorie', label: 'Keine Auswahl' },
          { type: 'text', key: 'nachricht', label: 'Nachricht fehlt' },
          { type: 'text', key: 'name', label: 'Name fehlt' },
          { type: 'text', key: 'email', label: 'E-Mail falsch' },
        ],
      },
      { type: 'textarea', key: 'datenschutz', label: 'Datenschutz-Hinweis am Knopf', rows: 2, md: true },
      { type: 'text', key: 'erfolg', label: 'Meldung nach dem Absenden' },
      {
        type: 'group', key: 'direkt', label: 'Kasten „Lieber direkt?“', felder: [
          { type: 'text', key: 'titel', label: 'Überschrift' },
          { type: 'strings', key: 'punkte', label: 'Punkte mit Haken', neu: 'Neuer Punkt' },
        ],
      },
      {
        type: 'group', key: 'danke', label: 'Danke-Seite (ohne JavaScript)', felder: [
          { type: 'text', key: 'titel', label: 'Titel' },
          { type: 'textarea', key: 'text', label: 'Text', rows: 2, md: true },
        ],
      },
      {
        type: 'group', key: 'technik', label: 'Schutz vor Spam', felder: [
          { type: 'number', key: 'anfragenProStunde', label: 'Anfragen pro Stunde und Anschluss', min: 1, max: 100 },
          { type: 'number', key: 'mindestSekunden', label: 'Mindestzeit bis zum Absenden (Sekunden)', min: 0, max: 60 },
          { type: 'toggle', key: 'bestaetigungsmail', label: 'Eingangsbestätigung an den Absender schicken' },
        ],
      },
    ],
  },
  {
    id: 'impressum', titel: 'Impressum', datei: 'rechtliches', ziel: '/impressum',
    text: 'Abschnitte des Impressums. Platzhalter wie {anschrift} oder {ust} füllen sich aus den Angaben unter „Allgemein“ und „Rechtliche Angaben“.',
    felder: [
      {
        type: 'group', key: 'impressum', felder: [
          { type: 'text', key: 'titel', label: 'Titel' },
          { type: 'text', key: 'beschreibung', label: 'Beschreibung für Suchmaschinen', max: 155 },
          {
            type: 'list', key: 'abschnitte', label: 'Abschnitte', sortable: true, aktiv: true,
            itemTitle: (a) => a.titel || (a.text ?? '').slice(0, 48) || 'Neuer Abschnitt',
            neu: () => ({ aktiv: true, titel: '', text: '' }),
            item: [
              { type: 'text', key: 'titel', label: 'Überschrift' },
              { type: 'textarea', key: 'text', label: 'Text', rows: 6, tokens: TOKENS_RECHT, md: true },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'datenschutz', titel: 'Datenschutz', datei: 'rechtliches', ziel: '/datenschutz',
    text: 'Abschnitte der Datenschutzerklärung. Wenn Sie etwas an der Seite ändern, das Daten betrifft (z. B. neue Dienste), muss es hier stehen.',
    felder: [
      {
        type: 'group', key: 'datenschutz', felder: [
          { type: 'text', key: 'titel', label: 'Titel' },
          { type: 'text', key: 'beschreibung', label: 'Beschreibung für Suchmaschinen', max: 155 },
          {
            type: 'list', key: 'abschnitte', label: 'Abschnitte', sortable: true, aktiv: true,
            itemTitle: (a) => a.titel || (a.text ?? '').slice(0, 48) || 'Neuer Abschnitt',
            neu: () => ({ aktiv: true, titel: '', text: '' }),
            item: [
              { type: 'text', key: 'titel', label: 'Überschrift' },
              { type: 'textarea', key: 'text', label: 'Text', rows: 6, tokens: TOKENS_RECHT, md: true },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'recht', titel: 'Rechtliche Angaben', datei: 'rechtliches', ziel: '/impressum',
    felder: [
      { type: 'text', key: 'stand', label: 'Stand von Impressum und Datenschutz', placeholder: 'z. B. Dezember 2026' },
      { type: 'toggle', key: 'kleinunternehmer', label: 'Kleinunternehmer nach § 19 UStG' },
      { type: 'text', key: 'ustId', label: 'Umsatzsteuer-ID', hint: 'Leer lassen, wenn keine vorhanden.' },
      { type: 'text', key: 'wirtschaftsId', label: 'Wirtschafts-ID', hint: 'Leer lassen, wenn keine vorhanden.' },
      {
        type: 'group', key: 'hoster', label: 'Hosting', felder: [
          { type: 'text', key: 'name', label: 'Anbieter' },
          { type: 'text', key: 'anschrift', label: 'Anschrift' },
        ],
      },
    ],
  },
];

export const GRUPPEN = [
  { titel: 'Seite', seiten: ['allgemein', 'bereiche'] },
  { titel: 'Startseite', seiten: ['start', 'leistungen', 'ablauf', 'berater', 'material', 'projekte', 'stimmen', 'ueber', 'faq', 'anfrage'] },
  { titel: 'Rechtliches', seiten: ['impressum', 'datenschutz', 'recht'] },
];
