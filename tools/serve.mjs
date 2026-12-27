// Local preview: node tools/serve.mjs  (PORT, default 4177). RELEASE_ALL=1 opens every course unit, for tests only.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { PUBLIC_RELEASED, ALL_UNITS } from '../dist/releases.mjs';

const root = path.resolve('dist'), dev = path.resolve('tools/dev'), port = Number(process.env.PORT || 4177);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.hex': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };
const allOpen = `export const PUBLIC_RELEASED=${JSON.stringify(PUBLIC_RELEASED)};export const ALL_UNITS=${JSON.stringify(ALL_UNITS)};export const RELEASED_UNITS=ALL_UNITS;`;

http.createServer((req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost'), name = decodeURIComponent(pathname);
    // the development pages (/dev-parts.html ...) are not part of the published folder
    const base = /^\/dev-[\w-]+\.html$/.test(name) ? dev : root;
    const file = path.resolve(base, '.' + (name.endsWith('/') ? name + 'index.html' : name));
    if (!file.startsWith(base + path.sep)) { res.writeHead(403).end(); return; }
    const body = process.env.RELEASE_ALL === '1' && name === '/releases.mjs' ? Buffer.from(allOpen) : fs.readFileSync(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }).end(body);
  } catch { res.writeHead(404, { 'Content-Type': types['.html'] }).end(fs.readFileSync(path.join(root, '404.html'))); }
}).listen(port, '127.0.0.1', () => console.log(`Local: http://127.0.0.1:${port}`));
