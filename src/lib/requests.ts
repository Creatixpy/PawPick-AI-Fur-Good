// Only accept browser POSTs from the serving origin. Match the serialized
// origin, including scheme and port, before using it for an Auth callback.
export function source(req: Request, hosted = Boolean(process.env.VERCEL)) {
  const origin = req.headers.get('origin')
  if (!origin || req.headers.get('sec-fetch-site') === 'cross-site') throw new Error('Invalid origin')
  const url = new URL(origin)
  if (
    url.origin !== origin ||
    url.host !== req.headers.get('host') ||
    (url.protocol !== 'https:' && (hosted || url.protocol !== 'http:'))
  )
    throw new Error('Invalid origin')
  return url.origin
}

// Enforce limits on actual bytes, even without a Content-Length header.
// Cancel before buffering the rest of a large or misdeclared stream.
export async function limitedBody(req: Request, maxBytes: number) {
  const claimed = req.headers.get('content-length')
  if (claimed !== null && (!/^\d+$/.test(claimed) || Number(claimed) > maxBytes))
    throw new Error('Invalid length')
  const reader = req.body?.getReader()
  if (!reader) throw new Error('Missing body')
  const parts: Uint8Array[] = []
  let bytes = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBytes) {
        await reader.cancel()
        throw new Error('Too large')
      }
      parts.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  if (claimed !== null && Number(claimed) !== bytes) throw new Error('Invalid length')
  return Buffer.concat(parts, bytes)
}

export async function payload(req: Request) {
  source(req)
  const type = req.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase()
  if (type !== 'application/json') throw new Error('Invalid format')
  const bytes = await limitedBody(req, 12000)
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
}
