import { site } from '../config/site';
import { plain } from './text';

export const abs = (path: string) => (path === '/' ? `${site.url}/` : `${site.url}${path}`);
const ID = { betrieb: `${site.url}/#betrieb`, web: `${site.url}/#website` };

export function betrieb() {
  const a = site.adresse;
  return {
    '@type': 'ProfessionalService',
    '@id': ID.betrieb,
    name: site.name,
    url: abs('/'),
    email: site.email,
    ...(site.telefon ? { telephone: site.telefon } : {}),
    description: plain(site.beschreibung),
    logo: `${site.url}/logo/zirbelwerk-signet.png`,
    image: `${site.url}/og/start.png`,
    founder: { '@type': 'Person', name: site.inhaber },
    address: a
      ? { '@type': 'PostalAddress', streetAddress: a.strasse, postalCode: a.plz, addressLocality: a.ort, addressCountry: 'DE' }
      : { '@type': 'PostalAddress', addressLocality: site.stadt, addressCountry: 'DE' },
    areaServed: { '@type': 'City', name: site.stadt },
    knowsAbout: ['3D-Druck', 'Maßanfertigung', 'CAD-Konstruktion', 'Vermessung', '3D-Scan', 'Ersatzteile', 'Kleinserien', 'Prototypen', 'Formenbau', 'Gussformen für Silikon, Beton und Harz'],
  };
}

export function website() {
  return { '@type': 'WebSite', '@id': ID.web, url: abs('/'), name: site.name, inLanguage: 'de-DE', publisher: { '@id': ID.betrieb } };
}

export function faqPage(items: { frage: string; antwort: string }[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({ '@type': 'Question', name: f.frage, acceptedAnswer: { '@type': 'Answer', text: f.antwort } })),
  };
}

export const graph = (...nodes: object[]) =>
  JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(/</g, '\\u003c');
