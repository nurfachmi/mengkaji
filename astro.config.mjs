import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Untuk GitHub Pages project site, biarkan base "/mengkaji".
// Kalau memakai domain sendiri, jalankan build dengan BASE_PATH="/" dan
// sesuaikan SITE ke domain tersebut.
const site = process.env.SITE ?? 'https://username.github.io';
const base = process.env.BASE_PATH ?? '/mengkaji';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  integrations: [
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname;
        return (
          !/\/(koleksi|cari)(\/|$)/.test(path) && !path.endsWith('/404.html')
        );
      },
    }),
  ],
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
});
