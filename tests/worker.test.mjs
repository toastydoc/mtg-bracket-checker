import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';

const req = (path, init = {}) => new Request('https://proxy.example' + path, init);
const upstream = calls => async (url, init) => { calls.push({ url, init }); return new Response('{"results":{}}', { status: 200, headers: { 'Content-Type': 'application/json' } }); };

test('forwards find-my-combos with CORS headers', async () => {
  const calls = [];
  const res = await worker.fetch(req('/find-my-combos', { method: 'POST', headers: { Origin: 'https://me.github.io' }, body: '{"main":[]}' }), {}, null, upstream(calls));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), '*');
  assert.equal(calls[0].url, 'https://backend.commanderspellbook.com/find-my-combos');
  assert.equal(calls[0].init.body, '{"main":[]}');
});

test('answers preflight requests', async () => {
  const res = await worker.fetch(req('/find-my-combos', { method: 'OPTIONS', headers: { Origin: 'https://me.github.io' } }), { ALLOWED_ORIGINS: 'https://me.github.io' }, null, upstream([]));
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'https://me.github.io');
});

test('refuses other origins, paths, methods and bad bodies', async () => {
  const calls = [];
  const f = upstream(calls);
  assert.equal((await worker.fetch(req('/find-my-combos', { method: 'POST', headers: { Origin: 'https://evil.example' }, body: '{}' }), { ALLOWED_ORIGINS: 'https://me.github.io' }, null, f)).status, 403);
  assert.equal((await worker.fetch(req('/admin', { method: 'POST', body: '{}' }), {}, null, f)).status, 404);
  assert.equal((await worker.fetch(req('/find-my-combos'), {}, null, f)).status, 405);
  assert.equal((await worker.fetch(req('/find-my-combos', { method: 'POST', body: 'not json' }), {}, null, f)).status, 400);
  assert.equal((await worker.fetch(req('/find-my-combos', { method: 'POST', body: '"' + 'x'.repeat(70000) + '"' }), {}, null, f)).status, 413);
  assert.equal(calls.length, 0);
});
