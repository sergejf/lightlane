import { createReadStream, existsSync, statSync } from 'node:fs';
import { pipeline } from 'node:stream';
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Req, Res } from './app';
import { MINUTE, type Limiter, type LIMITS } from './limits';

const SECURITY: Record<string, string> = {
  'Content-Security-Policy': "default-src 'self'; connect-src 'self' https://eu.i.posthog.com; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};
const TEXT = new Set(['.html', '.js', '.css', '.svg']);

/** What an address counts as for limits: an IPv4 address itself, an IPv6 address by its /64 (one household or one attacker has the whole block). */
export function addressKey(ip: string): string {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) return mapped[1];
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.split('::');
  const a = head ? head.split(':') : [], b = tail ? tail.split(':') : [];
  const groups = ip.includes('::') ? [...a, ...Array<string>(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a;
  return groups.slice(0, 4).map(g => g.toLowerCase().replace(/^0+(?=.)/, '')).join(':');
}

function readBody(req: IncomingMessage, max: number): Promise<Uint8Array | null> {
  return new Promise(done => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > max) done(null); else chunks.push(c); // the caller answers 413 and closes
    });
    req.on('end', () => done(Buffer.concat(chunks)));
    req.on('error', () => done(null));
  });
}

/** The game's files from `dir`, and everything under /api from `app`. */
export function serve(app: (req: Req) => Promise<Res>, dir: string, limiter: Limiter, limits: typeof LIMITS, behindFly: boolean): Server {
  const root = resolve(dir);
  const zipped = new Map<string, Buffer>(); // text files, compressed once

  async function file(path: string, gzip: boolean, out: ServerResponse) {
    const full = resolve(root, '.' + (path === '/' ? '/index.html' : path));
    if (!full.startsWith(root + sep) || !existsSync(full) || !statSync(full).isFile()) return send(out, 404, { 'Content-Type': 'text/plain' }, 'Not found');
    const ext = extname(full);
    const headers: Record<string, string> = {
      'Content-Type': TYPES[ext] ?? 'application/octet-stream',
      'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    };
    if (gzip && TEXT.has(ext)) {
      if (!zipped.has(full)) zipped.set(full, gzipSync(await readFile(full)));
      return send(out, 200, { ...headers, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' }, zipped.get(full)!);
    }
    out.writeHead(200, { ...SECURITY, ...headers });
    pipeline(createReadStream(full), out, () => {}) // pipeline closes the file when the visitor hangs up; pipe would leave it open;
  }

  function send(out: ServerResponse, status: number, headers: Record<string, string>, body: string | Uint8Array) {
    out.writeHead(status, { ...SECURITY, ...headers, 'Content-Length': String(Buffer.byteLength(body)) });
    out.end(body);
  }

  return createServer(async (req, out) => {
    try {
      const fly = req.headers['fly-client-ip'];
      const check = req.method === 'GET' && req.url === '/api/health'; // Fly's own health check comes straight to the machine, not through the proxy
      if (behindFly && typeof fly !== 'string' && !check) return send(out, 400, { 'Content-Type': 'text/plain' }, 'Bad request'); // not through Fly's proxy: no trustworthy address
      const ip = addressKey(typeof fly === 'string' ? fly : req.socket.remoteAddress ?? '');
      const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
      if (!path.startsWith('/api/')) {
        if (req.method !== 'GET' && req.method !== 'HEAD') return send(out, 405, { 'Content-Type': 'text/plain' }, 'Method not allowed');
        if (!limiter.take(`ip:${ip}`, limits.requestsPerMinute, MINUTE)) return send(out, 429, { 'Content-Type': 'text/plain' }, 'Too many requests');
        return await file(path, String(req.headers['accept-encoding']).includes('gzip'), out);
      }
      const body = await readBody(req, limits.bodyBytes);
      if (!body) { send(out, 413, { 'Content-Type': 'application/json', Connection: 'close' }, '{"error":"big"}'); req.destroy(); return; }
      const headers: Record<string, string | undefined> = {};
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers[k] = v;
      const res = await app({ method: req.method ?? 'GET', path, headers, body, ip });
      if (res.body instanceof Uint8Array) send(out, res.status, { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store', ...res.headers }, res.body);
      else send(out, res.status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...res.headers }, JSON.stringify(res.body ?? {}));
    } catch {
      if (!out.headersSent) send(out, 400, { 'Content-Type': 'text/plain' }, 'Bad request');
      else out.end();
    }
  });
}
