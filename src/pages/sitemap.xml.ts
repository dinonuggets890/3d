import type { APIRoute } from 'astro';
import { abs } from '../lib/seo';

const seiten = [
  { path: '/', priority: 1 },
  { path: '/impressum', priority: 0.2 },
  { path: '/datenschutz', priority: 0.2 },
];

export const GET: APIRoute = () => {
  const urls = seiten.map((p) => `  <url><loc>${abs(p.path)}</loc><priority>${p.priority.toFixed(1)}</priority></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
