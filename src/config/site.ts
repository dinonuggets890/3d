/**
 * Zentrale Angaben. Die Inhalte stehen in inhalte/*.json und werden im Editor
 * gepflegt (npm run editor). Hier werden sie nur in eine feste Form gebracht.
 * Leere Felder gelten als "nicht gesetzt" und erscheinen in Impressum und
 * Datenschutz als markierter Platzhalter [TODO]. Siehe docs/platzhalter.md.
 */
import allgemein from '../../inhalte/allgemein.json' with { type: 'json' };
import recht from '../../inhalte/rechtliches.json' with { type: 'json' };
import anfrage from '../../inhalte/anfrage.json' with { type: 'json' };

const leer = (s?: string | null) => (s ?? '').trim() || null;
const zahl = (n: unknown, fallback: number) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Number(n) : fallback);
const url = (leer(allgemein.url) ?? 'https://zirbelwerk.de').replace(/\/+$/, '');
const adr = allgemein.adresse ?? { strasse: '', plz: '', ort: '' };
const stadt = leer(allgemein.stadt) ?? leer(adr.ort) ?? '';

export const site = {
  name: leer(allgemein.name) ?? 'Zirbelwerk',
  domain: new URL(url).host,
  url,
  title: allgemein.seo.titel,
  beschreibung: allgemein.seo.beschreibung,
  inhaber: allgemein.inhaber,
  email: allgemein.email,
  /** Telefonnummer im Format "+49 821 …" oder null */
  telefon: leer(allgemein.telefon),
  /** Postanschrift für Impressum und Strukturdaten, null solange Straße oder PLZ fehlen */
  adresse: leer(adr.strasse) && leer(adr.plz) ? { strasse: adr.strasse.trim(), plz: adr.plz.trim(), ort: leer(adr.ort) ?? stadt } : null,
  stadt,
  /** Druckbares Volumen in Millimetern (Breite × Tiefe × Höhe) */
  druckvolumen: {
    x: zahl(allgemein.druckvolumen?.x, 256),
    y: zahl(allgemein.druckvolumen?.y, 256),
    z: zahl(allgemein.druckvolumen?.z, 256),
  },
  /** Hinweis nach § 19 UStG im Impressum */
  kleinunternehmer: recht.kleinunternehmer !== false,
  /** Umsatzsteuer-Identifikationsnummer nach § 27a UStG, falls vorhanden */
  ustId: leer(recht.ustId),
  /** Wirtschafts-Identifikationsnummer nach § 139c AO, falls vorhanden */
  wirtschaftsId: leer(recht.wirtschaftsId),
  /** Stand von Impressum und Datenschutzerklärung */
  rechtStand: recht.stand,
  /** Hosting und Postfach, für die Datenschutzerklärung */
  hoster: recht.hoster,
  flags: {
    /** Platzhalter [TODO …] auf der Seite sichtbar markieren */
    platzhalterSichtbar: allgemein.platzhalterSichtbar !== false,
  },
  form: {
    /** Anfragen je IP und Stunde */
    rateLimitPerHour: zahl(anfrage.technik?.anfragenProStunde, 5),
    /** Mindestzeit in Sekunden zwischen Seitenaufruf und Absenden */
    minSeconds: zahl(anfrage.technik?.mindestSekunden, 4),
    /** Kurze Eingangsbestätigung an den Absender senden */
    bestaetigungsmail: anfrage.technik?.bestaetigungsmail === true,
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
};

export type Site = typeof site;
