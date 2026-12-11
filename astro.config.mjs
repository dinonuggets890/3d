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
      name: 'Archivo',
      cssVariable: '--font-sans',
      fallbacks: ['Arial', 'sans-serif'],
      options: {
        variants: [
          { src: ['./src/assets/fonts/archivo.woff2'], weight: '400 800', style: 'normal', stretch: '100% 125%', display: 'swap' },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Martian Mono',
      cssVariable: '--font-mono',
      fallbacks: ['Courier New', 'monospace'],
      options: {
        variants: [
          { src: ['./src/assets/fonts/martian-mono.woff2'], weight: '400 800', style: 'normal', stretch: '87.5% 112.5%', display: 'swap' },
        ],
      },
    },
  ],
});
