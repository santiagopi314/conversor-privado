// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // TODO: replace with the real production domain before deploying.
  site: 'https://conversor-privado.pages.dev',

  integrations: [react(), sitemap()],

  vite: {
    plugins: [tailwindcss()]
  }
});