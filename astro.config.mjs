import { defineConfig } from 'astro/config';

// غيّر site إلى دومين العميل بعد الربط
export default defineConfig({
  site: 'https://voltstore.github.io/iq',
  build: { inlineStylesheets: 'auto', assets: 'assets', format: 'file' },
  vite: { build: { chunkSizeWarningLimit: 900, modulePreload: false } },
});
