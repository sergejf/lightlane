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
