// Bucata 17: the server serves the built client with real HTTP statuses (Q-052, Q-054), /health, compression of the big
// answers, and trustProxy (D-016, D-041). No database: a fake pool knows only sesizare 7.
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import type pg from 'pg';
import { afterAll, expect, test } from 'vitest';
import { buildServer } from '../src/app.js';

const base = mkdtempSync(join(tmpdir(), 'web-'));
const dir = join(base, 'client');
mkdirSync(join(dir, 'assets'), { recursive: true });
writeFileSync(join(dir, 'index.html'), '<!doctype html><title>Harta</title><div id="root"></div>');
writeFileSync(join(dir, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
writeFileSync(join(dir, 'assets', 'app-abc123.js'), 'console.log("x");'.repeat(200));
writeFileSync(join(base, 'secret.txt'), 'not in the client');

let healthy = true;
const db = {
  query: async (sql: string, params: unknown[] = []) => {
    if (!healthy) throw new Error('connect ECONNREFUSED');
    if (/FROM sesizari/i.test(sql)) return { rows: params[0] === 7 ? [{ id: 7 }] : [] };
    return { rows: [{ ok: 1 }] };
  },
} as unknown as pg.Pool;
const app = buildServer({ db, clientDir: dir });
afterAll(() => app.close());

test('/health answers 200 while the database answers, 503 without the details when it does not', async () => {
  const ok = await app.inject('/health');
  expect(ok.statusCode).toBe(200);
  expect(ok.json()).toEqual({ status: 'ok' });
  healthy = false;
  const down = await app.inject('/health');
  healthy = true;
  expect(down.statusCode).toBe(503);
  expect(down.body).not.toContain('ECONNREFUSED');
});

test('the client shell is served at every view of the client with 200', async () => {
  for (const url of ['/', '/report', '/statistics', '/auth/login', '/auth/reset-password?token=x', '/operator/triage', '/admin/users', '/me/profile', '/me/reports', '/me/reports?fila=urmarite', '/unsubscribe?t=a', '/issues/7', '/issues/7/status', '/issues/7/merge?cu=8']) {
    const res = await app.inject(url);
    expect(res.statusCode, url).toBe(200);
    expect(res.headers['content-type'], url).toMatch(/^text\/html/);
    expect(res.body, url).toContain('<div id="root">');
  }
});

test('a path with no view, and a sesizare that does not exist, get a real 404 with the shell and noindex', async () => {
  for (const url of ['/ceva', '/issues/999', '/issues/abc', '/issues/%E0', '/issues/7/altceva', '/report/x']) {
    const res = await app.inject(url);
    expect(res.statusCode, url).toBe(404);
    expect(res.headers['content-type'], url).toMatch(/^text\/html/);
    expect(res.headers['x-robots-tag'], url).toBe('noindex');
    expect(res.body, url).toContain('<div id="root">');
  }
  expect((await app.inject('/')).headers['x-robots-tag']).toBeUndefined();
});

test('an unknown /api path stays a JSON 404, and a POST to a view is a 404 too', async () => {
  const api = await app.inject('/api/nu-exista');
  expect(api.statusCode).toBe(404);
  expect(api.headers['content-type']).toMatch(/^application\/json/);
  expect((await app.inject({ method: 'POST', url: '/report' })).statusCode).toBe(404);
});

test('the files of the build are served with their type and cache; nothing outside the client directory', async () => {
  const js = await app.inject('/assets/app-abc123.js');
  expect(js.statusCode).toBe(200);
  expect(js.headers['content-type']).toMatch(/javascript/);
  expect(js.headers['cache-control']).toMatch(/immutable/);
  const svg = await app.inject('/favicon.svg');
  expect(svg.headers['content-type']).toMatch(/^image\/svg\+xml/);
  const missing = await app.inject('/assets/lipsa.js');
  expect(missing.statusCode).toBe(404);
  expect(missing.body).not.toContain('<div id="root">');
  // Not a file of the build, and not a way out of the directory
  for (const url of ['/secret.txt', '/assets/../secret.txt', '/assets/%2e%2e/secret.txt', '/%2e%2e/%2e%2e/etc/passwd', '/assets/..%2f..%2fsecret.txt']) {
    const res = await app.inject(url);
    expect(res.statusCode, url).toBe(404);
    expect(res.body, url).not.toContain('not in the client');
  }
});

test('a big answer is compressed for a browser that accepts it, a small one and a photo are not', async () => {
  const raw = (await app.inject('/assets/app-abc123.js')).rawPayload;
  const br = await app.inject({ url: '/assets/app-abc123.js', headers: { 'accept-encoding': 'gzip, deflate, br' } });
  expect(br.headers['content-encoding']).toBe('br');
  expect(br.headers.vary).toMatch(/accept-encoding/i);
  expect(br.rawPayload.length).toBeLessThan(raw.length / 4);
  expect(brotliDecompressSync(br.rawPayload).toString()).toBe(raw.toString());
  const gz = await app.inject({ url: '/assets/app-abc123.js', headers: { 'accept-encoding': 'gzip' } });
  expect(gz.headers['content-encoding']).toBe('gzip');
  expect(gunzipSync(gz.rawPayload).toString()).toBe(raw.toString());
  expect((await app.inject('/assets/app-abc123.js')).headers['content-encoding']).toBeUndefined();
  expect((await app.inject({ url: '/health', headers: { 'accept-encoding': 'gzip' } })).headers['content-encoding']).toBeUndefined();
  expect((await app.inject({ url: '/favicon.svg', headers: { 'accept-encoding': 'gzip' } })).headers['content-encoding']).toBeUndefined();
});

test('trustProxy of the proxy address takes the IP the proxy saw, a spoofed X-Forwarded-For prefix changes nothing; by default the header is ignored', async () => {
  const ipOf = async (trustProxy: string | undefined, xff: string) => {
    const a = buildServer({ db, trustProxy });
    a.get('/__ip', req => req.ip);
    try { return (await a.inject({ url: '/__ip', remoteAddress: '10.0.0.1', headers: { 'x-forwarded-for': xff } })).body; } finally { await a.close(); }
  };
  expect(await ipOf('10.0.0.1', '6.6.6.6, 203.0.113.9')).toBe('203.0.113.9');
  expect(await ipOf('10.0.0.1', '7.7.7.7, 203.0.113.9')).toBe('203.0.113.9');
  expect(await ipOf(undefined, '203.0.113.9')).toBe('10.0.0.1');
  // A visitor who is not behind the proxy cannot give himself an address
  const direct = buildServer({ db, trustProxy: '10.0.0.1' });
  direct.get('/__ip', req => req.ip);
  try { expect((await direct.inject({ url: '/__ip', remoteAddress: '198.51.100.4', headers: { 'x-forwarded-for': '1.2.3.4' } })).body).toBe('198.51.100.4'); } finally { await direct.close(); }
});

test('without a client directory the server has /health and the JSON 404 only', async () => {
  const a = buildServer({ db });
  try {
    expect((await a.inject('/health')).statusCode).toBe(200);
    expect((await a.inject('/')).headers['content-type']).toMatch(/^application\/json/);
  } finally { await a.close(); }
});

test('private views get X-Robots-Tag noindex; public ones do not (review hardening)', async () => {
  for (const url of ['/auth/login', '/auth/register', '/report', '/me/profile', '/me/reports', '/operator/triage', '/admin/users', '/unsubscribe?t=a'])
    expect((await app.inject(url)).headers['x-robots-tag'], url).toBe('noindex');
  for (const url of ['/', '/statistics', '/issues/7']) expect((await app.inject(url)).headers['x-robots-tag'], url).toBeUndefined();
});

test('every answer carries nosniff, X-Frame-Options DENY and a strict Referrer-Policy', async () => {
  for (const url of ['/', '/health', '/ceva', '/api/nimic']) {
    const h = (await app.inject(url)).headers;
    expect(h['x-content-type-options'], url).toBe('nosniff');
    expect(h['x-frame-options'], url).toBe('DENY');
    expect(h['referrer-policy'], url).toBe('strict-origin-when-cross-origin');
  }
});
