/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';
import type { Plugin } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string; releaseName?: string };

/**
 * After a build, tells the service worker what to keep for offline use and
 * which version it is, and writes version.json for the "update ready" toast.
 * Fonts for other alphabets are left out (they're cached if ever used).
 */
function offlineServiceWorker(): Plugin {
  return {
    name: 'petalli-offline-sw',
    apply: 'build',
    closeBundle() {
      const dist = join(process.cwd(), 'dist');
      const files: string[] = [];
      const walk = (dir: string) => {
        for (const name of readdirSync(dir)) {
          const full = join(dir, name);
          if (statSync(full).isDirectory()) walk(full);
          else files.push('/' + relative(dist, full).split(sep).join('/'));
        }
      };
      walk(dist);
      const skip = (f: string) =>
        f === '/sw.js' || f === '/version.json' || f === '/index.html' || f.endsWith('.map') ||
        /nunito-(cyrillic|cyrillic-ext|vietnamese|greek)/.test(f);
      const precache = ['/', ...files.filter((f) => !skip(f)).sort()];
      const hash = createHash('sha256')
        .update(precache.join(' '))
        .update(readFileSync(join(dist, 'index.html')))
        .digest('hex')
        .slice(0, 10);
      const version = `${pkg.version}-${hash}`;
      const swPath = join(dist, 'sw.js');
      const sw = readFileSync(swPath, 'utf-8')
        .replace("'dev' /* version */", JSON.stringify(version))
        .replace('[] /* precache */', JSON.stringify(precache));
      if (!sw.includes(version)) throw new Error('sw.js placeholders not found');
      writeFileSync(swPath, sw);
      writeFileSync(join(dist, 'version.json'), JSON.stringify({ version: pkg.version, releaseName: pkg.releaseName ?? '' }));
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), offlineServiceWorker()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __APP_RELEASE_NAME__: JSON.stringify(pkg.releaseName ?? '') },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'supabase/functions/**/*.test.ts'],
    css: false,
    // Unit tests never use the real cloud project from .env.local.
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '', VITE_VAPID_PUBLIC_KEY: '' },
  },
});
