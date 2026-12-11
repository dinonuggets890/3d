import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { PREVIEW } from '../lib/url';

/** Vorschau: nichts indexieren. Live: alles außer dem Formular-Endpunkt. */
export const GET: APIRoute = () => {
  const body = PREVIEW
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${site.url}/sitemap.xml\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
