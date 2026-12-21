import { encode } from 'uqr'
import { type Lang, type Pet, money } from './types'
import { translator } from './i18n'

async function photo(path: string) {
  const url = new URL(path, location.origin)
  if (url.origin !== location.origin) throw new Error('Local artwork only')
  const image = new Image()
  image.src = url.href
  await image.decode()
  return image
}

type Artwork = {
  pet: Pick<Pet, 'photos' | 'name' | 'goal' | 'cover'>
  organization: string
  need: string
  destination: string
  lang: Lang
}

// The browser renders an explicit, simulated campaign poster from the
// currently displayed profile. No third-party QR, image or font requests.
export async function drawPoster({ pet, organization, need, destination, lang }: Artwork) {
  const t = translator(lang)
  const css = getComputedStyle(document.documentElement)
  const sans = css.getPropertyValue('--dm-sans').trim() || 'sans-serif'
  const display = css.getPropertyValue('--fraunces').trim() || 'serif'
  // Ask for the primary next/font family only. Its optional system fallback
  // (e.g. local Arial) may not be installed on the device.
  const loadFont = (spec: string) => document.fonts.load(spec.split(',')[0]).catch(() => [])
  const [cover, icon] = await Promise.all([
    photo(pet.photos[pet.cover]),
    photo('/icon.svg'),
    loadFont('italic 550 100px ' + display),
    loadFont('700 40px ' + sans),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('Canvas unavailable')
  const g = context
  const green = '#103e31',
    leaf = '#166345',
    paper = '#fcfaf3',
    gold = '#ffca58'
  g.imageSmoothingQuality = 'high'
  function block(x: number, y: number, w: number, h: number, r: number, fill: string) {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fillStyle = fill
    g.fill()
  }
  function label(
    value: string,
    x: number,
    y: number,
    width: number,
    size: number,
    weight: number,
    color: string,
    italic = false,
  ) {
    const text = value.replace(/\s+/g, ' ').trim()
    const font = (px: number) =>
      (italic ? 'italic ' : '') + weight + ' ' + px + 'px ' + (italic ? display : sans)
    g.font = font(size)
    const measured = g.measureText(text).width
    if (measured > width)
      g.font = font(Math.floor(Math.max(Math.min(size, 30), (size * width) / measured)))
    const short = Array.from(text)
    while (short.length > 1 && g.measureText(short.join('') + '…').width > width) short.pop()
    g.fillStyle = color
    g.fillText(g.measureText(text).width <= width ? text : short.join('') + '…', x, y, width)
  }

  block(0, 0, 1080, 1350, 0, paper)
  g.drawImage(icon, 58, 39, 76, 76)
  label('PawPick', 152, 98, 320, 62, 875, green)
  const badge = t('Simulated campaign', 'Campanha simulada', 'Kempen simulasi')
  g.font = '720 32px ' + sans
  const badgeWidth = Math.ceil(g.measureText(badge).width) + 60
  block(1022 - badgeWidth, 43, badgeWidth, 68, 36, '#ffebbc')
  label(badge, 1052 - badgeWidth, 88, badgeWidth - 60, 32, 720, green)

  // Center-crop without stretching. Leave the face and both bottom corners unobstructed.
  const w = 964,
    h = 749
  g.save()
  g.beginPath()
  g.roundRect(58, 150, w, h, 48)
  g.clip()
  const scale = Math.max(w / cover.naturalWidth, h / cover.naturalHeight)
  const sw = w / scale,
    sh = h / scale
  g.drawImage(
    cover,
    (cover.naturalWidth - sw) / 2,
    (cover.naturalHeight - sh) / 2,
    sw,
    sh,
    58,
    150,
    w,
    h,
  )
  g.restore()

  label(organization, 62, 971, 655, 36, 700, leaf)
  label(pet.name, 58, 1084, 650, 104, 550, green, true)
  label(need, 62, 1148, 650, 42, 620, green)
  label(t('Goal', 'Meta', 'Sasaran') + ' · ' + money(pet.goal), 62, 1204, 645, 34, 560, leaf)
  block(0, 1248, 1080, 102, 0, green)
  label(
    destination === '/'
      ? t('Scan to try PawPick', 'Leia o QR para testar o PawPick', 'Imbas untuk cuba PawPick')
      : t('Scan to see the campaign', 'Leia o QR para ver a campanha', 'Imbas untuk melihat kempen'),
    60,
    1314,
    890,
    44,
    650,
    paper,
  )
  g.strokeStyle = gold
  g.lineWidth = 7
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.stroke(new Path2D('M952 1315 Q995 1320 995 1277 M975 1291 L995 1273 L1012 1294'))

  const qr = encode(new URL(destination, location.origin).href, { ecc: 'M', border: 4 })
  const cell = Math.floor(268 / qr.size),
    offset = Math.floor((268 - cell * qr.size) / 2)
  block(751, 945, 270, 270, 24, '#fff')
  g.fillStyle = green
  qr.data.forEach((row, y) =>
    row.forEach((black, x) => {
      if (black) g.fillRect(752 + offset + x * cell, 946 + offset + y * cell, cell, cell)
    }),
  )
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not export poster'))),
      'image/jpeg',
      0.94,
    ),
  )
}
