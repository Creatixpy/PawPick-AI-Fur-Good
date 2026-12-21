// Public, read-only navigation probe. Results are lab observations for this
// browser and connection. They are not a field INP percentile.
import { chromium, devices } from '@playwright/test'
import assert from 'node:assert/strict'

const base = process.env.PAWPICK_TEST_URL || 'http://127.0.0.1:3036'
const b = await chromium.launch({ executablePath: process.env.PAWPICK_CHROMIUM, headless: true })
try {
  for (const mobile of [false, true]) {
    const ctx = await b.newContext(
      mobile
        ? { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } }
        : { viewport: { width: 1440, height: 960 } },
    )
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror', (err) => errors.push(err.name))
    await page.addInitScript(() => {
      const m = (window.pawMetrics = { lcp: 0, cls: 0, events: [], violations: [] })
      document.addEventListener('securitypolicyviolation', (e) =>
        m.violations.push(e.effectiveDirective),
      )
      const monitor = (type, callback, options = {}) =>
        new PerformanceObserver((list) => list.getEntries().forEach(callback)).observe({
          type,
          buffered: true,
          ...options,
        })
      monitor('largest-contentful-paint', (e) => {
        m.lcp = e.startTime
      })
      let start = 0,
        previous = 0,
        score = 0
      monitor('layout-shift', (e) => {
        if (e.hadRecentInput) return
        if (e.startTime - previous > 1000 || e.startTime - start > 5000) {
          start = e.startTime
          score = 0
        }
        score += e.value
        previous = e.startTime
        m.cls = Math.max(m.cls, score)
      })
      monitor(
        'event',
        (e) => {
          if (e.interactionId) m.events.push({ type: e.name, duration: e.duration })
        },
        { durationThreshold: 16 },
      )
    })
    const response = await page.goto(base, { waitUntil: 'load' })
    assert.equal(response.status(), 200)
    await page.waitForSelector('.photo-vote')
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.querySelectorAll('.photo-vote img')].map((i) => i.decode()))
    })
    await page.waitForTimeout(700)
    const load = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource')
      const scripts = resources.filter((r) => r.name.split('?')[0].endsWith('.js'))
      const nav = performance.getEntriesByType('navigation')[0]
      const total = (items, key) => items.reduce((a, b) => a + b[key], 0)
      return {
        ttfbMs: Math.round(nav.responseStart),
        lcpMs: Math.round(window.pawMetrics.lcp),
        cls: Number(window.pawMetrics.cls.toFixed(5)),
        jsRequests: scripts.length,
        jsDecoded: total(scripts, 'decodedBodySize'),
        jsEncoded: total(scripts, 'encodedBodySize'),
        htmlDecoded: nav.decodedBodySize,
        bodyBytes: nav.encodedBodySize + total(resources, 'encodedBodySize'),
        photos: resources
          .filter((r) => r.name.includes('/pets/'))
          .map((e) => [new URL(e.name).pathname, e.encodedBodySize]),
        models: resources.filter((r) => r.name.includes('/models/')).length,
      }
    })
    const button = (name) => page.getByRole('button', { name, exact: true })
    await button('Enlarge photo A').click()
    await page.locator('dialog[open]').waitFor()
    await page.keyboard.press('Escape')
    await button('Skip pair').click()
    await button('Language · EN').click()
    await button('Português (BR)').click()
    await page.locator('.match-tools .hint').click()
    await page.locator('dialog[open]').waitFor()
    await button('Fechar').click()
    await page.waitForTimeout(500)
    const perf = await page.evaluate(() => window.pawMetrics)
    assert.equal(errors.length, 0)
    assert.equal(perf.violations.length, 0)
    assert.equal(load.models, 0)
    assert.equal(load.photos.length, 2)
    const maxDuration = (events) => (events.length ? Math.max(...events.map((e) => e.duration)) : '<16')
    console.log(
      JSON.stringify({
        viewport: mobile ? 390 : 1440,
        ...load,
        maxEventMs: maxDuration(perf.events),
        maxKeyMs: maxDuration(perf.events.filter((e) => e.type.startsWith('key'))),
        maxPointerMs: maxDuration(perf.events.filter((e) => !e.type.startsWith('key'))),
        observations: perf.events.length,
        cspViolations: perf.violations.length,
      }),
    )
    await ctx.close()
  }
} finally {
  await b.close()
}
