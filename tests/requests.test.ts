import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { source, limitedBody, payload } from '../src/lib/requests'
import { maxPhotoBytes } from '../src/lib/photos'

const url = 'https://demo.example.org'
function request(body: string | Uint8Array = '{}', headers: Record<string, string> = {}) {
  return new Request(url + '/api/paw', {
    method: 'POST',
    body: typeof body === 'string' ? body : new Uint8Array(body),
    headers: {
      origin: url,
      host: 'demo.example.org',
      'content-type': 'application/json',
      ...headers,
    },
  })
}
test('only the exact serving origin may become an email callback', () => {
  assert.equal(source(request(), true), url)
  for (const origin of [
    '',
    url + '/other',
    'http://demo.example.org',
    'https://other.example.org',
    'https://demo.example.org:8080',
    'null',
  ]) {
    assert.throws(() => source(request('{}', { origin }), true))
  }
  assert.throws(() => source(request('{}', { 'sec-fetch-site': 'cross-site' })))
  assert.equal(
    source(request('{}', { host: '127.0.0.1:3036', origin: 'http://127.0.0.1:3036' }), false),
    'http://127.0.0.1:3036',
  )
})
test('JSON accepts a charset and enforces the UTF-8 byte limit with or without a size header', async () => {
  assert.deepEqual(
    await payload(request('{"a":1}', { 'content-type': 'application/json; charset=utf-8' })),
    { a: 1 },
  )
  await assert.rejects(payload(request('{}', { 'content-type': 'application/jsonp' })))
  await assert.rejects(payload(request('"' + 'ç'.repeat(6000) + '"')))
  await assert.rejects(payload(request(new Uint8Array([34, 255, 34]))))
  await assert.rejects(payload(request('{}', { 'content-length': '20000' })))
  await assert.rejects(payload(request('{}', { 'content-length': '1' })))
})
test('photo upload limit matches the 3 MB promised in all languages', async () => {
  assert.equal(maxPhotoBytes, 3_000_000)
  assert.equal(
    (await limitedBody(request('x'.repeat(maxPhotoBytes)), maxPhotoBytes)).byteLength,
    maxPhotoBytes,
  )
  await assert.rejects(limitedBody(request('x'.repeat(maxPhotoBytes + 1)), maxPhotoBytes))
})
