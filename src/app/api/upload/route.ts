import sharp from 'sharp'
import { limitedBody } from '@/lib/requests'
import { maxPhotoBytes } from '@/lib/photos'
import { command, failure, identity, service, source } from '@/lib/server'
import { createHash } from 'node:crypto'
import { stamp, mediaOwner } from '@/lib/session'
export const runtime = 'nodejs'
export async function POST(req: Request) {
  try {
    source(req)
  } catch {
    return failure('forbidden', 403)
  }
  const size = Number(req.headers.get('content-length'))
  if (
    !Number.isSafeInteger(size) ||
    size <= 0 ||
    size > maxPhotoBytes ||
    !['image/jpeg', 'image/png', 'image/webp'].includes(req.headers.get('content-type') || '')
  )
    return failure('photo')
  const who = await identity()
  if (req.headers.get('x-paw-context') !== stamp(who.w, who.u)) return failure('session', 409)
  const permit = await command(req, who, { type: 'upload' })
  if (!permit.authorized)
    return failure(permit.error || 'forbidden', permit.error === 'rate' ? 429 : 403)
  try {
    const bytes = await limitedBody(req, maxPhotoBytes)
    const image = sharp(bytes, { limitInputPixels: 16e6, failOn: 'warning' })
    const m = await image.metadata()
    if (
      !['jpeg', 'webp', 'png'].includes(m.format) ||
      'image/' + m.format !== req.headers.get('content-type') ||
      Math.min(m.width, m.height) < 240 ||
      (m.pages || 1) > 1
    )
      return failure('photo')
    const out = await image
      .rotate()
      .resize(980, 784, { fit: 'cover', position: 'attention' })
      .webp({ quality: 78 })
      .toBuffer()
    if (out.length > 300000) return failure('photo')
    const key = mediaOwner(who.w, who.u) + '_' + createHash('sha256').update(out).digest('hex') + '.webp'
    const { error } = await service()
      .storage.from('rescue-photos')
      .upload(who.w + '/' + key, out, { contentType: 'image/webp', upsert: false })
    if (
      error &&
      !(
        await service()
          .storage.from('rescue-photos')
          .exists(who.w + '/' + key)
      ).data
    )
      return failure('storage', 503)
    return Response.json({ url: '/api/media/' + key })
  } catch {
    return failure('photo')
  }
}
