import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { speakerSchema, themeSchema } from './lib/schema';

export const collections = {
  speakers: defineCollection({
    loader: glob({
      pattern: '[!_]*.{yaml,yml}',
      base: './content/speakers',
      generateId: ({ entry }) => entry.replace(/\.ya?ml$/, ''),
    }),
    schema: speakerSchema,
  }),
  themes: defineCollection({
    loader: file('./content/themes.yaml'),
    schema: themeSchema,
  }),
};
