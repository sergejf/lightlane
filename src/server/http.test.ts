import { mkdtempSync, readdirSync, readlinkSync, writeFileSync } from 'node:fs';
import { get } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from './http';
import { createLimiter, LIMITS } from './limits';

test('a download the visitor abandons does not leave the file open', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lightlane-'));
  writeFileSync(join(dir, 'big.bin'), Buffer.alloc(8_000_000));
  const server = serve(async () => ({ status: 404, body: {} }), dir, createLimiter(Date.now), LIMITS, false).listen(0);
  const port = (server.address() as AddressInfo).port;
  const open = () => readdirSync('/proc/self/fd').filter(fd => { try { return readlinkSync(`/proc/self/fd/${fd}`).endsWith('big.bin'); } catch { return false; } }).length;
  for (let n = 0; n < 10; n++) await new Promise<void>(done => {
    const req = get({ port, path: '/big.bin' }, res => res.once('data', () => { req.destroy(); done(); }));
  });
  await new Promise(r => setTimeout(r, 300));
  expect(open()).toBe(0);
  server.close();
});

test('behind Fly, only the health check is answered without the proxy header (Fly checks reach the machine directly)', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lightlane-'));
  const server = serve(async req => ({ status: 200, body: { path: req.path } }), dir, createLimiter(Date.now), LIMITS, true).listen(0);
  const port = (server.address() as AddressInfo).port;
  const ask = (path: string, method = 'GET', headers: Record<string, string> = {}) => fetch(`http://127.0.0.1:${port}${path}`, { method, headers }).then(r => r.status);
  expect(await ask('/api/health')).toBe(200);
  expect(await ask('/api/tracks')).toBe(400);
  expect(await ask('/api/health', 'POST')).toBe(400);
  expect(await ask('/api/health/x')).toBe(400);
  expect(await ask('/')).toBe(400);
  expect(await ask('/api/tracks', 'GET', { 'Fly-Client-IP': '203.0.113.7' })).toBe(200);
  server.close();
});
