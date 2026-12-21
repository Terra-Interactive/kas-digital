// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  build: {
    // kas.html instead of kas/index.html: every page sits next to index.html, so the
    // artifact build (scripts/relative-paths.mjs) can use plain ./ paths.
    // On Vercel, cleanUrls in vercel.json serves kas.html at /kas.
    format: 'file',
    // Built files go to assets/ (a Claude artifact reserves names starting with _).
    assets: 'assets',
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
