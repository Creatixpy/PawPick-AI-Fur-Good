import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
export const PUBLIC_SPACE = '00000000-0000-0000-0000-000000000000'
export const guestCookie = 'paw_guest',
  demoCookie = 'paw_demo'
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
}
export const lifetime = 60 * 60 * 24 * 90
export function digest(value: string) {
  const key = process.env.PAWPICK_SESSION_KEY
  if (!key || key.length < 32) throw new Error('Missing session configuration')
  return createHmac('sha256', key).update(value).digest('base64url')
}
export function issue(scope: string, ttl = lifetime) {
  const token = randomUUID() + '.' + (Math.floor(Date.now() / 1000) + ttl)
  return token + '.' + digest(scope + ':' + token)
}
export function verify(scope: string, raw?: string) {
  if (!raw || raw.length > 110) return null
  const parts = raw.split('.')
  if (parts.length !== 3) return null
  const [id, exp, sig] = parts
  if (!/^[a-f0-9-]{36}$/.test(id) || !/^\d{10}$/.test(exp) || Number(exp) <= Date.now() / 1000)
    return null
  const mac = Buffer.from(digest(scope + ':' + id + '.' + exp)),
    provided = Buffer.from(sig)
  return mac.length === provided.length && timingSafeEqual(mac, provided) ? id : null
}
export function stamp(w: string, u: string) {
  return digest('context:' + w + ':' + u)
}
export function mediaOwner(w: string, u: string) {
  return digest('owner:' + w + ':' + u).slice(0, 24)
}
export function quote(
  w: string,
  u: string,
  animal: string,
  revision: number,
  id: string,
  rate: number,
  at = Date.now(),
) {
  const payload = JSON.stringify([w, u, animal, revision, id, rate, at])
  return at + '.' + digest('pick:' + payload)
}
export function acceptsQuote(
  w: string,
  u: string,
  p: { animal: string; revision: number; id: string; quote: number },
  ticket: string | null,
) {
  if (!ticket) return false
  const at = Number(ticket.split('.')[0])
  const age = Date.now() - at
  if (!Number.isSafeInteger(at) || age < 0 || age > 7200000) return false
  const wanted = quote(w, u, p.animal, p.revision, p.id, p.quote, at)
  return wanted === ticket
}
