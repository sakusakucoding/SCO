import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 公開URLは src/site.ts の SITE.url と合わせてください
export default defineConfig({
  site: 'https://sakuma-cpaoffice.com',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [sitemap()],
});
