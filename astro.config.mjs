import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Situs produksi memakai custom domain di root.
// Nilai ini bisa ditimpa lewat environment SITE / BASE_PATH saat build.
const site = process.env.SITE ?? 'https://mengkaji.my.id';
const base = process.env.BASE_PATH ?? '/';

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
