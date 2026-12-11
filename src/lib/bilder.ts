/** Bilder aus inhalte/bilder/ für astro:assets. Im Editor hochgeladen, in JSON nur der Dateiname. */
import type { ImageMetadata } from 'astro';

const alle = import.meta.glob<ImageMetadata>('/inhalte/bilder/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}', { eager: true, import: 'default' });

export const bild = (name?: string | null): ImageMetadata | null => {
  const n = (name ?? '').trim();
  if (!n) return null;
  const key = Object.keys(alle).find((k) => k.split('/').pop() === n);
  return key ? alle[key] : null;
};
