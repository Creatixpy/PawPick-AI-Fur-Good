// Validates the approved master end to end without encoding a new film.
import { execFileSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import sharp from 'sharp'
import jsQR from 'jsqr'

const dir = process.argv[2] || 'public/tour'
const movie = join(dir, 'PawPick.mp4')
const hash = createHash('sha256').update(readFileSync(movie)).digest('hex')
assert.equal(hash, '32dab23396d39f6ecadea4745ef4da0b9ec1a24af660f6eb652c5030b03601b7')
assert.equal(statSync(movie).size, 73211233)
const chapters = JSON.parse(readFileSync('src/app/walkthrough/chapters.json', 'utf8'))
assert.deepEqual(
  chapters.map((c) => c[0]),
  [0, 18, 28, 40, 58, 75, 88, 100, 112, 122, 132, 142, 161],
)
assert(chapters.every((row) => row.length === 4 && row.slice(1).every(Boolean)))
const probe = JSON.parse(
  execFileSync('ffprobe', ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', movie]),
)
const [video, audio, ...subs] = probe.streams
assert.equal(Number(probe.format.duration), 172)
assert.equal(video.nb_frames, '10320')
assert.equal(video.width, 1920)
assert.equal(video.height, 1080)
assert.equal(video.avg_frame_rate, '60/1')
assert.equal(video.r_frame_rate, '60/1')
assert.equal(video.codec_name, 'h264')
assert.equal(video.pix_fmt, 'yuv420p')
assert.equal(video.field_order, 'progressive')
assert.equal(video.color_space, 'bt709')
assert.equal(video.color_transfer, 'bt709')
assert.equal(video.color_primaries, 'bt709')
assert.equal(audio.codec_name, 'aac')
assert.equal(Number(audio.sample_rate), 48000)
assert.equal(audio.channels, 2)
assert.equal(Number(video.start_time), 0)
assert.equal(Number(audio.start_time), 0)
assert.deepEqual(
  subs.map((s) => s.tags.language),
  ['eng', 'por', 'msa'],
)
assert(subs.every((s) => s.codec_name === 'mov_text'))
const run = (args) =>
  execFileSync('ffmpeg', ['-v', 'error', '-xerror', ...args], { maxBuffer: 16 * 1024 * 1024 })
const samples = run(['-i', movie, '-vn', '-ar', '16000', '-ac', '1', '-f', 's16le', '-'])
const ms = (stamp) => {
  const [h, m, s, n] = stamp.split(/[:,]/).map(Number)
  return ((h * 60 + m) * 60 + s) * 1000 + n
}
let baseline
for (const [index, lang] of ['en', 'pt-BR', 'ms'].entries()) {
  const srt = readFileSync(join(dir, lang + '.srt'), 'utf8')
  const vtt = readFileSync(join(dir, lang + '.vtt'), 'utf8')
  assert.equal(vtt, 'WEBVTT\n\n' + srt.replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, '$1.$2'))
  const embedded = run(['-i', movie, '-map', '0:s:' + index, '-f', 'srt', '-']).toString('utf8')
  assert.equal(embedded.trim().replaceAll('\r', ''), srt.trim().replaceAll('\r', ''))
  const blocks = srt.trim().split(/\r?\n\r?\n/)
  assert.equal(blocks.length, 43)
  let previous = 0
  const timeline = blocks.map((block, i) => {
    const [id, range, ...lines] = block.split(/\r?\n/)
    assert.equal(id, String(i + 1))
    const [from, until] = range.split(' --> ').map(ms)
    assert(from >= previous && until > from && until <= 172000)
    previous = until
    assert(lines.length > 0 && lines.length <= 2 && lines.every((x) => x.length <= 42))
    assert((lines.join(' ').length * 1000) / (until - from) <= 18.1)
    let sum = 0
    for (let j = from * 16; j < until * 16; j++) sum += (samples.readInt16LE(j * 2) / 32768) ** 2
    assert(Math.sqrt(sum / ((until - from) * 16)) > 0.003, 'Silent cue ' + id)
    return range
  })
  if (baseline) assert.deepEqual(timeline, baseline)
  baseline = timeline
}
console.log(
  'PASS: approved SHA-256, 1080p60 Rec.709, stereo AAC, 13 chapters, 129 spoken captions aligned across SRT, WebVTT and MP4',
)
const frame = run([
  '-ss',
  '85',
  '-i',
  movie,
  '-frames:v',
  '1',
  '-threads',
  '1',
  '-f',
  'image2pipe',
  '-vcodec',
  'png',
  '-',
])
for (const width of [1920, 640]) {
  const { data, info } = await sharp(frame)
    .resize(width)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const code = jsQR(new Uint8ClampedArray(data), info.width, info.height)
  assert.equal(code?.data, 'https://pawpick.qzz.io/campaigns/milo')
}
console.log('PASS: Milo campaign QR decodes in full HD and at 640 px')
run(['-i', movie, '-map', '0:v', '-map', '0:a', '-f', 'null', '-'])
console.log('PASS: complete H.264 and AAC decode')
