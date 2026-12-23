/**
 * Zentrale Konfiguration. Markenname, Kontaktdaten, Einzugsgebiet und Schalter
 * stehen nur hier. Felder mit null sind noch offen und erscheinen auf der Seite
 * als Platzhalter [TODO]. Siehe docs/platzhalter.md.
 */
export const site = {
  name: 'Zirbelwerk',
  domain: 'zirbelwerk.de',
  url: 'https://zirbelwerk.de',
  claim: 'Ersatzteile aus Augsburg. Schicht für Schicht.',
  claimKurz: 'Gebaut in Augsburg.',
  beschreibung:
    '3D-Druck, 3D-Scan und CAD-Konstruktion in Augsburg: Ersatzteile nachbauen, Funktionsteile und Vorrichtungen im passenden Material.',
  inhaber: 'Diyar Bozoglu',
  email: 'info@zirbelwerk.de',
  /** Telefonnummer im Format "+49 821 …" oder null */
  telefon: null as string | null,
  /** Postanschrift für Impressum, NAP und Strukturdaten */
  adresse: null as null | { strasse: string; plz: string; ort: string },
  /** Koordinaten für die Strukturdaten, optional */
  geo: null as null | { lat: number; lng: number },
  /** Freitext, z. B. "Termine nach Vereinbarung" */
  erreichbarkeit: null as string | null,
  /** Wie kommt das Originalteil zu mir? Freitext, bis zur Bestätigung null */
  uebergabe: null as string | null,
  einzugsgebiet: {
    stadt: 'Augsburg',
    stadtteile: ['Innenstadt', 'Lechhausen', 'Göggingen', 'Haunstetten', 'Pfersee', 'Oberhausen', 'Hochzoll'],
    umland: ['Neusäß', 'Stadtbergen', 'Gersthofen', 'Friedberg', 'Königsbrunn', 'Landkreis Augsburg'],
  },
  /** Hinweis nach § 19 UStG bei Preisen anzeigen */
  kleinunternehmer: true,
  /** Umsatzsteuer-Identifikationsnummer nach § 27a UStG, falls vorhanden */
  ustId: null as string | null,
  /** Wirtschafts-Identifikationsnummer nach § 139c AO, falls vorhanden */
  wirtschaftsId: null as string | null,
  /** Stand von Impressum und Datenschutzerklärung */
  rechtStand: 'Dezember 2026',
  /** Hosting und Postfach, für die Datenschutzerklärung */
  hoster: { name: 'STRATO GmbH', anschrift: 'Otto-Ostrowski-Straße 7, 10249 Berlin' },
  makerworld: null as string | null,
  flags: {
    /** /referenzen bauen und verlinken (erst mit echten, freigegebenen Projekten) */
    referenzen: false,
    /** Offene Platzhalter auf allen Seiten markieren. Aus: nur in Impressum und Datenschutz, sonst ausgeblendet. */
    platzhalterSichtbar: false,
  },
  /** Selbst gehostetes Umami, sonst null. Keine Drittanbieter. */
  umami: null as null | { src: string; websiteId: string },
  form: {
    /** Anfragen je IP und Stunde */
    rateLimitPerHour: 5,
    /** Mindestzeit in Sekunden zwischen Seitenaufruf und Absenden */
    minSeconds: 4,
    /** Kurze Eingangsbestätigung an den Absender senden */
    bestaetigungsmail: false,
  },
  /** 301-Weiterleitungen für .htaccess, Pfade ohne Domain */
  redirects: [
    { from: '/leistungen', to: '/#leistungen' },
    { from: '/kontakt', to: '/anfrage' },
    { from: '/preise', to: '/ablauf-preise' },
    { from: '/material', to: '/materialien' },
  ] as { from: string; to: string }[],
  /** Erzwingt https://zirbelwerk.de ohne www */
  forceHttps: true,
} as const;

export type Site = typeof site;
