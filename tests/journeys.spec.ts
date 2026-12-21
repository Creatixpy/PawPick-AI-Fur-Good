import { test, expect } from '@playwright/test'
import { accessible, btn, link, nav, role, width } from './ui'
import { checkPoster } from './poster'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  // The streamed fallback and the hidden destination can coexist in the DOM.
  await expect(page.locator('.pick-page h1')).toBeVisible()
  await page.waitForFunction(() => document.fonts.status === 'loaded')
})
test('guest homepage, language persistence, keyboard, mobile navigation and campaign filters', async ({
  page: p,
  isMobile,
}) => {
  await width(p)
  await expect(p.locator('.photo-vote')).toHaveCount(2)
  await expect(p.locator('.photo-vote img').first()).toHaveJSProperty('complete', true)
  if (isMobile) {
    const menu = btn(p, 'Menu')
    await menu.focus()
    await p.keyboard.press('Enter')
    await expect(p.locator('#main-nav a').first()).toBeFocused()
    await p.keyboard.press('Tab')
    await expect(p.locator('#main-nav a').nth(1)).toBeFocused()
    await p.keyboard.press('Escape')
    await expect(menu).toBeFocused()
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await menu.locator('svg').tap()
    await expect(p.locator('#main-nav a').first()).toBeFocused()
    await menu.locator('svg').tap()
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
  }
  await btn(p, 'Enlarge photo A').focus()
  await p.keyboard.press('Enter')
  await expect(p.locator('dialog img')).toBeVisible()
  await p.keyboard.press('Escape')
  await expect(btn(p, 'Enlarge photo A')).toBeFocused()
  await btn(p, 'Skip pair').click()
  await p.locator('.match-tools .hint').click()
  await expect(p.locator('dialog')).toContainText('campaign cover')
  const shortcuts = p.getByRole('checkbox', { name: /Keyboard shortcuts/ })
  await expect(shortcuts).toBeChecked()
  await shortcuts.uncheck()
  await accessible(p)
  await btn(p, 'Close').click()
  await p.reload()
  await expect(p.locator('.photo-vote').first()).toBeVisible()
  await expect(p.locator('.photo-vote').first()).not.toHaveAttribute('aria-keyshortcuts', 'A')
  await p.locator('.match-tools .hint').click()
  await expect(shortcuts).not.toBeChecked()
  await shortcuts.check()
  await btn(p, 'Close').click()
  await expect(p.locator('.photo-vote').first()).toHaveAttribute('aria-keyshortcuts', 'A')
  await btn(p, 'Language · EN').click()
  await p.keyboard.press('Tab')
  await expect(btn(p, 'English')).toBeFocused()
  await p.keyboard.press('Escape')
  await expect(btn(p, 'Language · EN')).toBeFocused()
  await p.keyboard.press('Enter')
  await btn(p, 'Português (BR)').click()
  await expect(btn(p, 'Idioma · PT')).toBeFocused()
  await p.reload()
  await expect(p.locator('html')).toHaveAttribute('lang', 'pt-BR')
  await expect(p.locator('.photo-vote').first()).toContainText('Escolher A')
  await accessible(p)
  await width(p)
  await btn(p, 'Idioma · PT').click()
  await btn(p, 'Bahasa Melayu').click()
  await expect(p.locator('html')).toHaveAttribute('lang', 'ms')
  await accessible(p)
  await width(p)
  await btn(p, 'Bahasa · MS').click()
  await btn(p, 'English').click()
  await nav(p, 'Campaigns')
  await btn(p, 'Cats').click()
  await expect(p.locator('.campaign-card').first()).toContainText('Cat')
  const search = p.getByRole('searchbox')
  await search.fill('zzzzzzzz')
  await btn(p, 'Clear filters').click()
  await search.fill('Milo')
  await p.locator('.campaign-card').first().click()
  await expect(p.locator('h1')).toContainText('Milo')
  await btn(p, 'View photo 2').click()
  await btn(p, 'Share').click()
  await expect(p.locator('dialog input')).toHaveValue(/\/campaigns\/milo$/)
  await btn(p, 'Close').click()
  await link(p, 'Happy Tails Haven').click()
  await expect(p.locator('h1')).toHaveText('Happy Tails Haven')
  await width(p)
  await accessible(p)
  if (isMobile) await expect(btn(p, 'Menu')).toBeVisible()
  await nav(p, 'Leaderboard')
  await expect(p.locator('h1')).toHaveText('Leaderboard')
  await accessible(p)
  await p.goBack()
  await expect(p.locator('h1')).toHaveText('Happy Tails Haven')
})
test('isolated supporter picks, receipt, monthly simulation, cancel, impact sharing and revocation', async ({
  page: p,
  browser,
  baseURL,
  isMobile,
}) => {
  await role(p, 'Supporter')
  const name = await p.locator('h1 em').textContent()
  expect(name).toContain('Milo')
  if (isMobile) {
    await p.locator('.match-tools .hint').click()
    await p.getByRole('checkbox', { name: /Keyboard shortcuts/ }).uncheck()
    await btn(p, 'Got it').click()
    const sent: string[] = []
    p.on('request', (req) => {
      if (req.url().endsWith('/api/paw')) sent.push(req.method())
    })
    await p.keyboard.press('a')
    await p.keyboard.press('b')
    await p.keyboard.press('n')
    expect(sent).toEqual([])
    await p.locator('.photo-vote').first().tap()
  } else await p.keyboard.press('a')
  await expect(p.locator('h1')).toHaveText('RM 0.10 unlocked!')
  await accessible(p)
  await btn(p, 'Next pair').click()
  await expect(p.locator('h1')).not.toContainText('Milo')
  await nav(p, 'Campaigns')
  await p.locator('.campaign-card').first().click()
  await btn(p, 'Donate').click()
  await btn(p, 'Monthly').click()
  await btn(p, 'Simulate RM 25 monthly').click()
  await expect(p.locator('dialog')).toContainText('Thank you!')
  await p.locator('dialog a').click()
  await expect(p.locator('.numbers')).toContainText('RM 25.00')
  await accessible(p)
  await btn(p, 'Cancel').click()
  await btn(p, 'Confirm cancellation').click()
  await expect(p.getByText('Monthly support', { exact: true })).not.toBeVisible()
  await btn(p, 'Share impact').click()
  const tokenUrl = await p.locator('dialog input').inputValue()
  expect(tokenUrl.startsWith(baseURL + '/share/')).toBeTruthy()
  const reader = await browser.newContext({ viewport: p.viewportSize(), isMobile, hasTouch: isMobile })
  const guest = await reader.newPage()
  try {
    await guest.goto(tokenUrl)
    await expect(guest.locator('.numbers')).toContainText('RM 0.10')
    await expect(guest.locator('main')).not.toContainText('25.00')
    await accessible(guest)
    await btn(p, 'Revoke public link').click()
    await expect(p.locator('dialog')).toHaveCount(0)
    await guest.reload()
    await expect(guest.locator('h1')).toHaveText('Nothing here yet')
  } finally {
    await reader.close()
  }
  await nav(p, 'Leaderboard')
  await expect(p.locator('main')).toContainText('RM 0.10')
  await btn(p, 'Exit demo').click()
  await expect(p.locator('.demo-bar')).toHaveCount(0)
})
test('shelter insights use ONNX locally, budget changes and private role moderation work', async ({
  page: p,
  baseURL,
}) => {
  await role(p, 'Supporter')
  const secondPhoto = p.locator('.photo-vote').filter({ has: p.locator('img[src="/pets/milo-b.webp"]') })
  await secondPhoto.click()
  await btn(p, 'Shelter view').click()
  await expect(p).toHaveURL(/\/workspace\/photos\/milo$/)
  await expect(p.locator('dialog')).toContainText('Your demo pick · B')
  await expect(p.locator('dialog')).toContainText('B · 1 pick')
  await btn(p, 'Close').click()
  await expect(p).toHaveURL(/\/workspace$/)
  await expect(p.locator('h1')).toContainText('Happy Tails')
  await accessible(p)
  await btn(p, 'Photo insights').first().click()
  await expect(p.locator('dialog')).toContainText('Your demo pick · B')
  await btn(p, 'Analyze composition on device').click()
  await expect(p.locator('dialog')).toContainText('ONNX Runtime Web', { timeout: 40000 })
  await expect(p.locator('dialog')).toContainText('37.99')
  await expect(p.locator('dialog')).toContainText('37.91')
  await p.locator('details.method summary').click()
  await expect(p.locator('details.method > dl dd')).toHaveText(['20.81 RMSE', '20.81 RMSE', '50.47%'])
  await p.locator('details.method summary').click()
  await p.locator('.what-if:not(.method) summary').click()
  await p.locator('input[type=range]').fill('20')
  await expect(p.locator('.scenario')).toContainText('Keep cover A')
  await btn(p, 'Draft from verified facts').click()
  await expect(p.locator('dialog')).toContainText('Local template')
  await accessible(p)
  await btn(p, 'Create poster').click()
  await checkPoster(p, (process.env.NEXT_PUBLIC_DEMO_SITE || baseURL) + '/campaigns/milo', 'A')
  await btn(p, 'Use cover B').click()
  await expect(p.locator('dialog')).toContainText('Cover updated')
  await expect(p.locator('dialog .comparison')).toContainText('0 picks')
  await expect(p.locator('dialog .comparison')).toContainText('B · 1 pick')
  await expect(p.locator('.campaign-poster')).toHaveCount(0)
  await btn(p, 'Create poster').click()
  await checkPoster(p, (process.env.NEXT_PUBLIC_DEMO_SITE || baseURL) + '/campaigns/milo', 'B')
  await accessible(p)
  await link(p, 'View campaign').click()
  await expect(p.locator('.gallery>button img')).toHaveAttribute('src', '/pets/milo-b.webp')
  await p.reload()
  await expect(p.locator('.gallery>button img')).toHaveAttribute('src', '/pets/milo-b.webp')
  await nav(p, 'Workspace')
  await btn(p, 'Add animal').click()
  const modal = p.locator('dialog')
  await modal.getByLabel('Name', { exact: true }).fill('Marble')
  await modal.getByLabel('Age in months').fill('12')
  await modal.getByLabel('Goal (RM)').fill('200')
  await modal.getByLabel('Fundraising title').fill('Meals for Marble')
  await modal.getByLabel('Verified story').fill('Fictional shelter example for the test space.')
  await modal.getByLabel('Or try a sample pair').selectOption('milo')
  await btn(p, 'Send for review').click()
  await expect(p.locator('.pet-line').filter({ hasText: 'Marble' })).toContainText('Pending review')
  await role(p, 'Administrator')
  await p
    .locator('.list-line')
    .filter({ hasText: 'Marble' })
    .getByRole('button', { name: 'Review' })
    .click()
  // Another tab edits the story while a review is open. The original admin
  // must inspect the new content before approval, even with identical photos.
  const editor = await p.context().newPage()
  try {
    await editor.goto('/workspace')
    await role(editor, 'Shelter')
    await editor
      .locator('.pet-line')
      .filter({ hasText: 'Marble' })
      .getByRole('button', { name: 'Edit', exact: true })
      .click()
    await editor.getByLabel('Verified story').fill('An updated fictional biography for Marble.')
    await btn(editor, 'Send for review').click()
    await expect(editor.locator('dialog')).toHaveCount(0)
    await role(editor, 'Administrator')
  } finally {
    await editor.close()
  }
  await btn(p, 'Approve & publish').click()
  await expect(modal).toContainText('Reopen it')
  await btn(p, 'Close').click()
  const row = p.locator('.list-line').filter({ hasText: 'Marble' })
  await expect(row).toContainText('Pending review')
  await row.getByRole('button', { name: 'Review' }).click()
  await expect(modal).toContainText('An updated fictional biography')
  await btn(p, 'Approve & publish').click()
  await expect(row).toContainText('Published')
  await btn(p, 'Organizations').click()
  await btn(p, 'Verify').click()
  await expect(btn(p, 'Verify')).not.toBeVisible()
  await btn(p, 'Safety').click()
  await btn(p, 'Inspect').click()
  await expect(modal).toContainText('Last 24 hours of accepted sponsor picks')
  await expect(modal).toContainText('RM 0.00')
  await accessible(p)
  await btn(p, 'Back to safety').click()
  await btn(p, 'Block').click()
  await btn(p, 'Unblock').click()
  await btn(p, 'Activity').click()
  await expect(p.locator('main')).toContainText('Riverbank Rescue')
  await role(p, 'Sponsor')
  await btn(p, 'New campaign').click()
  await modal.getByLabel('Campaign name').fill('Breakfast club')
  await modal.getByLabel('Beneficiary animal').selectOption({ label: 'Marble · Happy Tails Haven' })
  await modal.getByLabel('Budget (RM)').fill('1')
  await modal.getByLabel('Per pick (RM)').fill('0.25')
  await btn(p, 'Save campaign').click()
  const c = p.locator('article').filter({ hasText: 'Breakfast club' })
  await expect(c).toContainText('RM 0.25')
  await c.getByRole('button', { name: 'Pause' }).click()
  await c.getByRole('button', { name: 'Resume' }).click()
  await c.getByRole('button', { name: 'Edit budget' }).click()
  await modal.getByLabel('Budget (RM)').fill('2')
  await btn(p, 'Save campaign').click()
  await expect(c).toContainText('/ RM 2')
  await width(p)
  await nav(p, 'Campaigns')
  await p.locator('.campaign-card').filter({ hasText: 'Marble' }).click()
  await expect(btn(p, 'Share')).toHaveCount(0)
  await p.locator('.detail').getByRole('link', { name: 'Pick a photo' }).click()
  await expect(p.locator('h1')).toContainText('Marble')
  await p.locator('.photo-vote').last().click()
  await expect(p.locator('h1')).toContainText('RM 0.25')
  await role(p, 'Sponsor')
  await expect(c).toContainText('RM 0.25 / RM 2')
  await expect(c).toContainText('1 pick · 1 participant')
  await accessible(p)
  const [download] = await Promise.all([p.waitForEvent('download'), btn(p, 'CSV').click()])
  const file = await download.createReadStream()
  let csv = ''
  for await (const chunk of file) csv += chunk.toString()
  expect(csv).toContain('Breakfast club')
  expect(csv).toContain('"Marble","Happy Tails Haven",200,25,175,25,1,1,"active","Yes"')
  await role(p, 'Shelter')
  await p
    .locator('.pet-line')
    .filter({ hasText: 'Marble' })
    .getByRole('button', { name: 'Photo insights' })
    .click()
  await btn(p, 'Create poster').click()
  await expect(p.locator('.campaign-poster')).toContainText('This rescue is private')
  await checkPoster(p, baseURL + '/', 'A')
})
test('slow campaign navigation keeps a main landmark, heading and loading announcement', async ({
  page: p,
}) => {
  // Hold the new page's JS so that axe examines the actual route fallback,
  // independently of the speed of the deployment or the browser cache.
  let resume!: () => void
  const gate = new Promise<void>((resolve) => {
    resume = resolve
  })
  await p.route('**/_next/static/**', async (route) => {
    if (route.request().resourceType() === 'script') await gate
    await route.continue()
  })
  try {
    await nav(p, 'Campaigns')
    const main = p.getByRole('main')
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('Loading PawPick…')
    await expect(main.getByRole('status')).toHaveText('Loading PawPick…')
    await accessible(p)
  } finally {
    resume()
  }
  await expect(p.locator('main h1')).toHaveText('Campaigns')
  await expect(p.locator('.campaign-card').first()).toBeVisible()
})

