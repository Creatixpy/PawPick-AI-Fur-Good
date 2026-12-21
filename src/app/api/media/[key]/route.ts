import { mediaOwner } from '@/lib/session'
import { identity, service } from '@/lib/server'
export async function GET(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params
  const denied = () => new Response(null, { status: 404 })
  if (!/^[a-zA-Z0-9_-]{24}_[a-f0-9]{64}\.webp$/.test(key)) return denied()
  const { w, u } = await identity()
  const db = service()
  if (!key.startsWith(mediaOwner(w, u) + '_')) {
    // Check the exact object in this space without fetching an account
    // snapshot or processing due simulations on a media request.
    const { data: allowed, error } = await db.rpc('paw_can_view_media', { w, u, object_key: key })
    if (error || allowed !== true) return denied()
  }
  const { data, error } = await db.storage.from('rescue-photos').download(w + '/' + key)
  if (error || !data) return denied()
  return new Response(data, {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
