/** Sammlungen in der Reihenfolge, in der sie in den JSON- und Markdown-Dateien gepflegt werden. */
import { getCollection } from 'astro:content';
import matRoh from '../content/materialien.json';
import faqRoh from '../content/faq.json';

const reihe = (liste: { id: string }[]) => {
  const ids = liste.map((x) => x.id);
  return (a: { id: string }, b: { id: string }) => ids.indexOf(a.id) - ids.indexOf(b.id);
};

export async function materialien() {
  return (await getCollection('materialien')).map((m) => m.data).sort(reihe(matRoh));
}

export async function faqs() {
  return (await getCollection('faq')).map((f) => f.data).sort(reihe(faqRoh));
}

export async function leistungen() {
  return (await getCollection('leistungen')).sort((a, b) => a.data.reihenfolge - b.data.reihenfolge);
}

export type Material = Awaited<ReturnType<typeof materialien>>[number];
export type Faq = Awaited<ReturnType<typeof faqs>>[number];
