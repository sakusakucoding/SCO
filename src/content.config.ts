import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    description: z.string().optional(),
    author: z.string().optional(),
    draft: z.boolean().default(false),
    // 元になった下書きカード（Claude Doc）のURL。管理用で、サイトには表示されない
    source: z.string().url().optional(),
  }),
});

export const collections = { notes };
