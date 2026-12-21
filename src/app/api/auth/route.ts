import { acceptsEmailLinks } from '@/lib/auth-host'
import { authentication, failure, payload, source } from '@/lib/server'
import { z } from 'zod'
import { cookies } from 'next/headers'
import { demoCookie } from '@/lib/session'
const email = z.email().max(254),
  password = z.string().min(8).max(128)
const schema = z.discriminatedUnion('mode', [
  z.strictObject({ mode: z.literal('login'), email, password: z.string().min(1).max(128) }),
  z.strictObject({ mode: z.literal('register'), email, password }),
  z.strictObject({ mode: z.literal('google') }),
  z.strictObject({ mode: z.literal('forgot'), email }),
  z.strictObject({ mode: z.literal('password'), password }),
  z.strictObject({ mode: z.literal('logout') }),
])
export async function POST(req: Request) {
  const parsed = schema.safeParse(await payload(req).catch(() => null))
  if (!parsed.success) return failure('invalid')
  const p = parsed.data
  if ((p.mode === 'register' || p.mode === 'forgot') && !acceptsEmailLinks(req.headers.get('host')))
    return failure('email', 403)
  const { auth } = await authentication()
  const redirectTo = source(req) + '/auth/callback'
  const done = Response.json({ ok: true })
  if (p.mode === 'logout') {
    await auth.signOut({ scope: 'local' })
    ;(await cookies()).delete(demoCookie)
    return done
  }
  if (p.mode === 'google') {
    if (process.env.GOOGLE_OAUTH_ENABLED !== 'true') return failure('disabled')
    const { data, error } = await auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    })
    return error ? failure('auth') : Response.json({ url: data.url })
  }
  if (p.mode === 'forgot') {
    const { error } = await auth.resetPasswordForEmail(p.email, {
      redirectTo: redirectTo + '?flow=recovery',
    })
    return error ? failure(error.status === 429 ? 'rate' : 'email') : done
  }
  if (p.mode === 'password') {
    const { error } = await auth.updateUser({ password: p.password })
    return error ? failure('password') : done
  }
  if (p.mode === 'register') {
    const { data, error } = await auth.signUp({
      email: p.email,
      password: p.password,
      options: { emailRedirectTo: redirectTo },
    })
    if (error) return failure(error.status === 429 ? 'rate' : 'email')
    return Response.json({ verify: !data.session })
  }
  const { error } = await auth.signInWithPassword({ email: p.email, password: p.password })
  if (error)
    return failure(
      error.status === 429 ? 'rate' : error.code === 'email_not_confirmed' ? 'verify' : 'auth',
    )
  ;(await cookies()).delete(demoCookie)
  return done
}