test('page landmarks, dialog and reporting tables are accessible', async ({ page: p }) => {
  await accessible(p)
  await btn(p, 'Explore demo').click()
  await accessible(p)
  await p.keyboard.press('Escape')
  await expect(p.locator('dialog')).toHaveCount(0)
  await expect(btn(p, 'Explore demo')).toBeFocused()
  await link(p, 'Transparency').click()
  await expect(p.locator('h1')).toHaveText('Funding report')
  if (await btn(p, 'Menu').isVisible()) {
    await p.locator('.ledger-fold summary').first().click()
    await expect(p.locator('.ledger-fold details[open]')).toContainText('Opening balance')
  } else await expect(p.getByRole('table')).toHaveCount(2)
  await accessible(p)
  await width(p)
  await nav(p, 'Campaigns')
  await expect(p.locator('main h1')).toHaveText('Campaigns')
  await accessible(p)
  await p.locator('.campaign-card').first().click()
  await expect(p.locator('.detail h1')).toBeVisible()
  await accessible(p)
  await btn(p, 'Donate').click()
  await expect(p.getByRole('dialog')).toBeVisible()
  await accessible(p)
})
test('invalid actions fail closed and guest log-in flows remain accessible', async ({
  page: p,
  baseURL,
}) => {
  const protectedView = await p.context().newPage()
  try {
    await protectedView.goto('/workspace/photos/milo')
    await expect(protectedView.locator('.empty h1')).toHaveText('Nothing here yet')
    await expect(protectedView.locator('dialog')).toHaveCount(0)
  } finally {
    await protectedView.close()
  }
  const invalid = await p.request.post('/api/paw', {
    headers: { origin: baseURL! },
    data: { type: 'pick', amount: 999, role: 'admin' },
  })
  expect(invalid.status()).toBe(400)
  const badOrigin = await p.request.post('/api/paw', {
    headers: { origin: 'https://invalid.example' },
    data: { type: 'share' },
  })
  expect(badOrigin.status()).toBe(400)
  const noContext = await p.request.post('/api/paw', {
    headers: { origin: baseURL! },
    data: { type: 'share' },
  })
  expect(noContext.status()).toBe(409)
  if ((await btn(p, 'Menu').isVisible()) && !(await btn(p, 'Log in').first().isVisible()))
    await btn(p, 'Menu').click()
  await btn(p, 'Log in').first().click()
  await link(p, 'Forgot password?').click()
  await expect(p.locator('h1')).toHaveText('Reset password')
  await link(p, 'Back to login').click()
  await link(p, 'Create an account').click()
  await expect(p.locator('h1')).toHaveText('Create an account')
  await accessible(p)
  await width(p)
})

