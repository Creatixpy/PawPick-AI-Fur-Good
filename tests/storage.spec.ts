import { test, expect } from '@playwright/test'
import { readFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { checkPoster } from './poster'
import { accessible, btn as button, role, width } from './ui'
import sharp from 'sharp'

test('Pippa · private uploads, moderation, last funded pick, gift, trial, poster and receipts', async ({
  page: p,
  browser,
  baseURL,
}, info) => {
  test.setTimeout(200_000)
  const capture = async (key: string) => {
    const dir = process.env.PAWPICK_EVIDENCE_DIR
    if (!dir) return
    await mkdir(dir, { recursive: true })
    await p.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(Array.from(document.images, (img) => img.decode().catch(() => {})))
    })
    await p.screenshot({
      path: join(dir, info.project.name + '-pippa-' + key + '.png'),
      animations: 'disabled',
      scale: 'css',
    })
  }
  await p.goto('/')
  await expect(p.locator('.pick-page h1')).toBeVisible()
  await button(p, 'Explore demo').click()
  const start = p.waitForRequest((r) => r.url().endsWith('/api/paw') && r.method() === 'POST')
  await p.locator('dialog .choices b').getByText('Shelter', { exact: true }).click()
  const oldContext = (await start).headers()['x-paw-context']
  // Block the runtime in the browser only. The JS fallback must evaluate the
  // same inputs, expose its engine, and keep the minimum evidence threshold.
  let blocked = false
  await p.route('**/models/*.wasm', (route) => {
    blocked = true
    return route.abort()
  })
  await button(p, 'Photo insights').first().click()
  await button(p, 'Analyze composition on device').click()
  await expect(p.locator('dialog')).toContainText('JavaScript · Local inference')
  expect(blocked).toBe(true)
  await expect(p.locator('dialog')).toContainText('37.99')
  await expect(p.locator('dialog')).toContainText('37.91')
  await expect(p.locator('dialog')).toContainText('Keep testing both covers')
  await button(p, 'Close').click()
  await button(p, 'Add animal').click()
  const popup = p.locator('dialog')
  const files = popup.locator('input[type=file]')
  await expect(files).toHaveCount(2)
  const oldSession = await p.request.post('/api/paw', {
    headers: { origin: baseURL!, 'x-paw-context': oldContext },
    data: { type: 'refresh' },
  })
  expect(oldSession.status()).toBe(409)
  const active = p.waitForRequest((r) => r.url().endsWith('/api/upload'))
  await files.first().setInputFiles({
    name: 'plain.webp',
    mimeType: 'image/webp',
    buffer: Buffer.from('invalid photo input'),
  })
  await expect(popup.getByRole('alert')).toContainText('JPG')
  const context = (await active).headers()['x-paw-context']
  const sample = popup.getByLabel('Or try a sample pair')
  await sample.selectOption('milo')
  await expect(popup.locator('img')).toHaveCount(2)
  const sessionHeaders = { origin: baseURL!, 'x-paw-context': context }
  for (const [i, side] of ['a', 'b'].entries()) {
    await files.nth(i).setInputFiles('tests/fixtures/pippa-' + side + '.webp')
    await expect(popup.locator('img')).toHaveCount(i + 1)
    await expect(sample).toHaveValue('')
    await expect(popup.locator('details').nth(i)).toContainText('Photo tags (0)')
    await expect(popup.locator('img').nth(i)).toHaveJSProperty('complete', true)
    await expect(popup.locator('img').nth(i)).toHaveJSProperty('naturalWidth', 980)
  }
  const photos = await popup
    .locator('img')
    .evaluateAll((imgs) => imgs.map((img) => img.getAttribute('src')!))
  expect(new Set(photos).size).toBe(2)
  const photo = await p.request.get(photos[0])
  expect(photo.status()).toBe(200)
  expect(photo.headers()['cache-control']).toContain('no-store')
  expect(photo.headers()['content-type']).toBe('image/webp')
  const raw = await photo.body(),
    meta = await sharp(raw).metadata()
  expect(raw.length).toBeLessThanOrEqual(300000)
  expect(meta.exif).toBeUndefined()
  expect(meta.format).toBe('webp')
  const guest = await browser.newContext({ baseURL })
  try {
    const other = await guest.request.get(photos[0])
    expect(other.status()).toBe(404)
    const stale = await guest.request.post('/api/paw', {
      headers: sessionHeaders,
      data: { type: 'refresh' },
    })
    expect(stale.status()).toBe(409)
    await popup.getByLabel('Name', { exact: true }).fill('Pippa')
    await popup.getByLabel('Species').selectOption('cat')
    await popup.getByLabel('Age in months').fill('5')
    await popup.getByLabel('Goal (RM)').fill('125')
    await popup.getByLabel('Fundraising title').fill('Meals for Pippa')
    await popup
      .getByLabel('Verified story')
      .fill(
        'Pippa chases a yellow felt ball and naps beside the window. Happy Tails Haven is raising funds for kitten food.',
      )
    await popup.locator('details').first().locator('summary').click()
    await popup.getByLabel('Eyes', { exact: true }).first().check()
    await accessible(p)
    await button(p, 'Send for review').click()
    await expect(p.locator('.pet-line').filter({ hasText: 'Pippa' })).toContainText('Pending review')
    const state = await (
      await p.request.post('/api/paw', { headers: sessionHeaders, data: { type: 'refresh' } })
    ).json()
    const pending = state.animals.find((a: { name: string }) => a.name === 'Pippa')
    expect(!!pending).toBe(true)
    expect(pending.tags[0][1]).toBe(1)
    const forbidden = await p.request.post('/api/paw', {
      headers: sessionHeaders,
      data: { type: 'moderate', id: pending.id, version: pending.edit_version, status: 'live' },
    })
    expect(forbidden.status()).toBe(403)
    const unapproved = await p.request.post('/api/paw', {
      headers: sessionHeaders,
      data: { type: 'cover', id: pending.id, revision: 1, side: 1 },
    })
    expect(unapproved.status()).toBe(409)
    expect((await guest.request.get(photos[1])).status()).toBe(404)
    await role(p, 'Administrator')
    const review = p.locator('.list-line').filter({ hasText: 'Pippa' })
    await review.getByRole('button', { name: 'Review' }).click()
    await expect(popup).toContainText('Pippa chases a yellow felt ball')
    await capture('review')
    await button(p, 'Approve & publish').click()
    await expect(review).toContainText('Published')
    expect((await guest.request.get(photos[1])).status()).toBe(404)
    await role(p, 'Sponsor')
    await button(p, 'New campaign').click()
    await popup.getByLabel('Campaign name').fill('Breakfast for Pippa')
    await popup.getByLabel('Beneficiary animal').selectOption({ label: 'Pippa · Happy Tails Haven' })
    await popup.getByLabel('Budget (RM)').fill('0.25')
    await popup.getByLabel('Per pick (RM)').fill('0.25')
    await expect(popup.locator('.note b')).toHaveText('1')
    await capture('budget')
    await button(p, 'Save campaign').click()
    const fund = p.locator('article.fund').filter({ hasText: 'Breakfast for Pippa' })
    await fund.getByRole('button', { name: /Try as supporter/ }).click()
    await expect(p.locator('h1 em')).toContainText('Pippa')
    await expect(p.locator('.demo-bar')).toContainText('Supporter')
    const pickB = p.locator('.photo-vote').filter({ has: p.locator('img[src="' + photos[1] + '"]') })
    await expect(pickB).toBeVisible()
    await capture('choice')
    // Fail before transmission. A retry should record exactly one credit.
    await p.route('**/api/paw', (r) => r.abort(), { times: 1 })
    await pickB.click()
    await expect(p.getByText('Couldn’t connect. Try again.', { exact: true })).toBeVisible()
    await expect(pickB).toBeEnabled()
    const [pick] = await Promise.all([
      p.waitForRequest(
        (r) => r.url().endsWith('/api/paw') && r.method() === 'POST' && r.postDataJSON().type === 'pick',
      ),
      pickB.click(),
    ])
    await expect(p.locator('h1')).toHaveText('RM 0.25 unlocked!')
    await expect(p.locator('.receipt-trace')).toContainText('Happy Tails Haven')
    await expect(p.locator('.receipt-trace')).toContainText('RM 0.00 left')
    await expect(p.locator('.toast')).toHaveCount(0)
    await capture('credit')
    await accessible(p)
    const again = await p.request.post('/api/paw', {
      headers: {
        origin: baseURL!,
        'x-paw-context': pick.headers()['x-paw-context'],
        'x-paw-pair': pick.headers()['x-paw-pair'],
      },
      data: pick.postDataJSON(),
    })
    expect(again.status()).toBe(409)
    expect((await again.json()).error).toBe('duplicate')
    const fresh = async () =>
      (await p.request.post('/api/paw', { headers: sessionHeaders, data: { type: 'refresh' } })).json()
    const checked = await fresh()
    const campaignId = pick.postDataJSON().id
    const item = (v: typeof state) => v.animals.find((a: { id: string }) => a.id === pending.id)
    const allocation = (v: typeof state) => v.campaigns.find((c: { id: string }) => c.id === campaignId)
    expect(allocation(checked)).toMatchObject({ budget: 25, spent: 25, picks: 1, reach: 1 })
    expect(item(checked)).toMatchObject({
      picked: true,
      opening: 0,
      sponsored: 25,
      raised: 25,
      votes_a: 0,
      votes_b: 1,
    })
    expect(Boolean(checked.tickets[campaignId])).toBe(false)
    await p.getByRole('link', { name: 'See the credit' }).click()
    await expect(p.locator('.report-focus')).toContainText('Pippa · RM 0.25')
    await expect(p.locator('.report-focus')).toContainText('total spent RM 0.25 = RM 0.00 left')
    await width(p)
    await expect(p.locator('.table-scroll tbody tr').first()).toContainText('Pippa')
    await capture('report')
    await p.locator('.projection summary').click()
    const projection = p.locator('.projection')
    for (const [choice, amount] of Object.entries({
      none: '100',
      low: '160',
      limited: '550',
      stress: '1,160',
      plan: '900',
    })) {
      await projection.locator('select').selectOption(choice)
      await expect(projection.locator('h3')).toContainText('RM ' + amount + ' · projected')
    }
    await width(p)
    await accessible(p)
    await p.locator('.report-focus a').click()
    await expect(p.locator('main')).toContainText('Pippa')
    await button(p, 'Donate').click()
    await button(p, 'Simulate RM 25').click()
    await expect(popup).toContainText('Thank you!')
    await button(p, 'Close').click()
    await p.goto('/report?animal=' + pending.id)
    await expect(p.locator('.report-focus')).toContainText('RM 0.00 left')
    const row = p.locator('tbody tr').filter({ hasText: 'Pippa' }).first()
    await expect(row.locator('td').first()).toContainText('Pippa')
    await expect(row.locator('td:not(:first-child)')).toHaveText([
      'RM 0',
      'RM 0.25',
      'RM 25.00',
      'RM 25.25',
    ])
    await button(p, 'Shelter view').click()
    await expect(popup).toContainText('Your demo pick · B')
    await button(p, 'Close').click()
    await expect(popup).toHaveCount(0)
    await p
      .locator('.pet-line')
      .filter({ hasText: 'Pippa' })
      .getByRole('button', { name: 'Photo insights' })
      .click()
    await expect(popup).toContainText('Your demo pick · B')
    await expect(popup).toContainText('Keep testing both covers')
    await p.locator('.what-if:not(.method) summary').click()
    await p.locator('.scenario select').selectOption('9')
    const range = p.locator('.scenario input[type=range]')
    await range.fill('3')
    await expect(p.locator('.scenario')).toContainText('Keep comparing · A 3 / B 7')
    await range.fill('2')
    await expect(p.locator('.scenario')).toContainText('Test cover B · A 2 / B 8')
    await range.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await capture('hypothesis')
    await expect(popup).toContainText('B · 1 pick')
    await expect(popup).toContainText('Keep testing both covers')
    // Intentional editorial override for the poster test. The hypothetical votes are never persisted.
    await button(p, 'Use cover B').click()
    await expect(popup).toContainText('Cover updated')
    await button(p, 'Create poster').click()
    await checkPoster(p, baseURL + '/', 'B', 'tests/fixtures/pippa-b.webp')
    await p.locator('.campaign-poster').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await capture('poster')
    await popup.getByRole('link', { name: 'View campaign' }).click()
    await expect(p.locator('.gallery>button img')).toHaveAttribute('src', photos[1])
    await capture('campaign')
    const final = await fresh()
    expect(item(final)).toMatchObject({ cover: 1, sponsored: 25, raised: 2525, votes_a: 0, votes_b: 1 })
    expect(allocation(final)).toMatchObject({ budget: 25, spent: 25, picks: 1, reach: 1 })
    await p.goto('/pick/' + pending.id)
    await expect(p.locator('h1')).toHaveText('This pair is unavailable')
    await expect(p.locator('.photo-vote')).toHaveCount(0)
    await role(p, 'Sponsor')
    await expect(fund).toContainText('Complete')
    await expect(fund).not.toContainText('Try as supporter')
    const [csv] = await Promise.all([p.waitForEvent('download'), button(p, 'CSV').click()])
    const exportRow = (await readFile(await csv.path(), 'utf8'))
      .split('\r\n')
      .find((line) => line.includes('Breakfast for Pippa'))
    expect(exportRow).toContain('"Pippa","Happy Tails Haven",25,25,0,25,1,1,"complete","Yes"')
    expect((await guest.request.get(photos[0])).status()).toBe(404)
    await button(p, 'Exit demo').click()
    await expect(p.locator('.demo-bar')).toHaveCount(0)
    expect((await p.request.get(photos[0])).status()).toBe(404)
  } finally {
    await guest.close()
  }
})
