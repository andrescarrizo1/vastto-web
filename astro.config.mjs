import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.vastto.com.ar',
  output: 'static',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/diagnostico/'),
    }),
  ],
});
