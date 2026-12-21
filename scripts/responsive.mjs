// Visit public screens without submitting actions or reserving a demo space.
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
const base = process.env.PAWPICK_TEST_URL || 'http://127.0.0.1:3036'
import { checkTarget } from './check-target.mjs'
checkTarget(base)
const browser = await chromium.launch({ executablePath: process.env.PAWPICK_CHROMIUM })
const widths = [320, 360, 390, 412, 640, 768, 820, 920, 1024, 1040, 1060, 1199, 1280, 1440, 1920]
const routes = [
  '/',
  '/campaigns',
  '/campaigns/milo',
  '/shelters/haven',
  '/report',
  '/impact',
  '/leaderboard',
  '/register',
  '/walkthrough',
]
const failures = []
let checks = 0
try {
  for (const locale of ['en', 'pt', 'ms']) {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()
    await context.addCookies([{ name: 'paw_lang', value: locale, url: base }])
    page.on('pageerror', (e) => failures.push([locale, e.name]))
    for (const path of routes) {
      const response = await page.goto(base + path)
      assert.equal(response.status(), 200)
      await page.locator('main:not(.splash) h1').waitFor()
      await page.evaluate(() => document.fonts.ready)
      assert.equal(await page.locator('html').getAttribute('lang'), locale === 'pt' ? 'pt-BR' : locale)
      for (const width of widths) {
        await page.setViewportSize({ width, height: width <= 360 ? 640 : 900 })
        const over = await page.evaluate(async () => {
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
          const doc = document.documentElement,
            w = doc.clientWidth
          const problems = []
          if (doc.scrollWidth > w + 1) problems.push('document')
          const visible = (el) => el.getBoundingClientRect().width > 0
          const elements = document.querySelectorAll(
            'header button,header select,header a,main button,main a,h1, main .numbers, .hero',
          )
          for (const el of elements) {
            if (!visible(el)) continue
            const box = el.getBoundingClientRect()
            if (box.left < -1 || box.right > w + 1) problems.push(el.className || el.tagName)
          }
          const badge = document.querySelector('.versus')
          if (badge && badge.scrollWidth > badge.clientWidth + 1) problems.push('or badge')
          return [...new Set(problems)]
        })
        if (over.length) failures.push([locale, path, width, ...over])
        checks++
      }
    }
    await context.close()
  }
  console.log(checks, 'viewport checks across', routes.length, 'routes and 3 languages.')
  if (failures.length) console.log(failures.slice(0, 20))
  assert.equal(failures.length, 0, 'Review the viewport failures above.')
} finally {
  await browser.close()
}
