// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import zirbelwerk from './integrations/zirbelwerk.mjs';
import { site } from './src/config/site.ts';
import { kategorien, einsatz, original } from './src/config/anfrage.ts';

/** Vorschau auf GitHub Pages: ASTRO_BASE=/3d PUBLIC_PREVIEW=1 */
const base = process.env.ASTRO_BASE || '/';
const preview = process.env.PUBLIC_PREVIEW === '1';

export default defineConfig({
  site: site.url,
  base,
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'always' },
  compressHTML: true,
  devToolbar: { enabled: false },
  integrations: [zirbelwerk({ site, anfrage: { kategorien, einsatz, original }, preview })],
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Mona Sans',
      cssVariable: '--font-sans',
      fallbacks: ['Arial', 'sans-serif'],
      options: {
        variants: [
          { src: ['./src/assets/fonts/mona-sans.woff2'], weight: '200 900', style: 'normal', stretch: '75% 125%', display: 'swap' },
        ],
      },
    },
  ],
});
