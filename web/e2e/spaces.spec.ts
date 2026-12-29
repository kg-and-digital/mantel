import { expect, test } from '@playwright/test'
import { demo, demoCount, logIn, logInAsNewUser, spaceChip } from './helpers.ts'

test('lists rooms and systems with record counts', async ({ page }) => {
  await logIn(page, demo.email, demo.password)
  await page.getByRole('link', { name: 'Spaces' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Spaces' })).toBeVisible()

  const rooms = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Rooms' }) })
  const systems = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Systems' }) })
  await expect(rooms.getByRole('link', { name: /Garden/ })).toContainText(`${demoCount('Garden')} records`)
  await expect(rooms.getByRole('link', { name: /Loft/ })).toContainText('Nothing yet')
  await expect(systems.getByRole('link', { name: /Heating/ })).toContainText(`${demoCount('Heating')} records`)
})

test('an empty space offers to log work there', async ({ page }) => {
  await logIn(page, demo.email, demo.password)
  await page.getByRole('link', { name: 'Spaces' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Spaces' })).toBeVisible()
  await page.getByRole('link', { name: /^Loft/ }).click()
  await expect(page.getByText('Nothing recorded in Loft yet.')).toBeVisible()
  await page.getByRole('tab', { name: 'History' }).click()
  await expect(page.getByText('Nothing filed to Loft yet.')).toBeVisible()
  await page.getByRole('link', { name: 'Log work in Loft' }).click()
  await page.getByRole('button', { name: /^Note/ }).click() // the space survives the tile step
  await expect(spaceChip(page, 'Loft')).toHaveAttribute('aria-checked', 'true')
})

test('a space shows only its own records', async ({ page }) => {
  await logIn(page, demo.email, demo.password)
  await page.getByRole('link', { name: 'Spaces' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Spaces' })).toBeVisible()
  await page.getByRole('link', { name: /^Garden/ }).click()
  await page.getByRole('tab', { name: 'History' }).click()
  await expect(page.locator('main ol > li')).toHaveCount(demoCount('Garden'))
  await expect(page.getByRole('link', { name: /Fence panels replaced/ })).toBeVisible()
})

test('spaces can be added and renamed but not deleted', async ({ page }) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Spaces' }).click()
  await page.getByRole('button', { name: 'Add space' }).click()
  await page.getByLabel('Name').fill('Solar panels')
  await page.getByRole('radio', { name: 'System' }).click()
  await expect(page.getByText("This can't be changed later.")).toBeVisible()
  await page.getByRole('button', { name: 'Add space' }).click()
  await expect(page.getByRole('status')).toContainText('Solar panels added to your spaces')

  const systems = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Systems' }) })
  await systems.getByRole('link', { name: /Solar panels/ }).click()
  await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Rename' }).click()
  await expect(page.getByRole('radio', { name: 'System' })).toHaveCount(0) // type is fixed
  await page.getByLabel('Name').fill('Solar array')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('status')).toContainText('Renamed to Solar array')
  await expect(page.getByRole('heading', { level: 1, name: 'Solar array' })).toBeVisible()
})
