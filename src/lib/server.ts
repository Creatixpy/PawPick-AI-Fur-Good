import 'server-only'
import { cookies } from 'next/headers'
import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import {
  cookieOptions,
  digest,
  demoCookie,
  guestCookie,
  PUBLIC_SPACE,
  verify,
  stamp,
  quote,
} from './session'
import type { Snapshot } from './types'

export function service() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { fetch: (url, options) => fetch(url, { ...options, cache: 'no-store' }) },
  })
}
export async function authentication() {
  const jar = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll(changes) {
          for (const { name, value, options } of changes)
            jar.set(name, value, { ...options, ...cookieOptions })
        },
      },
    },
  )
}
export type Identity = { w: string; u: string; signed: boolean }
export async function identity(ignoreDemo = false): Promise<Identity> {
  const jar = await cookies(),
    w = verify(demoCookie, jar.get(demoCookie)?.value)
  if (!ignoreDemo && w) return { w, u: w, signed: false }
  const guest = verify(guestCookie, jar.get(guestCookie)?.value)
  if (!guest) throw new Error('Refresh the page to establish a guest session')
  if (jar.getAll().some((c) => c.name.startsWith('sb-') && c.name.includes('auth-token'))) {
    const { data, error } = await (await authentication()).auth.getUser()
    if (!error && data.user?.email_confirmed_at)
      return { w: PUBLIC_SPACE, u: data.user.id, signed: true }
  }
  return { w: PUBLIC_SPACE, u: guest, signed: false }
}
export function present<T extends Snapshot>(s: T, w: string, u: string): T {
  s.context = stamp(w, u)
  s.tickets = {}
  const pets = new Map(s.animals.map((a) => [a.id, a]))
  const allowed = new Set(
    s.organizations.filter((o) => o.verified && (s.demo || !o.mine)).map((o) => o.id),
  )
  for (const c of s.campaigns) {
    const pet = pets.get(c.animal)
    if (
      pet &&
      allowed.has(pet.shelter) &&
      allowed.has(c.sponsor) &&
      pet.status === 'live' &&
      !pet.picked &&
      c.active &&
      c.spent + c.rate <= c.budget
    )
      s.tickets[c.id] = quote(w, u, pet.id, pet.revision, c.id, c.rate)
  }
  return s
}
export async function snapshot({ w, u }: Identity): Promise<Snapshot> {
  const { data, error } = await service().rpc('paw_open', { w, u })
  if (error || !data || data.error) throw new Error('Could not load campaigns')
  return present(data, w, u)
}
export function failure(code: string, status = 400) {
  return Response.json({ error: code }, { status, headers: { 'cache-control': 'private, no-store' } })
}
export { payload, source } from './requests'
export function address(req: Request) {
  // Vercel sets x-real-ip. Never accept a user-supplied XFF chain.
  const ip = process.env.VERCEL ? req.headers.get('x-real-ip') || 'unknown' : 'local'
  return digest('rate:' + ip)
}
export async function command(req: Request, { w, u }: Identity, p: { type: string }) {
  const { data, error } = await service().rpc(
    p.type === 'cover' ? 'paw_cover' : p.type === 'case' ? 'paw_case' : 'paw_act',
    { w, u, p, ip: address(req) },
  )
  if (error || !data) {
    if (error?.code === 'P0101') return { error: 'reused' }
    if (error?.code === 'P0102') return { error: 'related' }
    if (error?.code === '23505') return { error: 'duplicate' }
    if (error?.code === '23514') return { error: 'invalid' }
    console.error('PawPick RPC failed', error?.code)
    return { error: 'service' }
  }
  return data
}
