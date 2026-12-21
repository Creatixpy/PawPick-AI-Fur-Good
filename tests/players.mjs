// Optional cross-engine verification. Use a local build or an owned deployment.
// Playwright WebKit simulates a mobile viewport. It is not physical iOS hardware.
import { chromium, firefox, webkit, devices, expect } from '@playwright/test'
import assert from 'node:assert/strict'

const engines = { chromium, firefox, webkit }
const base = process.env.PAWPICK_TEST_URL || 'http://127.0.0.1:3036'
const selected = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(engines)

for (const engine of selected) {
  assert(Object.hasOwn(engines, engine))
  const browser = await engines[engine].launch(
    engine === 'chromium' ? { executablePath: process.env.PAWPICK_CHROMIUM } : {},
  )
  try {
    const options =
      engine === 'webkit' ? devices['iPhone 15'] : engine === 'chromium' ? devices['Pixel 7'] : {}
    const page = await browser.newPage({
      ...options,
      viewport: { width: 390, height: 844 },
      locale: 'en-US',
    })
    page.setDefaultTimeout(20000)
    const errors = [],
      beforePlay = []
    let requested = false
    page.on('pageerror', (e) => errors.push(e.name))
    page.on('requestfinished', (r) => {
      if (!requested && new URL(r.url()).pathname.endsWith('.mp4')) beforePlay.push(r)
    })
    const fits = async () =>
      assert((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 1)
    const response = await page.goto(base + '/walkthrough')
    assert.equal(response.status(), 200)
    const video = page.locator('video')
    const choice = page.locator('.tour-info select')
    await expect(page.locator('.transcript button')).toHaveCount(43)
    await expect(page.locator('.chapters button')).toHaveCount(13)
    await expect(page.locator('.caption-downloads a[download]')).toHaveCount(6)
    if (engine === selected[0]) {
      const links = await page
        .locator('a[download]')
        .evaluateAll((items) => items.map((a) => ({ url: a.href, name: a.download })))
      assert.equal(links.length, 7)
      for (const { url, name } of links) {
        assert.equal(new URL(url).origin, new URL(base).origin)
        assert.match(name, /^PawPick-1080p60\.(mp4|(en|pt-BR|ms)\.(vtt|srt))$/)
        const head = await page.request.head(url)
        assert.equal(head.status(), 200)
        assert.equal(head.headers()['content-disposition'], 'inline; filename="' + name + '"')
      }
      console.log('PASS the MP4 and all six subtitle downloads use the approved file names')
    }
    await expect(video).toHaveAttribute('playsinline', '')
    await expect(video).toHaveAttribute('preload', 'none')
    await fits()
    await choice.selectOption('pt-BR')
    await expect(page.locator('.transcript')).toContainText('Qual foto')
    assert.equal(await video.evaluate((v) => v.buffered.length), 0)
    // WebKit can report an empty request during preflight. No media was transferred.
    for (const request of beforePlay) assert.equal((await request.sizes()).responseBodySize, 0)
    requested = true
    await page.locator('.chapters button').nth(3).click()
    await page.waitForFunction(() => document.querySelector('video').currentTime > 40.6, null, {
      timeout: 30000,
    })
    await video.evaluate((v) => v.pause())
    await expect(page.locator('.chapters button[aria-current]')).toContainText('vote')
    const active = () =>
      video.evaluate((v) =>
        Array.from(v.textTracks)
          .filter((t) => t.mode === 'showing')
          .map((t) => [t.language, t.cues?.length, t.activeCues?.[0]?.text || '']),
      )
    for (const code of ['pt-BR', 'ms', 'en']) {
      if (code !== 'pt-BR') await choice.selectOption(code)
      await expect.poll(active, { timeout: 15000 }).toEqual([[code, 43, expect.stringMatching(/\w+/)]])
      await expect(choice).toHaveValue(code)
    }
    await choice.selectOption('off')
    await expect.poll(active).toEqual([])
    await choice.selectOption('en')
    await page.locator('.transcript summary').click()
    await page.locator('.transcript button').nth(38).click()
    await page.waitForFunction(() => document.querySelector('video').currentTime > 151.8, null, {
      timeout: 20000,
    })
    const state = await video.evaluate((v) => [
      v.currentTime,
      v.videoWidth,
      v.videoHeight,
      v.duration,
      v.error?.code ?? null,
    ])
    assert(state[0] < 158)
    assert.deepEqual(state.slice(1), [1920, 1080, 172, null])
    await fits()
    await expect(page.locator('.screening [role=alert]')).toHaveCount(0)
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      engine,
      browser.version(),
      '390px · no preloaded video bytes, three caption tracks, off, chapter and transcript seeks',
    )
  } finally {
    await browser.close()
  }
}
