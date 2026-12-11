import { site } from '../config/site';
import type { PageMeta } from '../config/pages';

export const abs = (path: string) => (path === '/' ? `${site.url}/` : `${site.url}${path}`);
const ID = { betrieb: `${site.url}/#betrieb`, person: `${site.url}/#person`, web: `${site.url}/#website` };

export function betrieb() {
  const a = site.adresse;
  return {
    '@type': 'ProfessionalService',
    '@id': ID.betrieb,
    name: site.name,
    url: abs('/'),
    email: site.email,
    ...(site.telefon ? { telephone: site.telefon } : {}),
    description: site.beschreibung,
    logo: `${site.url}/logo/zirbelwerk-signet.png`,
    image: `${site.url}/og/start.png`,
    founder: { '@id': ID.person },
    ...(a
      ? { address: { '@type': 'PostalAddress', streetAddress: a.strasse, postalCode: a.plz, addressLocality: a.ort, addressCountry: 'DE' } }
      : { address: { '@type': 'PostalAddress', addressLocality: site.einzugsgebiet.stadt, addressCountry: 'DE' } }),
    ...(site.geo ? { geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng } } : {}),
    areaServed: [
      { '@type': 'City', name: site.einzugsgebiet.stadt },
      ...site.einzugsgebiet.umland.map((name) => ({ '@type': 'Place', name })),
    ],
    knowsAbout: ['3D-Druck', '3D-Scan', 'CAD-Konstruktion', 'Ersatzteile', 'Vorrichtungsbau'],
    ...(site.makerworld ? { sameAs: [site.makerworld] } : {}),
  };
}

export function person() {
  return {
    '@type': 'Person',
    '@id': ID.person,
    name: site.inhaber,
    url: abs('/ueber-mich'),
    jobTitle: '3D-Druck, 3D-Scan und CAD-Konstruktion',
    worksFor: { '@id': ID.betrieb },
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Technische Hochschule Augsburg' },
    homeLocation: { '@type': 'City', name: 'Augsburg' },
  };
}

export function website() {
  return { '@type': 'WebSite', '@id': ID.web, url: abs('/'), name: site.name, inLanguage: 'de-DE', publisher: { '@id': ID.betrieb } };
}

export function service(p: PageMeta, name: string, beschreibung: string) {
  return {
    '@type': 'Service',
    '@id': `${abs(p.path)}#leistung`,
    name,
    serviceType: name,
    description: beschreibung,
    url: abs(p.path),
    provider: { '@id': ID.betrieb },
    areaServed: { '@type': 'City', name: site.einzugsgebiet.stadt },
  };
}

export function breadcrumbs(trail: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: abs(t.path) })),
  };
}

export function faqPage(items: { frage: string; antwort: string }[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({ '@type': 'Question', name: f.frage, acceptedAnswer: { '@type': 'Answer', text: f.antwort } })),
  };
}

export const graph = (...nodes: object[]) =>
  JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(/</g, '\\u003c');
