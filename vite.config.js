import { defineConfig } from 'vite';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { DATA } from './tools/templates.mjs';

// GitHub Pages project site lives at /halftone-society/
const BASE = process.env.BASE ?? '/halftone-society/';

function pages(dir = __dirname, acc = []) {
  for (const f of readdirSync(dir)) {
    if (['node_modules', 'dist', 'public', 'tools', 'partials', 'fontsrc', '.git', 'media-src', 'lighthouse'].includes(f)) continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) pages(p, acc);
    else if (f.endsWith('.html')) acc.push(p);
  }
  return acc;
}

// Webflow-style "symbols": <!-- @include header --> pulls partials/header.html.
// Root-relative <a href="/..."> links get the deploy base, so the same markup works locally and on Pages.
const partials = () => ({
  name: 'hs-partials',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      const inc = /<!--\s*@include\s+([\w-]+)\s*-->/g;
      while (inc.test(html)) {
        html = html.replace(inc, (_, n) => {
          const f = resolve(__dirname, 'partials', n + (existsSync(resolve(__dirname, 'partials', n + '.html')) ? '.html' : '.svg'));
          return readFileSync(f, 'utf8');
        });
      }
      html = html.replace(/<!--\s*@data\s+([\w-]+)\s*-->/g, (_, n) => DATA[n]());
      return html.replace(/(<a\b[^>]*?\shref=")\/(?!\/)/g, `$1${BASE}`);
    },
  },
});

export default defineConfig({
  base: BASE,
  plugins: [partials()],
  build: {
    target: 'es2020',
    rollupOptions: { input: Object.fromEntries(pages().map((p) => [p.replace(__dirname + '/', '').replace(/\.html$/, '').replace(/\//g, '_'), p])) },
    modulePreload: { polyfill: false },
  },
});
