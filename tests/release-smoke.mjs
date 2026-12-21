// Checks public release boundaries. No admin key is sent over the network.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'

const base = process.argv[2] || 'http://127.0.0.1:3036'
import { checkTarget } from '../scripts/check-target.mjs'
checkTarget(base)
const privateValues = [
  'SUPABASE_SECRET_KEY',
  'SUPABASE_DB_PASSWORD',
  'PAWPICK_SESSION_KEY',
  'GROQ_API_KEY',
]
  .map((k) => process.env[k])
  .filter((v) => v && v.length > 12)
assert(privateValues.length >= 2, 'Use the dedicated PawPick environment')
function clean(buffer) {
  const bad = privateValues.some((s) => buffer.includes(s)) || buffer.includes('sb_' + 'secret_')
  assert(!bad, 'A private environment value was found in an artifact. Do not release it.')
}
const tracked = execFileSync('git', ['ls-files', '-z']).toString().split('\0').filter(Boolean)
for (const name of tracked) {
  assert(!/(^|\/)\.env($|\.)/.test(name) || name === '.env.example')
  if (existsSync(name)) clean(readFileSync(name))
}
const assets = readdirSync('.next/static', { recursive: true, withFileTypes: true }).filter((entry) =>
  entry.isFile(),
)
assert(assets.length > 0)
for (const entry of assets) clean(readFileSync(join(entry.parentPath, entry.name)))
console.log(
  'PASS: scanned tracked files and',
  assets.length,
  'compiled public assets for project secrets',
)

const home = async () => {
  const r = await fetch(base + '/', { redirect: 'manual', cache: 'no-store' })
  assert.equal(r.status, 200)
  const csp = r.headers.get('content-security-policy') || ''
  const script = csp.split(';').find((x) => x.trim().startsWith('script-src')) || ''
  assert(
    script.includes("'strict-dynamic'") &&
      script.includes("'wasm-unsafe-eval'") &&
      !script.includes("'unsafe-inline'") &&
      !script.includes("'unsafe-eval'"),
  )
  const nonce = script.match(/'nonce-([^']+)'/)?.[1]
  assert(nonce && nonce.length > 16)
  for (const rule of [
    "default-src 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "connect-src 'self'",
  ])
    assert(csp.includes(rule))
  assert(r.headers.get('cache-control')?.includes('no-store'))
  assert.equal(r.headers.get('referrer-policy'), 'no-referrer')
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(r.headers.get('x-frame-options'), 'DENY')
  const guest = r.headers.getSetCookie().find((v) => v.startsWith('paw_guest='))
  assert(guest && ['httponly', 'secure', 'samesite=lax'].every((x) => guest.toLowerCase().includes(x)))
  const body = await r.text()
  clean(body)
  assert(body.includes('photo-vote') && body.includes('nonce="' + nonce + '"'))
  return { body, nonce, guest }
}
const [a, b] = await Promise.all([home(), home()])
assert(a.nonce !== b.nonce && a.guest !== b.guest)
console.log(
  'PASS: unauthenticated SSR, unique CSP nonces, no-store, frame policy and protected per-visitor cookies',
)
const scripts = Array.from(
  new Set(Array.from(a.body.matchAll(/<script[^>]* src="(\/[^"]+\.js(?:\?[^"]*)?)"/g), (m) => m[1])),
)
assert(scripts.length >= 2)
await Promise.all(
  scripts.map(async (src) => {
    const url = new URL(src, base)
    assert(url.origin === base)
    const r = await fetch(url, { redirect: 'error' })
    assert(r.ok)
    const code = await r.text()
    clean(code)
    assert(
      !code.includes('onnxruntime-web') &&
        !code.includes('New campaign') &&
        !code.includes('Campaign copy') &&
        !code.includes('Explore the demo'),
    )
  }),
)
console.log(
  'PASS: reviewed',
  scripts.length,
  'deployed entry scripts, including optional dependency and secret checks',
)
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
)
for (const name of ['members', 'organizations', 'animals', 'campaigns', 'ledger', 'plans']) {
  const { error } = await db.from(name).select('space').limit(1)
  assert(error?.code === '42501', 'The anonymous database client should have no table grants')
}
const { error } = await db.rpc('paw_snapshot', {
  w: '00000000-0000-0000-0000-000000000000',
  u: randomUUID(),
})
assert(['42501', 'PGRST202'].includes(error?.code))
const { error: mediaError } = await db.rpc('paw_can_view_media', {
  w: '00000000-0000-0000-0000-000000000000',
  u: randomUUID(),
  object_key: 'x'.repeat(24) + '_' + 'a'.repeat(64) + '.webp',
})
assert(['42501', 'PGRST202'].includes(mediaError?.code))
const files = await db.storage.from('rescue-photos').list('', { limit: 1 })
assert(files.error || !files.data.length)
console.log(
  'PASS: the publishable client cannot read the six tables, call the snapshot or media RPC or list private files',
)
