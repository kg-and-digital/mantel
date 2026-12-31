import { expect, test, type Page } from './test.ts'
import { demo, logIn, logInAsNewUser } from './helpers.ts'

test('measurements have their own tab, apart from what is here, with a search', async ({ page }) => {
  await logIn(page, demo.email, demo.password)
  await page.getByRole('link', { name: 'Spaces' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Spaces' })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Kitchen/ })).toContainText('2 things · 5 measurements')
  await page.getByRole('link', { name: /^Kitchen/ }).click()

  await expect(page.getByRole('link', { name: /Dishwasher/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Fridge alcove/ })).toHaveCount(0)

  await page.getByRole('tab', { name: 'Measurements' }).click()
  await expect(page).toHaveURL(/tab=measurements/)
  await expect(page.getByRole('link', { name: /Fridge alcove/ })).toContainText('W 60 × H 184 × D 62 cm')
  await expect(page.getByRole('link', { name: /Worktop run/ })).toContainText('L 3.2 m')
  await expect(page.getByRole('link', { name: /Back door/ })).toContainText('W 32 × H 78 in')
  await expect(page.getByRole('link', { name: /Dishwasher/ })).toHaveCount(0)

  const search = page.getByRole('searchbox', { name: 'Search measurements in Kitchen' })
  await search.fill('skirting') // matches notes as well as names
  await expect(page.getByRole('link', { name: /Fridge alcove/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Kitchen window/ })).toHaveCount(0)
  await search.fill('sofa')
  await expect(page.getByText('No measurements match “sofa”.')).toBeVisible()

  // A measurement's page leads back to the tab it came from.
  await search.fill('')
  await page.getByRole('link', { name: /Fridge alcove/ }).click()
  await expect(page.locator('dl')).toContainText('62 cm')
  await page.getByRole('link', { name: 'Kitchen' }).click()
  await expect(page.getByRole('tab', { name: 'Measurements' })).toHaveAttribute('aria-selected', 'true')
})

test('add, edit and remove a measurement; depth switches to length', async ({ page }) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Spaces' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Spaces' })).toBeVisible()
  await page.getByRole('link', { name: /^Bathroom/ }).click()
  await page.getByRole('tab', { name: 'Measurements' }).click()
  await expect(page.getByText('No measurements for Bathroom yet.', { exact: false })).toBeVisible()
  await page.getByRole('link', { name: 'Add a measurement' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Measurement' })).toBeVisible()

  await page.getByLabel('Name', { exact: true }).fill('Bath')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Add at least one size.')).toBeVisible()

  await page.getByLabel('Width').fill('70')
  await page.getByRole('radio', { name: 'Length' }).click()
  await page.getByRole('textbox', { name: 'Length' }).fill('17O') // a typo: letter O
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Enter sizes as numbers, like 184 or 60.5.')).toBeVisible()
  await page.getByRole('textbox', { name: 'Length' }).fill('170')
  await page.getByRole('button', { name: 'Save' }).click()

  await expect(page.getByRole('status')).toContainText('Added to Bathroom')
  await expect(page.getByRole('heading', { level: 1, name: 'Bath' })).toBeVisible()
  await expect(page.locator('dl')).toContainText('Length')
  await expect(page.locator('dl')).toContainText('170 cm')

  await page.getByRole('link', { name: 'Edit' }).click()
  await expect(page.getByRole('radio', { name: 'Length' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByRole('textbox', { name: 'Length' })).toHaveValue('170')
  await page.getByRole('radio', { name: 'mm' }).click()
  await page.getByLabel('Width').fill('700')
  await page.getByRole('textbox', { name: 'Length' }).fill('1700')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.locator('dl')).toContainText('1700 mm')

  await page.getByRole('link', { name: 'Bathroom' }).click()
  await expect(page.getByRole('link', { name: /Bath/ })).toContainText('W 700 × L 1700 mm')
  await page.getByRole('link', { name: /Bath/ }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByText('No measurements for Bathroom yet.', { exact: false })).toBeVisible()
})

/** The room chips on the measurement form. */
function roomChip(page: Page, name: string) {
  return page.getByRole('radiogroup', { name: 'Room' }).getByRole('radio', { name, exact: true })
}

test('a measurement belongs to a room: no systems or whole house', async ({ page }) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Log work' }).click()
  await page.getByRole('button', { name: /^Measurement/ }).click()
  await page.getByLabel('Name', { exact: true }).fill('Landing radiator')
  await page.getByLabel('Width').fill('80')
  await expect(roomChip(page, 'Heating')).toHaveCount(0)
  await expect(roomChip(page, 'Whole house')).toHaveCount(0)
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Choose the room this measurement is in.')).toBeVisible()

  await roomChip(page, 'Bedroom').click()
  await roomChip(page, 'Bedroom').click() // tapping again keeps it: a room is required
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status')).toContainText('Added to Bedroom')
  // Wait for the measurement's page: while it loads, its back link also reads "Spaces".
  await expect(page.getByRole('heading', { level: 1, name: 'Landing radiator' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Bedroom' })).toBeVisible()

  // Systems and the whole house have no Measurements tab.
  await page.getByRole('link', { name: 'Spaces' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Spaces' })).toBeVisible()
  await page.getByRole('link', { name: /^Heating/ }).click()
  await expect(page.getByRole('tab', { name: 'History' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Measurements' })).toHaveCount(0)
})
