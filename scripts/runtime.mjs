import { copyFileSync, mkdirSync, readdirSync } from 'node:fs'
import sharp from 'sharp'

// Everything here is generated at build time. No on-demand transformations,
// third-party CDNs, or public URLs for private Storage files.
const file = 'ort-wasm-simd-threaded.wasm'
copyFileSync('node_modules/onnxruntime-web/dist/' + file, 'public/models/' + file)
const dir = 'public/pets'
mkdirSync(dir + '/sizes', { recursive: true })
for (const name of readdirSync(dir).filter((f) => /^[a-z]+-[ab]\.webp$/.test(f))) {
  const image = sharp(dir + '/' + name)
  await Promise.all(
    [160, 560, 760].map((width) =>
      image
        .clone()
        .resize(width)
        .webp({ quality: width === 160 ? 76 : 84 })
        .toFile(dir + '/sizes/' + width + '-' + name),
    ),
  )
}
