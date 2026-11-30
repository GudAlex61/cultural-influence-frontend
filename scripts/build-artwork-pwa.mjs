import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';

const root = resolve(process.argv.includes('--pages') ? 'dist-pages' : 'dist');
const base = process.argv.includes('--pages') ? '/cultural-influence-frontend/' : '/';
async function collect(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = resolve(dir, entry.name);
    if (entry.isDirectory()) files.push(...await collect(path));
    else files.push(path);
  }
  return files.sort();
}
const files = (await collect(root)).filter((p) => !p.endsWith('artwork-sw.js'));
const hash = createHash('sha256');
for (const file of files) hash.update(await readFile(file));
const cacheName = `artwork-${base === '/' ? 'local' : 'pages'}-${hash.digest('hex').slice(0, 12)}`;
const resources = files.map((p) => base + relative(root, p).split(sep).join('/'));
resources.push(base);
const template = await readFile('scripts/artwork-sw.template.js', 'utf8');
await writeFile(resolve(root, 'artwork-sw.js'), template
  .replace('__CACHE_NAME__', JSON.stringify(cacheName))
  .replace('__BASE_PATH__', JSON.stringify(base))
  .replace('__RESOURCES__', JSON.stringify(resources, null, 2)));
console.log(`PWA: ${resources.length} ресурсов, кэш ${cacheName}`);
