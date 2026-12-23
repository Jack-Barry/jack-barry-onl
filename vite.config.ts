import { readFileSync } from 'node:fs';

import { sveltekit } from '@sveltejs/kit/vite';
import svg from '@poppanator/sveltekit-svg';
import { defineConfig, type Plugin } from 'vitest/config';
import { extname, relative } from 'node:path';

const reloadPlugin: Plugin = {
  name: 'reload',
  configureServer(server) {
    const { ws, watcher } = server;
    watcher.on('change', (file) => {
      if (extname(file) === '.json') {
        console.log(`Reloading for change to ${relative(import.meta.dirname, file)}`);
        ws.send({
          type: 'full-reload'
        });
      }
    });
  }
};

export default defineConfig({
  plugins: [sveltekit(), svg(), rawFonts(['.ttf']), reloadPlugin],

  css: {
    preprocessorOptions: {
      scss: {
        // The app's SCSS is @import-based (including ~40 bootstrap module
        // imports). @import is deprecated since sass 1.80 and removed in sass
        // 3.0; silence the noise until the @use/@forward refactor
        // (see docs/dependency-migration-plan.md, train A step A3).
        // global-builtin / color-functions / if-function warnings come from
        // bootstrap's own SCSS (verified: none used in src/scss), which we
        // cannot patch until a bootstrap release addresses them.
        silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function']
      }
    }
  },

  build: {
    sourcemap: true
  },

  test: {
    include: ['src/**/*.{test,spec}.{js,ts}']
  }
});

/** Allows fonts to be used for social media image generation */
function rawFonts(ext: string[]) {
  return {
    name: 'vite-plugin-raw-fonts',
    transform(_: unknown, id: string) {
      if (ext.some((e) => id.endsWith(e))) {
        const buffer = readFileSync(id);
        return { code: `export default ${JSON.stringify(buffer)}`, map: null };
      }
    }
  };
}
