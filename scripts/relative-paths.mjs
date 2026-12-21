// After `astro build`: make every path in dist/ relative, so the site also works
// when it is served from a sub-path (a Claude artifact, a GitHub Pages project page,
// or opened from a folder). Run by `npm run build:artifact`.
//
//   href="/assets/x.css"  ->  href="./assets/x.css"
//   href="/kas"           ->  href="./kas.html"
//   href="/"              ->  href="./index.html"
//   url(/assets/f.woff2)  ->  url(./f.woff2)      (inside dist/assets/*.css)
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const pagePath = (p) => {
  if (p === '/') return './index.html';
  const [path, hash = ''] = p.split('#');
  const clean = path.replace(/^\//, '');
  const withExt = extname(clean) ? clean : `${clean}.html`;
  return `./${withExt}${hash ? `#${hash}` : ''}`;
};

let changed = 0;
for (const file of await walk(DIST)) {
  const ext = extname(file);
  // JS chunks already import each other with ./ paths; only pages and styles name the root.
  if (ext !== '.html' && ext !== '.css') continue;
  const before = await readFile(file, 'utf8');
  let after = before;
  if (ext === '.html') {
    after = after.replace(/(href|src)="\/(?!\/)([^"]*)"/g, (_, attr, rest) => {
      const p = `/${rest}`;
      if (p.startsWith('/assets/') || extname(p.split('#')[0])) return `${attr}=".${p}"`;
      return `${attr}="${pagePath(p)}"`;
    });
    // Small stylesheets Astro inlines as <style>.
    after = after.replace(/url\(\/assets\//g, 'url(./assets/');
  } else {
    after = after.replace(/url\(\/assets\//g, 'url(./');
  }
  if (after !== before) {
    await writeFile(file, after);
    changed++;
  }
}
console.log(`relative-paths: ${changed} file(s) rewritten`);
