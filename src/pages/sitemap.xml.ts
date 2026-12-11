import type { APIRoute } from 'astro';
import { pages } from '../config/pages';
import { site } from '../config/site';
import { abs } from '../lib/seo';

/** Sitemap aus dem Seitenregister. /referenzen erst, wenn der Schalter an ist. */
export const GET: APIRoute = () => {
  const liste = pages.filter((p) => p.sitemap || (p.path === '/referenzen' && site.flags.referenzen));
  const urls = liste
    .map((p) => `  <url><loc>${abs(p.path)}</loc>${p.priority != null ? `<priority>${p.priority.toFixed(1)}</priority>` : ''}</url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
