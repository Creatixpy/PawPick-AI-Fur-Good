// Exercise the fallback with a deliberately unavailable database client.
// Local only. The subprocess is disposable and never receives a usable service credential.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

const site = 'http://127.0.0.1:3038'
for (const lang of ['en', 'pt-BR', 'ms']) {
  const srt = readFileSync('public/tour/' + lang + '.srt', 'utf8')
  const vtt = readFileSync('public/tour/' + lang + '.vtt', 'utf8')
  assert.equal('WEBVTT\n\n' + srt.replace(/(\d\d:\d\d:\d\d),(\d{3})/g, '$1.$2'), vtt)
  const times = [...srt.matchAll(/^(00:\d\d:\d\d,\d{3}) --> (00:\d\d:\d\d,\d{3})$/gm)]
  assert.equal(times.length, 43)
  let previous = '00:00:00,000'
  for (const [, start, end] of times) {
    assert(start >= previous && end > start)
    previous = end
  }
  assert.equal(previous, '00:02:50,200')
}
console.log('PASS: three complete, synchronized SRT and WebVTT tracks')
const child = spawn(
  process.execPath,
  ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3038'],
  {
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      NEXT_TELEMETRY_DISABLED: '1',
      SUPABASE_SECRET_KEY: '',
      GROQ_API_KEY: '',
      PAWPICK_SESSION_KEY: randomUUID(),
    },
    stdio: ['ignore', 'pipe', 'ignore'],
  },
)
let browser
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Local fallback test server timed out')), 20000)
    child.once('exit', () => {
      clearTimeout(timer)
      reject(new Error('Could not start standalone PawPick on port 3038'))
    })
    child.stdout.on('data', (b) => {
      if (b.toString().includes('Ready in')) {
        clearTimeout(timer)
        resolve()
      }
    })
  })
  browser = await chromium.launch({ executablePath: process.env.PAWPICK_CHROMIUM })
  for (const width of [1440, 390]) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 } })
    const p = await ctx.newPage()
    await ctx.addCookies([{ name: 'paw_lang', value: 'pt', url: site }])
    await p.goto(site)
    await expect(p.locator('h1')).toHaveText('Vamos reconectar.')
    await expect(p.locator('.photo-vote')).toHaveCount(0)
    const results = await new AxeBuilder({ page: p }).analyze()
    assert.deepEqual(
      results.violations.map((v) => v.id),
      [],
    )
    const refresh = p.waitForRequest((r) => r.headers()['rsc'] === '1')
    await p.getByRole('button', { name: 'Tentar de novo' }).click()
    await refresh
    await p.getByRole('link', { name: /Assistir à demo/ }).click()
    await expect(p.locator('h1')).toHaveText('Acompanhe uma escolha')
    await p.locator('.chapters button').first().click()
    await expect
      .poll(() => p.locator('video').evaluate((v) => v.currentTime), { timeout: 10000 })
      .toBeGreaterThan(0)
    await ctx.close()
    console.log('PASS: error state, axe, retry, local playback without a service key at', width, 'px')
  }
} finally {
  child.kill('SIGTERM')
  await browser?.close()
}
