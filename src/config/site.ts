/**
 * Zentrale Angaben. Felder mit null sind noch offen und erscheinen in Impressum
 * und Datenschutz als markierter Platzhalter [TODO]. Siehe docs/platzhalter.md.
 */
export const site = {
  name: 'Zirbelwerk',
  domain: 'zirbelwerk.de',
  url: 'https://zirbelwerk.de',
  title: 'Zirbelwerk | 3D-Druck, 3D-Scan und Konstruktion in Augsburg',
  beschreibung:
    'Ersatzteile nachbauen, 3D-Scan, CAD-Konstruktion, Kleinserien und Prototypen aus Augsburg. Jetzt unverbindlich anfragen.',
  inhaber: 'Diyar Bozoglu',
  email: 'info@zirbelwerk.de',
  /** Telefonnummer im Format "+49 821 …" oder null */
  telefon: null as string | null,
  /** Postanschrift für Impressum und Strukturdaten */
  adresse: null as null | { strasse: string; plz: string; ort: string },
  stadt: 'Augsburg',
  /** Druckbares Volumen in Millimetern (Breite × Tiefe × Höhe) */
  druckvolumen: { x: 256, y: 256, z: 256 },
  /** Hinweis nach § 19 UStG im Impressum */
  kleinunternehmer: true,
  /** Umsatzsteuer-Identifikationsnummer nach § 27a UStG, falls vorhanden */
  ustId: null as string | null,
  /** Wirtschafts-Identifikationsnummer nach § 139c AO, falls vorhanden */
  wirtschaftsId: null as string | null,
  /** Stand von Impressum und Datenschutzerklärung */
  rechtStand: 'Dezember 2026',
  /** Hosting und Postfach, für die Datenschutzerklärung */
  hoster: { name: 'STRATO GmbH', anschrift: 'Otto-Ostrowski-Straße 7, 10249 Berlin' },
  flags: {
    /** Platzhalter [TODO …] auf der Seite sichtbar markieren */
    platzhalterSichtbar: true,
  },
  form: {
    /** Anfragen je IP und Stunde */
    rateLimitPerHour: 5,
    /** Mindestzeit in Sekunden zwischen Seitenaufruf und Absenden */
    minSeconds: 4,
    /** Kurze Eingangsbestätigung an den Absender senden */
    bestaetigungsmail: false,
  },
  /** 301-Weiterleitungen alter Adressen für .htaccess, Pfade ohne Domain */
  redirects: [
    { from: '/ersatzteile-nachbauen', to: '/#leistungen' },
    { from: '/3d-scan', to: '/#leistungen' },
    { from: '/cad-konstruktion', to: '/#leistungen' },
    { from: '/funktionsteile-kleinserien', to: '/#leistungen' },
    { from: '/prototypen-mehrfarbdruck', to: '/#leistungen' },
    { from: '/fuer-unternehmen', to: '/#leistungen' },
    { from: '/leistungen', to: '/#leistungen' },
    { from: '/materialien', to: '/#material' },
    { from: '/ueber-mich', to: '/#ueber-mich' },
    { from: '/faq', to: '/#faq' },
    { from: '/ablauf-preise', to: '/#faq' },
    { from: '/anfrage', to: '/#anfrage' },
    { from: '/kontakt', to: '/#anfrage' },
    { from: '/anfrage-danke', to: '/danke' },
  ] as { from: string; to: string }[],
  /** Erzwingt https://zirbelwerk.de ohne www */
  forceHttps: true,
} as const;

export type Site = typeof site;
