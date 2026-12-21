// Capture real evaluation evidence from the public UI and a private, new demo.
// Does not vote on the shared community. Do not run on an unrelated URL.
import { chromium, devices, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { join } from 'node:path'

const base = process.env.PAWPICK_TEST_URL || 'http://127.0.0.1:3036'
import { checkTarget } from './check-target.mjs'
checkTarget(base)
const output = process.env.PAWPICK_SCREENSHOTS || 'docs/screenshots'
await mkdir(output, { recursive: true })
const b = await chromium.launch({ executablePath: process.env.PAWPICK_CHROMIUM })
const wait = expect.configure({ timeout: 20000 })
async function capture(mobile) {
  const prefix = mobile ? 'mobile-' : ''
  const ctx = await b.newContext(
    mobile
      ? { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } }
      : { viewport: { width: 1440, height: 960 } },
  )
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.name))
  await p.addInitScript(() => {
    window.faults = []
    document.addEventListener('securitypolicyviolation', (e) => window.faults.push(e.effectiveDirective))
  })
  p.setDefaultTimeout(20000)
  const btn = (name) => p.getByRole('button', { name, exact: true })
  const dialog = p.locator('dialog[open]')
  const nav = async (name, target) => {
    if (mobile) await btn('Menu').click()
    await p.locator('nav').getByRole('link', { name, exact: true }).click()
    await p.waitForURL(base + target)
  }
  const role = async (name) => {
    if (await btn('Explore demo').first().isVisible()) await btn('Explore demo').first().click()
    else await btn('Switch role').first().click()
    await dialog.locator('.choices b').getByText(name, { exact: true }).click()
    await wait(dialog).toHaveCount(0)
    await wait(p.locator('.demo-bar').first()).toContainText(name)
  }
  const shot = async (name, fullPage = true) => {
    await p.mouse.move(0, 0)
    await p.evaluate(async () => {
      await document.fonts.ready
      const images = [...document.images].filter((i) => i.getBoundingClientRect().width > 0)
      await Promise.all(images.map((i) => i.decode()))
    })
    await p.waitForTimeout(420)
    const stats = await p.evaluate(() => ({
      page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      dialog: [...document.querySelectorAll('dialog[open]')].map((d) => d.scrollWidth - d.clientWidth),
      csp: window.faults,
    }))
    assert(stats.page <= 1 && stats.dialog.every((w) => w <= 1), 'Overflow in ' + prefix + name)
    assert(!stats.csp.length && !errors.length, 'Browser error in ' + prefix + name)
    await p.screenshot({
      path: join(output, prefix + name + '.png'),
      fullPage,
      scale: 'css',
      animations: 'disabled',
    })
    console.log('Saved', prefix + name)
  }
  try {
    await p.goto(base + '/walkthrough')
    await wait(p.locator('video')).toBeVisible()
    await p.waitForLoadState('networkidle')
    // The native preload=none control briefly animates over the poster.
    await p.waitForTimeout(1500)
    await shot('walkthrough')
    if (process.argv.includes('--tour')) return
    await p.goto(base)
    await wait(p.locator('.photo-vote')).toHaveCount(2)
    await shot('home')
    if (mobile) {
      await btn('Language · EN').click()
      await btn('Português (BR)').click()
      await shot('pt')
      await btn('Idioma · PT').click()
      await btn('Bahasa Melayu').click()
      await shot('ms')
      await btn('Bahasa · MS').click()
      await btn('English').click()
    }
    await btn('Explore demo').first().click()
    await wait(dialog).toBeVisible()
    await shot('demo', false)
    await dialog.locator('.choices b').getByText('Supporter', { exact: true }).click()
    await wait(p.locator('.demo-bar')).toContainText('Supporter')
    await wait(p.locator('h1')).toContainText('Milo')
    await p
      .locator('.photo-vote')
      .filter({ has: p.locator('img[src="/pets/milo-b.webp"]') })
      .click()
    await wait(p.locator('h1')).toContainText('RM 0.10')
    await shot('receipt')
    await btn('Next pair').click()
    await wait(p.locator('h1')).not.toContainText('Milo')
    await nav('Campaigns', '/campaigns')
    await wait(p.locator('.campaign-card')).toHaveCount(8)
    if (!mobile) await shot('campaigns')
    await p.locator('.campaign-card').first().click()
    await wait(p.locator('.detail h1')).toContainText('Milo')
    await shot('profile')
    await btn('Donate').click()
    await btn('Monthly').click()
    await shot('donate', false)
    await btn('Simulate RM 25 monthly').click()
    await wait(dialog).toContainText('Thank you!')
    await dialog.locator('a').click()
    await wait(p.locator('.numbers')).toContainText('RM 25.00')
    await shot('impact')
    await role('Shelter')
    await wait(p.locator('h1')).toContainText('Happy Tails')
    await wait(btn('Photo insights').first()).toBeVisible()
    await shot('shelter')
    await btn('Photo insights').first().click()
    await btn('Analyze composition on device').click()
    await wait(dialog).toContainText('ONNX Runtime Web', { timeout: 45000 })
    await wait(dialog).toContainText('37.99')
    await dialog.evaluate((d) => (d.scrollTop = 0))
    await wait(dialog).toContainText('Your demo pick · B')
    await shot('insights', false)
    const scenario = dialog.locator('.what-if:not(.method) summary')
    await scenario.click()
    const range = dialog.locator('input[type=range]')
    await dialog.locator('.scenario select').selectOption('9')
    await range.fill('3')
    await wait(dialog.locator('.scenario')).toContainText('Keep comparing · A 3 / B 7')
    await range.evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await shot('wait', false)
    await range.fill('2')
    await range.evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await wait(dialog.locator('.scenario')).toContainText('Test cover B')
    await shot('scenario', false)
    await scenario.click()
    await btn('Use cover B').click()
    await wait(dialog).toContainText('Cover updated')
    await btn('Create poster').click()
    const poster = dialog.locator('.campaign-poster')
    await wait(poster).toBeVisible()
    await poster.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    if (!mobile) {
      await dialog.evaluate((d) => (d.scrollTop = 0))
      const download = p.waitForEvent('download')
      await poster.getByRole('link', { name: 'Download JPG' }).click()
      await (await download).saveAs(join(output, 'milo-poster.jpg'))
    }
    await shot('poster', false)
    await dialog.getByRole('link', { name: 'View campaign' }).click()
    await wait(p.locator('.gallery>button>img')).toHaveAttribute('src', '/pets/milo-b.webp')
    await shot('cover-applied')
    await role('Sponsor')
    await wait(p.locator('article').first()).toBeVisible()
    await wait(p.locator('.numbers')).toContainText('RM 0.10')
    await shot('sponsor')
    await btn('New campaign').click()
    await wait(dialog).toBeVisible()
    if (!mobile) await shot('budget', false)
    await btn('Close').click()
    await role('Administrator')
    await btn('Safety').click()
    await wait(btn('Block')).toBeVisible()
    await shot('safety')
    await btn('Inspect').click()
    await wait(dialog).toContainText('Activity review')
    await shot('review', false)
    await btn('Back to safety').click()
    await btn('Block').click()
    await btn('Unblock').click()
    await btn('Organizations').click()
    await wait(btn('Verify')).toBeVisible()
    await shot('organizations')
    await p.locator('footer').getByRole('link', { name: 'Transparency' }).click()
    await wait(p.locator('h1')).toHaveText('Funding report')
    if (mobile) await p.locator('.ledger-fold summary').first().click()
    await shot('report')
    await p.locator('.projection summary').click()
    await p.locator('.projection').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await wait(p.locator('.projection h3')).toContainText('RM 900')
    await shot('projection', false)
    await btn('Exit demo').click()
    await wait(p.locator('.demo-bar')).toHaveCount(0)
    assert.equal(errors.length, 0)
  } finally {
    await ctx.close()
  }
}
try {
  if (!process.argv.includes('--mobile')) await capture(false)
  if (!process.argv.includes('--desktop')) await capture(true)
} finally {
  await b.close()
}
