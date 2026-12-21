import { cookies } from 'next/headers'
import { action } from '@/lib/validation'
import { payload, service, snapshot, command, failure, identity, present } from '@/lib/server'
import {
  cookieOptions,
  demoCookie,
  issue,
  verify,
  PUBLIC_SPACE,
  stamp,
  acceptsQuote,
  mediaOwner,
} from '@/lib/session'
import { draft } from '@/lib/draft'
export const runtime = 'nodejs'
export async function POST(req: Request) {
  const parsed = action.safeParse(await payload(req).catch(() => null))
  if (!parsed.success) return failure('invalid')
  const p = parsed.data,
    jar = await cookies()
  let who = await identity()
  if (req.headers.get('x-paw-context') !== stamp(who.w, who.u)) return failure('session', 409)
  if (p.type === 'pick' && !acceptsQuote(who.w, who.u, p, req.headers.get('x-paw-pair')))
    return failure('stale', 409)
  let token: string | undefined
  if (p.type === 'leave') {
    jar.delete(demoCookie)
    return Response.json(await snapshot(await identity(true)))
  }
  if (p.type === 'refresh') return Response.json(await snapshot(who))
  if (p.type === 'demo' && who.w === PUBLIC_SPACE) {
    token = issue(demoCookie, 86400)
    const u = verify(demoCookie, token)!
    who = { w: u, u, signed: false }
  }
  if (p.type === 'animal') {
    if (p.photos[0] === p.photos[1]) return failure('invalid')
    const samples = p.photos.filter((photo) => photo.startsWith('/pets/'))
    const uploads = p.photos
      .filter((photo) => !photo.startsWith('/pets/'))
      .map((photo) => photo.split('/').pop()!)
    if (samples.length && who.w === PUBLIC_SPACE) return failure('forbidden', 403)
    if (
      samples.some(
        (photo) => !/^\/pets\/(milo|luna|nori|kopi|biscuit|pepper|suki|toby)-[ab]\.webp$/.test(photo),
      )
    )
      return failure('invalid')
    if (samples.length && (samples.length !== 2 || samples[0].slice(0, -6) !== samples[1].slice(0, -6)))
      return failure('invalid')
    const prefix = mediaOwner(who.w, who.u) + '_'
    if (uploads.some((key) => !key.startsWith(prefix))) return failure('forbidden', 403)
    if (uploads.length) {
      const bucket = service().storage.from('rescue-photos')
      const checks = await Promise.all(uploads.map((key) => bucket.exists(who.w + '/' + key)))
      if (checks.some(({ data, error }) => error || !data)) return failure('invalid')
    }
  }
  if (p.type === 'campaign' && p.rate > p.budget) return failure('budget')
  const data = await command(req, who, p)
  if (data.error)
    return failure(
      data.error,
      (
        {
          forbidden: 403,
          blocked: 403,
          duplicate: 409,
          exhausted: 409,
          stale: 409,
          rate: 429,
          service: 503,
        } as Record<string, number>
      )[data.error] || 400,
    )
  if (token) jar.set(demoCookie, token, { ...cookieOptions, maxAge: 86400 })
  if (p.type === 'case') return Response.json(data)
  if (p.type === 'draft') return Response.json(await draft(data.facts, p.lang, who.w === PUBLIC_SPACE))
  return Response.json(present(data, who.w, who.u))
}
