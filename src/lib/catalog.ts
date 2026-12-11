import { getCollection } from 'astro:content';
import { buildCatalog } from './catalog-core';

export async function getCatalog() {
  const [speakerEntries, themeEntries] = await Promise.all([
    getCollection('speakers'),
    getCollection('themes'),
  ]);

  return buildCatalog(
    speakerEntries.map((entry) => ({
      id: entry.id,
      data: entry.data,
      file: `content/speakers/${entry.id}.yaml`,
    })),
    themeEntries.map((entry) => ({
      id: entry.id,
      data: entry.data,
      file: 'content/themes.yaml',
    })),
  );
}
