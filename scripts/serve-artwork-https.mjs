import https from 'node:https';
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const root = resolve('dist');
const port = Number(process.env.ARTWORK_HTTPS_PORT ?? 3000);
const host = process.env.ARTWORK_HTTPS_HOST ?? '0.0.0.0';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm' };
let tls;
try { tls = { key: await readFile('.certs/cert.key'), cert: await readFile('.certs/cert.crt') }; }
catch { throw new Error('Сначала выполните npm run setup:lan (для раздачи: npm run setup:lan -- --hotspot).'); }
await stat(resolve(root, 'index.html'));

function proxy(request, response, path, targetPort) {
  const headers = { ...request.headers, host: `127.0.0.1:${targetPort}`, 'x-forwarded-proto': 'https' };
  const upstream = http.request({ hostname: '127.0.0.1', port: targetPort, path, method: request.method, headers }, (result) => {
    response.writeHead(result.statusCode ?? 502, result.headers);
    result.pipe(response);
  });
  upstream.on('error', () => { if (!response.headersSent) response.writeHead(503); response.end(); });
  request.on('aborted', () => upstream.destroy());
  request.pipe(upstream);
}
const server = https.createServer(tls, async (request, response) => {
  const url = new URL(request.url ?? '/', 'https://localhost');
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return proxy(request, response, url.pathname + url.search, 3002);
  if (url.pathname.startsWith('/s3/')) return proxy(request, response, url.pathname.slice(3) + url.search, 9000);
  if (request.method !== 'GET' && request.method !== 'HEAD') { response.writeHead(405, { Allow: 'GET, HEAD' }); return response.end(); }
  try {
    const path = resolve(root, '.' + decodeURIComponent(url.pathname));
    if (path !== root && !path.startsWith(root + sep)) { response.writeHead(404); return response.end(); }
    let file = path;
    let info;
    try { info = await stat(file); if (info.isDirectory()) { file = resolve(file, 'index.html'); info = await stat(file); } }
    catch {
      // Only SPA document routes fall back; missing images/scripts must stay 404.
      if (!request.headers.accept?.includes('text/html') || extname(url.pathname)) { response.writeHead(404); return response.end(); }
      file = resolve(root, 'index.html'); info = await stat(file);
    }
    const headers = { 'Content-Type': types[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': extname(file) === '.html' || file.endsWith('artwork-sw.js') ? 'no-cache' : 'public, max-age=3600',
      'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff' };
    const range = request.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      const start = match?.[1] ? Number(match[1]) : Math.max(0, info.size - Number(match?.[2]));
      const end = match?.[1] && match[2] ? Math.min(Number(match[2]), info.size - 1) : info.size - 1;
      if (!match || start > end || start >= info.size) {
        response.writeHead(416, { 'Content-Range': `bytes */${info.size}` }); return response.end();
      }
      response.writeHead(206, { ...headers, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${info.size}` });
      if (request.method === 'HEAD') return response.end();
      createReadStream(file, { start, end }).pipe(response);
    } else {
      response.writeHead(200, { ...headers, 'Content-Length': info.size });
      if (request.method === 'HEAD') return response.end();
      createReadStream(file).pipe(response);
    }
  } catch { if (!response.headersSent) response.writeHead(404); response.end(); }
});
server.on('error', (error) => { console.error(error.message); process.exitCode = 1; });
server.listen(port, host, () => console.log(`Культурный след: HTTPS :${port}; /api → 127.0.0.1:3002; /s3 → 127.0.0.1:9000`));
