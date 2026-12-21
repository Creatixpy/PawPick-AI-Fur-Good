import { expect, type Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
export const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
export const link = (p: Page, name: string) => p.getByRole('link', { name, exact: true })
export async function nav(p: Page, name: string) {
  if (await btn(p, 'Menu').isVisible()) await btn(p, 'Menu').click()
  await p.locator('nav').getByRole('link', { name, exact: true }).click()
}
export async function role(p: Page, name: string) {
  if (await btn(p, 'Explore demo').first().isVisible()) await btn(p, 'Explore demo').first().click()
  else await btn(p, 'Switch role').first().click()
  await p.locator('dialog .choices b').getByText(name, { exact: true }).click()
  await expect(p.locator('dialog')).toHaveCount(0)
  await expect(p.locator('.demo-bar').first()).toContainText(name)
}
export async function width(p: Page) {
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(1)
}
export async function accessible(p: Page) {
  await p.waitForTimeout(350)
  const { violations } = await new AxeBuilder({ page: p })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  expect(violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target).slice(0, 3) }))).toEqual(
    [],
  )
}
