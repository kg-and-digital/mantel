import { expect, test } from '@playwright/test'
import { makePdf, makePhoto } from './generate-files.ts'
import { demo, logIn, logInAsNewUser, neighbour, spaceChip } from './helpers.ts'

async function openSpace(page: import('@playwright/test').Page, name: RegExp) {
  await page.getByRole('link', { name: 'Spaces' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Spaces' })).toBeVisible()
  await page.getByRole('link', { name }).click()
}

test("a space shows what's here, grouped by kind, and its history", async ({ page }) => {
  await logIn(page, demo.email, demo.password)
  await openSpace(page, /^Heating/)
  await expect(page.getByRole('tab', { name: 'What’s here' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('heading', { name: 'Appliances & equipment' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Documents' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Combi boiler/ })).toContainText('Example Heat EH-30C · Warranty to 03 MAR 2031')
  await expect(page.getByRole('link', { name: /Gas safety record/ })).toContainText('Certificate · Expires 14 OCT 2027')

  await page.getByRole('tab', { name: 'History' }).click()
  await expect(page.getByRole('link', { name: /Boiler pressure fault/ })).toBeVisible()
})

test("a thing's page shows its facts, notes and files", async ({ page }) => {
  await logIn(page, demo.email, demo.password)
  await openSpace(page, /^Heating/)
  await page.getByRole('link', { name: /Combi boiler/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Combi boiler' })).toBeVisible()
  const facts = page.locator('dl')
  await expect(facts).toContainText('DEMO-0001-BOILER')
  await expect(facts).toContainText('£2,400.00')
  await expect(facts).toContainText('03 MAR 2031')
  await expect(page.getByText('Pressure should sit between 1 and 1.5 bar when cold.')).toBeVisible()
  await expect(page.getByRole('link', { name: /boiler-manual\.pdf/ })).toHaveAttribute('href', /token=/)
})

test('whole-house things and records have their own place', async ({ page }) => {
  await logIn(page, demo.email, demo.password)
  await openSpace(page, /^Whole house/)
  await expect(page.getByRole('heading', { level: 1, name: 'Whole house' })).toBeVisible()
  await expect(page.getByRole('link', { name: /House survey/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Rename' })).toHaveCount(0)
  await page.getByRole('tab', { name: 'History' }).click()
  await expect(page.getByRole('link', { name: /Hallway paint touch-up/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Kitchen repainted/ })).toHaveCount(0)
})

test("another household's things never appear", async ({ page }) => {
  await logIn(page, demo.email, demo.password)
  await openSpace(page, /^Kitchen/)
  await expect(page.getByRole('link', { name: /Dishwasher/ })).toBeVisible()
  await expect(page.getByText(neighbour.items[0].name)).toHaveCount(0)
})

test('add, edit and remove a finish; fields follow the material', async ({ page }) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Log work' }).click()
  await page.getByRole('button', { name: /^Finish or material/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Finish or material' })).toBeVisible()

  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText("Give this a short name so it's easy to find later.")).toBeVisible()

  await page.getByLabel('Name', { exact: true }).fill('Hall walls')
  await page.getByRole('radio', { name: 'Tile' }).click()
  await expect(page.getByLabel('Tile size')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Eggshell' })).toHaveCount(0)
  await page.getByRole('radio', { name: 'Paint' }).click()
  await expect(page.getByLabel('Tile size')).toHaveCount(0)
  await page.getByRole('radio', { name: 'Eggshell' }).click()
  await page.getByLabel('Colour or product name').fill('Setting Plaster')
  await page.getByLabel('Code or batch').fill('No. 231')
  await spaceChip(page, 'Living Room').click()
  await page.locator('input[type="file"][multiple]').setInputFiles([
    { name: 'tin.png', mimeType: 'image/png', buffer: makePhoto(['#E8C4B0', '#C25E3A'], 800, 600) },
  ])
  await page.getByRole('button', { name: 'Save' }).click()

  await expect(page.getByRole('status')).toContainText('Added to Living Room')
  await expect(page.getByRole('heading', { level: 1, name: 'Hall walls' })).toBeVisible()
  await expect(page.locator('dl')).toContainText('Eggshell')
  await expect(page.getByRole('img', { name: 'tin.png' })).toBeVisible()

  await page.getByRole('link', { name: 'Edit' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Living room walls')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Living room walls' })).toBeVisible()

  await page.getByRole('link', { name: 'Living Room' }).click()
  await expect(page.getByRole('link', { name: /Living room walls/ })).toContainText('Setting Plaster · Eggshell')
  await page.getByRole('link', { name: /Living room walls/ }).click()

  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Remove Living room walls and its attached files?')).toBeVisible()
  await page.getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByRole('status')).toContainText('Removed')
  await expect(page.getByText('Nothing recorded in Living Room yet.')).toBeVisible()
})

test('a document needs its file, and prices must be amounts', async ({ page }) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Log work' }).click()
  await page.getByRole('button', { name: /^Document/ }).click()
  await page.getByLabel('Name', { exact: true }).fill('Boiler guarantee')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText("Add the document itself, so it's here when you need it.")).toBeVisible()

  await page.locator('input[type="file"][multiple]').setInputFiles([
    { name: 'guarantee.pdf', mimeType: 'application/pdf', buffer: makePdf(['Guarantee']) },
  ])
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status')).toContainText('Added to the whole house')
  await expect(page.getByRole('link', { name: /guarantee\.pdf/ })).toBeVisible()

  await page.getByRole('link', { name: 'Log work' }).click()
  await page.getByRole('button', { name: /^Appliance or equipment/ }).click()
  await page.getByLabel('Name', { exact: true }).fill('Fridge')
  await page.getByLabel('Price').fill('about £400')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Enter the price as a number, like 450 or 450.00.')).toBeVisible()
})

test("a thing's kind is fixed once created; a new thing goes back to the tiles", async ({ page }) => {
  await logIn(page, demo.email, demo.password)
  await page.getByRole('link', { name: 'Log work' }).click()
  await page.getByRole('button', { name: /^Appliance or equipment/ }).click()
  await page.getByLabel('Name', { exact: true }).fill('Half-written thing')
  await page.getByRole('link', { name: 'Back', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'What are you logging?' })).toBeVisible()
  await page.getByRole('button', { name: /^Appliance or equipment/ }).click()
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('')

  await page.goto('/spaces')
  await page.getByRole('heading', { level: 1, name: 'Spaces' }).waitFor()
  await expect(page.getByRole('link', { name: /^Loft/ })).toContainText('Nothing yet')
  await page.getByRole('link', { name: /^Heating/ }).click()
  await page.getByRole('link', { name: /Combi boiler/ }).click()
  await page.getByRole('link', { name: 'Edit' }).click()
  await expect(page.getByText('Appliance or equipment')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Change type' })).toHaveCount(0)
})
