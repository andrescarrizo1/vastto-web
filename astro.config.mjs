import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const LEGACY_OR_PRIVATE_PREFIXES = [
  '/diagnostico/',
  '/auriculares',
  '/celulares',
  '/smartwatch',
  '/guias',
  '/ofertas-tecnologia-argentina',
  '/accesorios',
  '/herramientas',
  '/sobre-nosotros',
];

export default defineConfig({
  site: 'https://vastto.com.ar',
  output: 'static',
  integrations: [
    sitemap({
      filter: (page) => !LEGACY_OR_PRIVATE_PREFIXES.some((prefix) => page.includes(prefix)),
    }),
  ],
});
