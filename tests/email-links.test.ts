import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { acceptsEmailLinks } from '../src/lib/auth-host'
test('only the configured preview can request email redirects and local/production stay separate', () => {
  const site = 'https://example.vercel.app'
  assert.equal(acceptsEmailLinks('example.vercel.app', 'preview', site), true)
  for (const h of [
    'other.vercel.app',
    'example.vercel.app.example.com',
    null,
    'example.vercel.app:8443',
  ])
    assert.equal(acceptsEmailLinks(h, 'preview', site), false)
  for (const s of ['', 'bad', 'http://example.vercel.app'])
    assert.equal(acceptsEmailLinks('example.vercel.app', 'preview', s), false)
  assert.equal(acceptsEmailLinks('example.org', 'production', site), true)
  assert.equal(acceptsEmailLinks('localhost:3036', 'development', site), true)
})
