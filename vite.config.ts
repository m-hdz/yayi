import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Embeds the hashed build assets into the service worker precache list so a
 * single online visit is enough for the PWA to open offline later.
 */
function offlineAssetsPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'lienzo-offline-assets',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const assetDir = resolve(outDir, 'assets');
      const assets = (readdirSync(assetDir) as string[])
        .filter((file: string) => /\.(?:js|css|woff2?)$/.test(file))
        .map((file: string) => `assets/${file}`);
      const swPath = resolve(outDir, 'sw.js');
      const sw = readFileSync(swPath, 'utf8');
      if (!sw.includes('const BUILD_ASSETS = [];')) {
        throw new Error('No se encontró el marcador BUILD_ASSETS en sw.js');
      }
      writeFileSync(swPath, sw.replace('const BUILD_ASSETS = [];', `const BUILD_ASSETS = ${JSON.stringify(assets)};`));
    },
  };
}

// `base: './'` keeps every asset relative, so the same build works on
// GitHub Pages project sites, custom domains and static previews.
export default defineConfig({
  base: './',
  plugins: [react(), offlineAssetsPlugin()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 8192,
    chunkSizeWarningLimit: 1200,
  },
});
