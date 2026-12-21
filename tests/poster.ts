import { expect, type Page } from '@playwright/test'
import sharp from 'sharp'
import jsQR from 'jsqr'

// Inspect the saved JPEG itself. A working download anchor alone cannot
// establish which cover or which public destination the file contains.
export async function checkPoster(page: Page, destination: string, side: 'A' | 'B', reference?: string) {
  const panel = page.locator('.campaign-poster')
  await expect(panel.locator('img')).toHaveJSProperty('naturalWidth', 1080)
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    panel.getByRole('link', { name: 'Download JPG' }).click(),
  ])
  expect(file.suggestedFilename()).toBe('PawPick-cover-' + side + '.jpg')
  const path = await file.path()
  const meta = await sharp(path).metadata()
  expect([meta.format, meta.width, meta.height, meta.exif]).toEqual(['jpeg', 1080, 1350, undefined])
  const pixels = await sharp(path).ensureAlpha().raw().toBuffer()
  const code = jsQR(new Uint8ClampedArray(pixels), 1080, 1350)
  expect(code?.data).toBe(destination)

  // Compare a downscaled crop. A small margin accounts for JPEG encoding,
  // color conversion, browser resampling and the poster's rounded corners.
  const crop = await sharp(path)
    .extract({ left: 58, top: 150, width: 964, height: 749 })
    .resize(64, 50, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer()
  const aligned = await sharp(reference ?? 'public/pets/milo-' + side.toLowerCase() + '.webp')
    .resize(964, 749)
    .png()
    .toBuffer()
  const original = await sharp(aligned).resize(64, 50, { fit: 'fill' }).removeAlpha().raw().toBuffer()
  expect(crop.length).toBe(original.length)
  const mae = crop.reduce((sum, v, i) => sum + Math.abs(v - original[i]), 0) / crop.length
  expect(mae).toBeLessThan(6)
}
