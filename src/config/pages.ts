import { site } from './site';

export type Group = 'start' | 'leistung' | 'info' | 'kontakt' | 'recht' | 'system';
export interface PageMeta {
  path: string;
  title: string;
  description: string;
  /** Kurzname für Navigation und Brotkrumen */
  label: string;
  group: Group;
  /** Haupt-Keyword und Nebenkeywords (Keyword-Mapping) */
  keyword?: string;
  keywords?: string[];
  /** Name der OG-Grafik in public/og ohne Endung */
  og: string;
  sitemap: boolean;
  priority?: number;
}

const t = (thema: string) => `${thema} | ${site.name}`;

export const pages: PageMeta[] = [
  { path: '/', label: 'Start', group: 'start', og: 'start', sitemap: true, priority: 1,
    title: t('3D-Druck-Service in Augsburg'),
    description: 'Ersatzteile nachbauen, 3D-Scan und CAD-Konstruktion in Augsburg. Defektes Teil rein, funktionierendes Teil im passenden Material raus.',
    keyword: '3D Druck Augsburg', keywords: ['3D-Druck-Service Augsburg', 'Ersatzteil drucken lassen'] },
  { path: '/ersatzteile-nachbauen', label: 'Ersatzteile nachbauen', group: 'leistung', og: 'ersatzteile', sitemap: true, priority: 0.9,
    title: t('Ersatzteile nachbauen in Augsburg'),
    description: 'Kaputtes Kunststoffteil, kein Ersatz lieferbar? Ich vermesse das Original, konstruiere es neu und drucke es im passenden Material.',
    keyword: 'Ersatzteil nachbauen Augsburg', keywords: ['Kunststoffteil nachfertigen', 'Ersatzteil 3D drucken lassen'] },
  { path: '/3d-scan', label: '3D-Scan', group: 'leistung', og: '3d-scan', sitemap: true, priority: 0.8,
    title: t('3D-Scan von Bauteilen in Augsburg'),
    description: 'Bauteile in Augsburg 3D-scannen lassen: Punktwolke und Netz als Grundlage für Nachbau, Anpassung oder Dokumentation.',
    keyword: '3D Scan Augsburg', keywords: ['Bauteil scannen lassen', '3D Scanner Service'] },
  { path: '/cad-konstruktion', label: 'CAD-Konstruktion', group: 'leistung', og: 'cad', sitemap: true, priority: 0.8,
    title: t('CAD-Konstruktion in Augsburg'),
    description: 'Vom Messwert zum sauberen CAD-Modell: Ich konstruiere Bauteile druckgerecht neu, passe sie an oder entwickle sie von Grund auf.',
    keyword: 'CAD Konstruktion Augsburg', keywords: ['Teil konstruieren lassen', 'druckgerechte Konstruktion'] },
  { path: '/funktionsteile-kleinserien', label: 'Funktionsteile & Kleinserien', group: 'leistung', og: 'kleinserien', sitemap: true, priority: 0.8,
    title: t('Funktionsteile und Kleinserien in Augsburg'),
    description: 'Halter, Clips, Gehäuse, Zahnräder: Funktionsteile einzeln oder als Kleinserie aus technischen Kunststoffen, gedruckt in Augsburg.',
    keyword: 'Kleinserie 3D Druck', keywords: ['Funktionsteile drucken lassen', 'Kleinserie Kunststoffteile'] },
  { path: '/fuer-unternehmen', label: 'Für Unternehmen', group: 'leistung', og: 'unternehmen', sitemap: true, priority: 0.8,
    title: t('Vorrichtungsbau mit 3D-Druck in Augsburg'),
    description: 'Vorrichtungen, Lehren und Betriebsmittel aus dem 3D-Drucker für Betriebe in Augsburg und Umgebung. Schnell angepasst, robust gedruckt.',
    keyword: 'Vorrichtungsbau 3D Druck', keywords: ['Betriebsmittel 3D Druck Augsburg', 'Prüflehre drucken'] },
  { path: '/prototypen-mehrfarbdruck', label: 'Prototypen & Mehrfarbdruck', group: 'leistung', og: 'prototypen', sitemap: true, priority: 0.7,
    title: t('Prototypen und Mehrfarbdruck in Augsburg'),
    description: 'Prototypen zum Anfassen, mehrfarbig oder aus mehreren Materialien in einem Druck. Gedruckt mit automatischem Werkzeugwechsel.',
    keyword: 'Prototyp 3D Druck Augsburg', keywords: ['mehrfarbiger 3D-Druck', 'Multimaterialdruck'] },
  { path: '/materialien', label: 'Materialien', group: 'info', og: 'materialien', sitemap: true, priority: 0.8,
    title: t('Filament-Vergleich: PLA bis PA6-CF'),
    description: 'PLA, PETG, ABS, ASA, TPU, GF, CF und PA6-CF im Vergleich: Stärken, Schwächen und wofür sich welches Material eignet.',
    keyword: 'Filament Vergleich', keywords: ['PA6-CF Eigenschaften', 'ASA vs ABS', 'welches Filament'] },
  { path: '/ablauf-preise', label: 'Ablauf & Preise', group: 'info', og: 'ablauf', sitemap: true, priority: 0.7,
    title: t('Ablauf und Preise für 3D-Druck in Augsburg'),
    description: 'Von der Anfrage bis zur Passprobe: So läuft ein Auftrag ab, und davon hängt der Preis für Scan, Konstruktion und Druck ab.',
    keyword: '3D Druck Kosten', keywords: ['3D Druck Preis', 'Ablauf 3D-Druck-Auftrag'] },
  { path: '/ueber-mich', label: 'Über mich', group: 'info', og: 'ueber-mich', sitemap: true, priority: 0.6,
    title: t('Über mich: Diyar Bozoglu aus Augsburg'),
    description: 'Geboren und aufgewachsen in Augsburg, Interaktive Medien an der TH Augsburg, seit 2021 selbstständig. Heute: Teile, die passen.',
    keywords: ['Diyar Bozoglu', '3D-Druck Augsburg'] },
  { path: '/anfrage', label: 'Anfrage', group: 'kontakt', og: 'anfrage', sitemap: true, priority: 0.9,
    title: t('3D-Druck anfragen in Augsburg'),
    description: 'Beschreiben Sie Ihr Teil in wenigen Schritten. Ich melde mich mit einer ehrlichen Einschätzung zu Machbarkeit, Material und Aufwand.',
    keywords: ['3D Druck anfragen', 'Ersatzteil anfragen'] },
  { path: '/anfrage-danke', label: 'Danke', group: 'system', og: 'anfrage', sitemap: false,
    title: t('Anfrage angekommen'),
    description: 'Ihre Anfrage ist angekommen. Ich melde mich in Kürze bei Ihnen.' },
  { path: '/faq', label: 'FAQ', group: 'info', og: 'faq', sitemap: true, priority: 0.6,
    title: t('Häufige Fragen zum 3D-Druck in Augsburg'),
    description: 'Was geht, was nicht, was kostet es und wie lange dauert es? Antworten auf die häufigsten Fragen zu Ersatzteilen und 3D-Druck.',
    keywords: ['3D Druck Fragen', 'Ersatzteil drucken Dauer'] },
  { path: '/referenzen', label: 'Referenzen', group: 'info', og: 'start', sitemap: false,
    title: t('Referenzen aus Augsburg'),
    description: 'Ausgewählte Projekte: Ersatzteile, Funktionsteile und Vorrichtungen aus der Werkstatt.' },
  { path: '/impressum', label: 'Impressum', group: 'recht', og: 'start', sitemap: true, priority: 0.2,
    title: t('Impressum'), description: `Impressum von ${site.name}, 3D-Druck-Service in Augsburg.` },
  { path: '/datenschutz', label: 'Datenschutz', group: 'recht', og: 'start', sitemap: true, priority: 0.2,
    title: t('Datenschutz'), description: `Datenschutzerklärung von ${site.name}: keine Cookies, keine Drittanbieter, Anfragen nur per Formular.` },
  { path: '/404', label: 'Nicht gefunden', group: 'system', og: 'start', sitemap: false,
    title: t('Seite nicht gefunden'), description: 'Diese Seite gibt es nicht.' },
];

for (const p of pages) {
  if (p.title.length > 60) throw new Error(`Title zu lang (${p.title.length}): ${p.title}`);
  if (p.description.length > 155) throw new Error(`Description zu lang (${p.description.length}): ${p.path}`);
}

export const page = (path: string): PageMeta => {
  const p = pages.find((x) => x.path === path);
  if (!p) throw new Error(`Seite fehlt im Register: ${path}`);
  return p;
};

export const leistungen = pages.filter((p) => p.group === 'leistung');