test('the captioned tour loads media on request and supports chapter jumps in three languages', async ({
  page: p,
}) => {
  const errors: string[] = []
  const media: string[] = []
  p.on('pageerror', (e) => errors.push(e.name))
  p.on('request', (request) => {
    if (/\.mp4|\.webm/.test(request.url())) media.push(request.url())
  })
  await p.locator('.match-tools .hint').click()
  await link(p, 'Watch the demo · 2:52').click()
  await expect(p.locator('h1')).toHaveText('Follow one pick')
  await expect(p.locator('track')).toHaveCount(3)
  await expect(p.locator('.chapters button')).toHaveCount(13)
  const video = p.locator('video')
  await expect(video).toHaveAttribute('preload', 'none')
  await accessible(p)
  await width(p)
  expect(media).toHaveLength(0)
  await p.locator('.tour-info select').selectOption('pt-BR')
  // An MP4-aware browser may discover in-band tracks and clear the
  // WebVTT modes before loadedmetadata. That is not a user opt-out.
  await video.evaluate((element) => {
    const v = element as HTMLVideoElement
    v.addTextTrack('subtitles', 'Português', 'pt')
    for (const track of Array.from(v.textTracks)) track.mode = 'disabled'
  })
  await p.waitForFunction(() => document.querySelector('video')!.textTracks.length > 3)
  await expect(p.locator('.tour-info select')).toHaveValue('pt-BR')
  await p.locator('.chapters button').filter({ hasText: 'Sponsor' }).click()
  await expect
    .poll(() => video.evaluate((v) => (v as HTMLVideoElement).currentTime), { timeout: 22000 })
    .toBeGreaterThan(99)
  await expect(p.locator('.chapters button[aria-current]')).toContainText('Sponsor')
  await video.evaluate((v) => (v as HTMLVideoElement).pause())
  await expect
    .poll(() =>
      video.evaluate((element) =>
        Array.from((element as HTMLVideoElement).textTracks)
          .filter((track) => track.mode === 'showing')
          .map((track) => [track.language, track.cues?.length]),
      ),
    )
    .toEqual([['pt-BR', 43]])
  await p.locator('.tour-info select').selectOption('en')
  expect(media.length).toBeGreaterThan(0)
  expect(await video.evaluate((v) => (v as HTMLVideoElement).duration)).toBeCloseTo(172, 1)
  await expect(video).toHaveAttribute('poster', '/tour/poster.jpg')
  await expect(p.locator('.caption-downloads a[download]')).toHaveCount(6)
  await expect(p.locator('.tour-info a[download]')).toHaveAttribute('href', '/tour/PawPick.mp4')
  await p.locator('.transcript summary').click()
  await expect(p.locator('.transcript button')).toHaveCount(43)
  await expect(p.locator('.transcript')).toContainText('RM 900')
  await p.locator('.transcript button').last().click()
  await expect
    .poll(() => video.evaluate((v) => (v as HTMLVideoElement).currentTime))
    .toBeGreaterThan(167)
  await video.evaluate((v) => (v as HTMLVideoElement).pause())
  await p.locator('.tour-info select').selectOption('off')
  await expect
    .poll(() =>
      video.evaluate(
        (v) => Array.from((v as HTMLVideoElement).textTracks).filter((t) => t.mode === 'showing').length,
      ),
    )
    .toBe(0)
  await p.locator('select.locale').selectOption('pt')
  await expect(p.locator('h1')).toHaveText('Acompanhe uma escolha')
  await expect(p.locator('track[default]')).toHaveAttribute('srclang', 'pt-BR')
  await expect(p.locator('.transcript')).toContainText('Qual foto')
  await expect(p.locator('.tour-info select')).toHaveValue('pt-BR')
  expect(await video.evaluate((v) => (v as HTMLVideoElement).currentTime)).toBeGreaterThan(167)
  await p.locator('select.locale').selectOption('ms')
  await expect(p.locator('h1')).toHaveText('Ikuti satu pilihan')
  await expect(p.locator('track[default]')).toHaveAttribute('srclang', 'ms')
  await expect(p.locator('.transcript')).toContainText('Gambar mana')
  await expect(p.locator('.tour-info select')).toHaveValue('ms')
  await p.locator('.tour-info select').selectOption('en')
  await expect(p.locator('.transcript')).toContainText('Which photo')
  await expect
    .poll(() =>
      video.evaluate((v) =>
        Array.from((v as HTMLVideoElement).textTracks)
          .filter((t) => t.mode === 'showing')
          .map((t) => t.language),
      ),
    )
    .toEqual(['en'])
  await width(p)
  await accessible(p)
  await link(p, 'Teroka demo').click()
  await expect(p.locator('dialog .choices button')).toHaveCount(4)
  await expect(p.locator('.demo-bar')).toHaveCount(0)
  await p.keyboard.press('Escape')
  await expect(p.locator('dialog')).toHaveCount(0)
  await expect(p).toHaveURL(/\/$/)
  await expect(p.locator('.photo-vote')).toHaveCount(2)
  expect(errors).toEqual([])
})
