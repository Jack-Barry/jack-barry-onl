import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { readFileSync } from 'node:fs';

import { sveltekit } from '@sveltejs/kit/vite';
import svg from '@poppanator/sveltekit-svg';
import { defineConfig, type Plugin } from 'vitest/config';
import { extname, relative } from 'node:path';
import type { PreprocessorGroup } from 'svelte/compiler';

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

const stripAnnouncer: PreprocessorGroup = {
  name: 'announcer-styles-to-tailwind',
  markup: ({ content: code }) => {
    code = code.replace(
      /(<div id="svelte-announcer"[^>]*?)\s+style="[^"]*"/,
      '$1 class="tw:absolute tw:left-0 tw:top-0 tw:[clip:rect(0,0,0,0)] tw:[clip-path:inset(50%)] tw:overflow-hidden tw:whitespace-nowrap tw:w-px tw:h-px"'
    );
    return { code };
  }
};

export default defineConfig({
  plugins: [
    sveltekit({
      extensions: ['.svelte', '.svx'],
      // Consult https://kit.svelte.dev/docs/integrations#preprocessors
      preprocess: [vitePreprocess(), stripAnnouncer],
      compilerOptions: {
        // need css for generating dynamic social images
        css: 'injected'
      },

      // See https://kit.svelte.dev/docs/adapters for more information about adapters.
      adapter: adapter(),

      csp: {
        mode: 'auto',
        directives: {
          'default-src': ['self'],
          'script-src': ['self', 'https://heapanalytics.com', 'https://*.heapanalytics.com'],
          'img-src': [
            'self',
            'data:',
            'https://heapanalytics.com',
            'https://images.prismic.io',
            'https://prismic-io.s3.amazonaws.com',
            'https://storage.ko-fi.com'
          ],
          'style-src': [
            'self',
            // 'unsafe-inline', // Would like to get rid of this...
            'https://fonts.googleapis.com',
            'https://heapanalytics.com'
          ],
          'font-src': [
            'self',
            'https://fonts.gstatic.com',
            'https://heapanalytics.com',
            'https://*.auryc.com'
          ],
          'connect-src': ['self', 'https://heapanalytics.com', 'https://*.auryc.com'],
          'worker-src': ['self', 'blob:']
        }
      }
    }),
    svg(),
    rawFonts(['.ttf']),
    reloadPlugin
  ],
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
