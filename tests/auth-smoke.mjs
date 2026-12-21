// Explicit, opt-in live test against this app's own project. No email provider is invoked.
// node --env-file=.env.local tests/auth-smoke.mjs https://pawpick.qzz.io
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import { request } from '@playwright/test'
import { checkTarget } from '../scripts/check-target.mjs'
const origin = process.argv[2] || 'http://127.0.0.1:3036'
const target = checkTarget(origin)
// A hosted confirmation must return to the same host even when the Auth Site URL differs.
const callback = target === 'production' || target === 'stable' ? origin + '/auth/callback' : undefined
const recovery = callback && callback + '?flow=recovery'
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const init = { auth: { persistSession: false, autoRefreshToken: false } }
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, init).auth.admin
const client = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, init)
const email = 'pawpick-' + randomUUID() + '@example.org'
const password = randomUUID() + 'Xa9!'
const req = await request.newContext({ baseURL: origin, extraHTTPHeaders: { origin } })
const call = async (data) => req.post('/api/auth', { data, maxRedirects: 0 })
function check(ok, context) {
  if (!ok) throw new Error(context)
}
let uid
try {
  if (target === 'temporary') {
    const register = await req.get('/register', { maxRedirects: 0 })
    check(
      register.ok() && (await register.text()).includes('Email links are off on this preview.'),
      'Unexpected email redirect policy',
    )
    console.log('PASS: temporary Preview explicitly disables outbound links. Testing OTP directly.')
  }
  const guestChange = await call({ mode: 'password', password: randomUUID() + 'Zc91!' })
  check(!guestChange.ok(), 'An anonymous browser cannot set a password')
  const expired = await req.get('/auth/callback', { maxRedirects: 0 })
  check(
    expired.status() === 307 && new URL(expired.headers().location, origin).pathname === '/login',
    'Missing OAuth code should fail closed',
  )
  const created = await admin.generateLink({
    type: 'signup',
    email,
    password,
    options: { redirectTo: callback },
  })
  check(
    !created.error && created.data.user?.email === email,
    'Could not create disposable confirmation link',
  )
  uid = created.data.user.id
  if (callback) check(created.data.properties.redirect_to === callback, 'Wrong confirmation host')
  const login = { mode: 'login', email, password }
  const attempt = await call(login)
  check(
    !attempt.ok() && (await attempt.json()).error === 'verify',
    'Unverified address should be rejected',
  )
  const verified = await client.auth.verifyOtp({
    token_hash: created.data.properties.hashed_token,
    type: 'email',
  })
  check(!verified.error && !!verified.data.user.email_confirmed_at, 'Could not verify confirmation')
  for (const name of ['members', 'organizations', 'animals', 'campaigns', 'ledger', 'plans']) {
    const { data, error } = await client.from(name).select('space').limit(1)
    check(!error && data.length === 0, 'RLS should hide all other actors from the fresh user')
  }
  const listed = await client.storage.from('rescue-photos').list('', { limit: 1 })
  check(listed.error || listed.data.length === 0, 'The fresh user cannot list other actors’ uploads')
  console.log('PASS: live authenticated RLS for six tables and restricted Storage')
  check((await call(login)).ok(), 'Verified email could not log in')
  const saved = await req.storageState()
  const sessionCookies = saved.cookies.filter(
    (c) => c.name.startsWith('sb-') && c.name.includes('auth-token'),
  )
  check(
    sessionCookies.length > 0 &&
      sessionCookies.every((c) => c.secure && c.httpOnly && c.sameSite === 'Lax'),
    'Auth cookies must be secure, HttpOnly and SameSite=Lax',
  )
  console.log(
    'PASS: fresh unconfirmed user rejected, OTP confirmed on Supabase and app password login accepted',
  )
  const page = await req.get('/impact')
  check(page.ok() && (await page.text()).includes('Account'), 'Missing signed-in view')
  check((await call({ mode: 'logout' })).ok(), 'Logout failed')
  const html = await (await req.get('/impact')).text()
  check(html.includes('Guest on this browser'), 'Logout did not clear app session')
  console.log('PASS: authenticated and guest histories are separate')
  const reset = await admin.generateLink({
    type: 'recovery',
    email,
    options: { redirectTo: recovery },
  })
  check(!reset.error, 'Recovery generation failed')
  if (recovery) check(reset.data.properties.redirect_to === recovery, 'Wrong recovery redirect')
  const confirm = await client.auth.verifyOtp({
    token_hash: reset.data.properties.hashed_token,
    type: 'recovery',
  })
  check(!confirm.error, 'Recovery OTP failed')
  const newPassword = randomUUID() + 'Ac49!'
  const changed = await client.auth.updateUser({ password: newPassword })
  check(!changed.error, 'Could not change password')
  check((await call({ ...login, password: newPassword })).ok(), 'New password failed')
  console.log('PASS: Supabase recovery OTP, password change and re-login, with no outbound email')
  // Exercise the same application endpoint the reset form uses, now that the
  // browser holds a short-lived session for this synthetic verified user.
  const finalPassword = randomUUID() + 'Bc14!'
  check((await call({ mode: 'password', password: finalPassword })).ok(), 'App password change failed')
  check((await call({ mode: 'logout' })).ok(), 'Logout failed after password change')
  check(!(await call({ ...login, password: newPassword })).ok(), 'Previous password still accepted')
  check((await call({ ...login, password: finalPassword })).ok(), 'App password did not take effect')
  check((await call({ mode: 'logout' })).ok(), 'Final logout failed')
  console.log('PASS: authenticated password form endpoint, previous password refused and new login')
} finally {
  if (uid) {
    const deleted = await admin.deleteUser(uid)
    check(!deleted.error, 'Failed to clean up temporary user')
    console.log('Disposed only the synthetic account created by this test')
  }
  await req.dispose()
}
