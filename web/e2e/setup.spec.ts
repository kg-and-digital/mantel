import { expect, test } from './test.ts'
import { demo, logIn, logInAsNewUser } from './helpers.ts'

test('a new home is set up step by step before anything else', async ({ page }) => {
  await logInAsNewUser(page, { setUp: false })
  await expect(page).toHaveURL(/\/setup$/)
  await page.goto('/spaces')
  await expect(page).toHaveURL(/\/setup$/) // nothing else until setup is done

  // 1. Your home
  await expect(page.getByText('Step 1 of 4')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('Give your home a name, like Willow Cottage or 12 Elm Road.')).toBeVisible()
  await page.getByLabel('Name').fill('Rose Cottage')
  await page.getByRole('radio', { name: 'Terraced' }).click()
  await page.getByLabel('Year built').fill('1902')
  await page.getByLabel('Moved in').fill('2021-04-09')
  await page.getByLabel('UPRN').fill('not-a-number')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('A UPRN is a number of up to 12 digits.')).toBeVisible()
  await page.getByLabel('UPRN').fill('')
  await page.getByRole('button', { name: 'Continue' }).click()

  // 2. Rooms
  await expect(page.getByText('Step 2 of 4')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('Add at least one room. You can add more later.')).toBeVisible()
  await page.getByRole('button', { name: 'More bedrooms' }).click()
  await page.getByRole('button', { name: 'More bedrooms' }).click()
  await page.getByRole('button', { name: 'More bathrooms' }).click()
  await page.getByRole('button', { name: 'Kitchen', exact: true }).click()
  await page.getByRole('button', { name: 'Living room', exact: true }).click()
  await page.getByLabel('Another room').fill('Snug')
  await page.getByLabel('Another room').press('Enter')
  await expect(page.getByText('6 rooms: Bedroom 1, Bedroom 2, Bathroom, Kitchen, Living room, Snug')).toBeVisible()

  // Back keeps what was entered
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByLabel('Name')).toHaveValue('Rose Cottage')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('6 rooms:')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()

  // 3. Systems
  await expect(page.getByText('Step 3 of 4')).toBeVisible()
  await page.getByRole('button', { name: 'Heating', exact: true }).click()
  await page.getByLabel('Another system').fill('Water softener')
  await page.getByRole('button', { name: 'Add' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()

  // 4. Room details
  await expect(page.getByText('Step 4 of 4')).toBeVisible()
  const kitchen = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Kitchen' }) })
  await kitchen.getByRole('radio', { name: 'Ground' }).click()
  await kitchen.getByLabel('Length').fill('4.2')
  await kitchen.getByLabel('Width').fill('3.6')
  await expect(kitchen).toContainText('13′9″')
  const living = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Living room' }) })
  await living.getByLabel('Length').fill('four')
  await page.getByRole('button', { name: 'Finish' }).click()
  await expect(living.getByText('Enter sizes in metres, like 4.2 or 3.65 (up to 100).')).toBeVisible()
  await living.getByLabel('Length').fill('')
  await page.getByRole('button', { name: 'Finish' }).click()

  await expect(page.getByRole('status')).toContainText('Welcome to Rose Cottage')
  await expect(page.getByRole('heading', { level: 1, name: 'Rose Cottage' })).toBeVisible()

  // Only what was picked exists
  await page.getByRole('link', { name: 'Spaces' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Spaces' })).toBeVisible()
  for (const name of ['Bedroom 1', 'Bedroom 2', 'Bathroom', 'Kitchen', 'Living room', 'Snug', 'Heating', 'Water softener']) {
    await expect(page.getByRole('link', { name: new RegExp(`^${name}`) })).toBeVisible()
  }
  await expect(page.getByRole('link', { name: /^Plumbing/ })).toHaveCount(0)

  await page.getByRole('link', { name: /^Kitchen/ }).click()
  await expect(page.getByText('Ground floor · 4.20 × 3.60 m (13′9″ × 11′10″) · 15.1 m² (163 ft²)')).toBeVisible()

  // Setup is done: going back to it leads home
  await page.goto('/setup')
  await expect(page).toHaveURL(/\/$/)
})

test('room details can be skipped in setup and added later', async ({ page }) => {
  await logInAsNewUser(page, { setUp: false })
  await page.getByLabel('Name').fill('12 Elm Road')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Study', exact: true }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Skip details for now' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '12 Elm Road' })).toBeVisible()

  await page.getByRole('link', { name: 'Spaces' }).click()
  await page.getByRole('link', { name: /^Study/ }).click()
  await page.getByRole('button', { name: 'Edit room' }).click()
  await page.getByRole('radio', { name: 'First' }).click()
  await page.getByLabel('Length').fill('3')
  await page.getByLabel('Width').fill('2.5')
  await page.getByLabel('Ceiling').fill('2.4')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('status')).toContainText('Changes saved')
  await expect(page.getByText('First floor · 3.00 × 2.50 m (9′10″ × 8′2″) · 7.5 m² (81 ft²) · 2.40 m ceiling (7′10″)')).toBeVisible()
})

test('home details can be edited from Spaces', async ({ page }) => {
  await logIn(page, demo.email, demo.password)
  await page.getByRole('link', { name: 'Spaces' }).click()
  await page.getByRole('link', { name: 'Edit home details' }).click()
  await expect(page.getByLabel('Name')).toHaveValue(demo.house.name)
  await expect(page.getByRole('radio', { name: 'Semi-detached' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByLabel('Year built')).toHaveValue('1934')
  await page.getByLabel('Year built').fill('3000')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText(/Enter a year like 1930, up to \d{4}/)).toBeVisible()
  await page.getByRole('link', { name: 'Cancel' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Spaces' })).toBeVisible()
})
