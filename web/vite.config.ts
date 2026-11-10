import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './', // relative URLs so the build works from any sub-path
  build: {
    rollupOptions: {
      input: {
        game: resolve(import.meta.dirname, 'game.html'),
        gallery: resolve(import.meta.dirname, 'gallery.html'),
        scenarios: resolve(import.meta.dirname, 'index.html'),
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
