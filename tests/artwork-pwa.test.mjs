import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const template = await readFile('scripts/artwork-sw.template.js', 'utf8');
function worker() {
  const handlers = {};
  const resources = new Map([
    ['/demo/index.html', new Response('<h1>Культурный след</h1>', { headers: { 'Content-Type': 'text/html' } })],
    ['/demo/media/test.mp4', new Response(new Uint8Array([0, 1, 2, 3, 4, 5]), { headers: { 'Content-Type': 'video/mp4' } })],
  ]);
  const context = { URL, Response, Headers, Set,
    fetch: async () => { throw new Error('offline'); },
    caches: {
      open: async () => ({ match: async (path) => resources.get(path)?.clone(), addAll: async () => {} }),
      match: async (path) => resources.get(path)?.clone(),
      keys: async () => ['other-app', 'artwork-pages-old', 'artwork-local-other'],
      delete: async (name) => deleted.push(name),
    },
    self: { location: { origin: 'https://example.test' }, clients: { claim: async () => {} },
      addEventListener: (name, handler) => { handlers[name] = handler; } },
  };
  const deleted = [];
  vm.runInNewContext(template.replace('__CACHE_NAME__', '"artwork-pages-current"')
    .replace('__BASE_PATH__', '"/demo/"')
    .replace('__RESOURCES__', JSON.stringify([...resources.keys()])), context);
  function fetchEvent(path, options = {}) {
    let response;
    handlers.fetch({ request: { url: 'https://example.test' + path, method: 'GET', mode: 'cors',
      headers: new Headers(), ...options }, respondWith: (promise) => { response = promise; } });
    return response;
  }
  return { handlers, fetchEvent, deleted };
}
test('service worker never caches API, cookie sessions or uploaded S3 files', () => {
  const w = worker();
  for (const path of ['/api/artwork_excerpts', '/api/sessions', '/s3/artwork-excerpts/private.jpg']) {
    assert.equal(w.fetchEvent(path), undefined);
  }
});
test('offline navigation returns the saved app shell', async () => {
  const response = await worker().fetchEvent('/demo/', { mode: 'navigate' });
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Культурный след/);
});
test('offline public video serves exact byte ranges', async () => {
  const response = await worker().fetchEvent('/demo/media/test.mp4', { headers: new Headers({ Range: 'bytes=1-3' }) });
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('Content-Range'), 'bytes 1-3/6');
  assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], [1, 2, 3]);
});
test('invalid range returns 416 and valid suffix ranges work', async () => {
  const w = worker();
  assert.equal((await w.fetchEvent('/demo/media/test.mp4', { headers: new Headers({ Range: 'bytes=50-' }) })).status, 416);
  const suffix = await w.fetchEvent('/demo/media/test.mp4', { headers: new Headers({ Range: 'bytes=-2' }) });
  assert.deepEqual([...new Uint8Array(await suffix.arrayBuffer())], [4, 5]);
});
test('activation removes only obsolete caches of this Pages application', async () => {
  const w = worker(); let task;
  w.handlers.activate({ waitUntil: (promise) => { task = promise; } });
  await task;
  assert.deepEqual(w.deleted, ['artwork-pages-old']);
});
