import { expect, test } from '@playwright/test'
import { cards, demo, demoSpend, logIn, neighbour } from './helpers.ts'

test.beforeEach(async ({ page }) => {
  await logIn(page, demo.email, demo.password)
})

test('shows the house and pages through older records', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1, name: demo.house.name })).toBeVisible()
  await expect(cards(page)).toHaveCount(50)
  await page.getByRole('button', { name: 'Show older records' }).click()
  await expect(cards(page)).toHaveCount(demo.entries.length)
  await expect(page.getByRole('button', { name: 'Show older records' })).toHaveCount(0)
})

test('shows recorded spend for this year and all time', async ({ page }) => {
  const { thisYear, allTime } = demoSpend()
  const summary = page.locator('dl').filter({ hasText: 'This year' })
  await expect(summary).toContainText(thisYear)
  await expect(summary).toContainText(allTime)

  // Collapses and stays collapsed after a reload
  await page.getByRole('button', { name: 'Recorded spend' }).click()
  await expect(summary).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Recorded spend' })).toHaveAttribute('aria-expanded', 'false')
})

test('searches titles, notes and contractors', async ({ page }) => {
  const search = page.getByLabel('Search your logbook')

  await search.fill('Brightwire') // contractor only
  await expect(cards(page)).toHaveCount(2)
  await expect(page.getByRole('link', { name: /Consumer unit upgraded/ })).toBeVisible()

  await search.fill('Setting Plaster') // notes only
  await expect(cards(page)).toHaveCount(1)
  await expect(page.getByRole('link', { name: /Kitchen repainted/ })).toBeVisible()

  await search.fill('zzzz')
  await expect(page.getByText(/Nothing matched .zzzz. in your logbook/)).toBeVisible()
})

test("never shows another household's records", async ({ page }) => {
  const marker = neighbour.entries[0].title
  await page.getByLabel('Search your logbook').fill('Isolation marker')
  await expect(page.getByText(/Nothing matched .Isolation marker. in your logbook/)).toBeVisible()
  await expect(page.getByText(marker)).toHaveCount(0)
})

test('filters by category and space, and keeps filters on reload', async ({ page }) => {
  const projects = demo.entries.filter((e) => e.category === 'project').length
  await page.getByRole('button', { name: 'Project', exact: true }).click()
  await expect(cards(page)).toHaveCount(projects)
  await expect(page).toHaveURL(/category=project/)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Project', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(cards(page)).toHaveCount(projects)

  await page.getByRole('button', { name: 'All', exact: true }).click()
  await page.getByLabel('Filter by space').selectOption({ label: 'Garden' })
  await expect(cards(page)).toHaveCount(demo.entries.filter((e) => e.space === 'Garden').length)
})

test('spend follows the category, space and search filters', async ({ page }) => {
  const summary = page.locator('dl').filter({ hasText: 'This year' })
  const expectSpend = async (include: Parameters<typeof demoSpend>[1]) => {
    const { thisYear, allTime } = demoSpend(new Date(), include)
    await expect(summary).toContainText(thisYear)
    await expect(summary).toContainText(allTime)
  }

  await page.getByRole('button', { name: 'Project', exact: true }).click()
  await expectSpend((e) => e.category === 'project')
  await page.getByRole('button', { name: 'All', exact: true }).click()
  await page.getByLabel('Filter by space').selectOption({ label: 'Kitchen' })
  await expectSpend((e) => e.space === 'Kitchen')
  await page.getByLabel('Search your logbook').fill('Brightwire') // contractor search: added up record by record
  await page.getByLabel('Filter by space').selectOption({ label: 'Any space' })
  await expectSpend((e) => e.contractor === 'Brightwire Electrical')
})
