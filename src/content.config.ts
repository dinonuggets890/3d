import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const stufe = z.union([z.number().int().min(1).max(3), z.tuple([z.number().int().min(1).max(3), z.number().int().min(1).max(3)]), z.null()]);

const leistungen = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/leistungen' }),
  schema: z.object({
    slug: z.string(),
    reihenfolge: z.number(),
    kurz: z.string(),
    icon: z.enum(['ersatzteil', 'scan', 'cad', 'serie', 'vorrichtung', 'mehrfarb']),
    teaser: z.string(),
    h1: z.string(),
    lead: z.string(),
    visual: z.enum(['repair', 'scan', 'cad', 'plate', 'jig', 'multicolor']),
    visualTitel: z.string(),
    visualText: z.string(),
    punkte: z.array(z.object({ titel: z.string(), text: z.string() })).min(3),
    faq: z.array(z.string()).default([]),
    materialien: z.array(z.string()).default([]),
  }),
});

const materialien = defineCollection({
  loader: file('./src/content/materialien.json'),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    langname: z.string(),
    kurz: z.string(),
    textur: z.enum(['pla', 'petg', 'abs', 'asa', 'tpu', 'gf', 'cf', 'pa']),
    farbe: z.string(),
    werte: z.object({
      steifigkeit: stufe,
      zaehigkeit: stufe,
      waerme: stufe,
      aussen: stufe,
      flexibilitaet: stufe,
      masshaltigkeit: stufe,
    }),
    aufwand: z.enum(['niedrig', 'mittel', 'hoch']),
    preis: z.enum(['günstig', 'mittel', 'höher']),
    filter: z.array(z.enum(['aussen', 'hitze', 'flexibel', 'fest'])),
    vorteile: z.array(z.string()),
    nachteile: z.array(z.string()),
    typisch: z.array(z.string()),
    hinweis: z.string().optional(),
  }),
});

const faq = defineCollection({
  loader: file('./src/content/faq.json'),
  schema: z.object({
    id: z.string(),
    frage: z.string(),
    antwort: z.string(),
    thema: z.enum(['Machbarkeit', 'Ablauf', 'Kosten & Zeit', 'Material', 'Für Betriebe']),
    start: z.boolean().default(false),
  }),
});

const projekte = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projekte' }),
  schema: z.object({
    titel: z.string(),
    entwurf: z.boolean().default(true),
    leistung: z.string(),
    material: z.string(),
    kurz: z.string(),
  }),
});

export const collections = { leistungen, materialien, faq, projekte };
