// Exercise the real browser module on every possible tag vector. A local
// import map replaces the Next bundler. Nothing in this page reaches a server.
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import assert from 'node:assert/strict'

const source = (file) => readFileSync(file, 'utf8')
const coefficients = source('public/models/model.json')
const { weights, bias } = JSON.parse(coefficients)
const vectors = Array.from({ length: 1 << weights.length }, (_, v) =>
  weights.map((_, i) => (v >> i) & 1),
)
assert.equal(vectors.length, 4096)
const reference = vectors.map((row) =>
  Math.min(
    100,
    Math.max(
      1,
      row.reduce((v, bit, i) => v + weights[i] * bit, bias),
    ),
  ),
)
const files = new Map([
  ['/infer', stripTypeScriptTypes(source('src/lib/infer.ts'))],
  ['/model', stripTypeScriptTypes(source('src/lib/model.ts'))],
  ['/public/models/model.json', 'export default ' + coefficients],
  ['/ort', source('node_modules/onnxruntime-web/dist/ort.wasm.bundle.min.mjs')],
])
const browser = await chromium.launch({ executablePath: process.env.PAWPICK_CHROMIUM })
try {
  for (const block of [false, true]) {
    const page = await browser.newPage()
    let wasm = false
    await page.route('**/*', (route) => {
      const path = new URL(route.request().url()).pathname
      if (path === '/')
        return route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><script type="importmap">{"imports":{"onnxruntime-web/wasm":"/ort"}}</script>',
        })
      if (files.has(path))
        return route.fulfill({ contentType: 'text/javascript', body: files.get(path) })
      if (path === '/models/cover.onnx')
        return route.fulfill({ path: 'public' + path, contentType: 'application/octet-stream' })
      if (path === '/models/ort-wasm-simd-threaded.wasm') {
        wasm = true
        if (!block) return route.fulfill({ path: 'public' + path, contentType: 'application/wasm' })
      }
      return route.abort()
    })
    await page.goto('https://pawpick.invalid/')
    const result = await page.evaluate(async (x) => (await import('/infer')).runBrowserModel(x), vectors)
    assert.equal(wasm, true)
    assert.equal(result.onnx, !block)
    assert.equal(result.values.length, vectors.length)
    const maxAbs = Math.max(...result.values.map((x, i) => Math.abs(x - reference[i])))
    assert.ok(maxAbs < 1e-5)
    console.log(
      JSON.stringify({
        chromium: browser.version(),
        onnx: result.onnx,
        combinations: vectors.length,
        maxAbs,
      }),
    )
    await page.close()
  }
} finally {
  await browser.close()
}
