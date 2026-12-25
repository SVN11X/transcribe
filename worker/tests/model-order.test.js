import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const send = env => worker.fetch(new Request('https://w.example/?idioma=es', {
  method: 'POST',
  headers: { Origin: 'https://svn11x.github.io', 'X-Clave': 'secret' },
  body: new Uint8Array(100)
}), { CLAVE_ACCESO: 'secret', ...env });

function groq(answers) {
  const asked = [];
  globalThis.fetch = async (url, init) => {
    const model = init.body.get('model');
    asked.push(model);
    return answers[model]();
  };
  return asked;
}
const said = text => () => Response.json({ text, segments: [] });
const limited = message => () => new Response(message, { status: 429, headers: { 'retry-after': '7' } });
const AI = { run: async () => ({ text: 'cloudflare', segments: [] }) };

test('uses whisper-large-v3 on Groq first', async () => {
  const asked = groq({ 'whisper-large-v3': said('best') });
  const data = await (await send({ AI, GROQ_API_KEY: 'k' })).json();
  assert.deepEqual([data.text, data.modelo, data.servicio], ['best', 'whisper-large-v3', 'groq']);
  assert.deepEqual(asked, ['whisper-large-v3']);
});

test('asks the page to wait on the per minute limit', async () => {
  groq({ 'whisper-large-v3': limited('requests per minute (RPM)') });
  const res = await send({ AI, GROQ_API_KEY: 'k' });
  assert.equal(res.status, 429);
  assert.deepEqual(await res.json(), { error: 'ocupado', esperar: 7 });
});

for (const message of ['seconds of audio per hour (ASH)', 'seconds of audio per day (ASD)']) {
  test('continues on Cloudflare after ' + message, async () => {
    groq({ 'whisper-large-v3': limited(message) });
    const data = await (await send({ AI, GROQ_API_KEY: 'k' })).json();
    assert.deepEqual([data.servicio, data.modelo], ['cloudflare', 'whisper-large-v3-turbo']);
  });
}

test('works without a Groq key', async () => {
  const data = await (await send({ AI })).json();
  assert.equal(data.modelo, 'whisper-large-v3-turbo');
});

test('ends on Groq turbo when Cloudflare fails', async () => {
  const asked = groq({ 'whisper-large-v3': limited('per day (ASD)'), 'whisper-large-v3-turbo': said('last') });
  const broken = { run: async () => { throw new Error('down'); } };
  const data = await (await send({ AI: broken, GROQ_API_KEY: 'k' })).json();
  assert.equal(data.text, 'last');
  assert.deepEqual(asked, ['whisper-large-v3', 'whisper-large-v3-turbo']);
});
