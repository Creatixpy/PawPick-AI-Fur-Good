// The public code snapshot omits the large copyrighted release video.
// Restore it on demand, with the same digest as the approved master.
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync } from 'node:fs'
import { link, rm, stat } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { Transform } from 'node:stream'
import { strict as assert } from 'node:assert'

const file = 'public/tour/PawPick.mp4'
const checksum = '32dab23396d39f6ecadea4745ef4da0b9ec1a24af660f6eb652c5030b03601b7'
const size = 73211233

async function verify(path) {
  assert.equal(
    (await stat(path)).size,
    size,
    'Unexpected film size. Existing files are never overwritten.',
  )
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  assert.equal(hash.digest('hex'), checksum, 'The film does not match the approved master.')
}

if (!existsSync(file)) {
  const input = process.argv[2]
  let stream
  if (input) stream = createReadStream(input)
  else {
    const response = await fetch('https://pawpick.qzz.io/tour/PawPick.mp4', {
      redirect: 'error',
      signal: AbortSignal.timeout(180_000),
    })
    assert(response.ok && response.body, 'Film unavailable. Supply the approved local MP4 instead.')
    stream = response.body
  }
  const pending = file + '.' + randomUUID() + '.part'
  let bytes = 0
  try {
    await pipeline(
      stream,
      new Transform({
        transform(chunk, _encoding, next) {
          bytes += chunk.length
          next(bytes > size ? new Error('Film exceeds expected size') : null, chunk)
        },
      }),
      createWriteStream(pending, { flags: 'wx' }),
    )
    await verify(pending)
    await link(pending, file)
  } finally {
    await rm(pending, { force: true })
  }
}
await verify(file)
console.log('PawPick 1080p60 · verified', checksum)
