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
  const yourRooms = page.getByRole('region', { name: /Your rooms/ })
  const names = () => yourRooms.getByRole('textbox').evaluateAll((els) => els.map((e) => (e as unknown as { value: string }).value))
  await expect.poll(names).toEqual(['Bedroom 1', 'Bedroom 2', 'Bathroom', 'Kitchen', 'Living room', 'Snug'])

  // Select all and Clear work per group; a room can be removed from the list
  const outside = page.getByRole('region', { name: 'Outside and storage' })
  await outside.getByRole('button', { name: 'Select all' }).click()
  await expect(outside.getByRole('button', { name: 'Garage' })).toHaveAttribute('aria-pressed', 'true')
  await outside.getByRole('button', { name: 'Clear' }).click()
  await expect(outside.getByRole('button', { name: 'Garage' })).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Remove Living room' }).click()
  await expect(page.getByRole('button', { name: 'Living room', exact: true })).toHaveAttribute('aria-pressed', 'false')

  // Rename to suit the house; names must be unique
  await page.getByLabel('Name for Bedroom 1').fill('Main bedroom')
  await page.getByLabel('Name for Bedroom 2').fill('Kitchen')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('Two rooms are called "Kitchen". Give one a different name.')).toBeVisible()
  await page.getByLabel('Name for Bedroom 2').fill("Children's room")

  // Back keeps what was entered
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByLabel('Name')).toHaveValue('Rose Cottage')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByLabel('Name for Bedroom 1')).toHaveValue('Main bedroom')
  await page.getByRole('button', { name: 'Continue' }).click()

  // 3. Systems
  await expect(page.getByText('Step 3 of 4')).toBeVisible()
  await page.getByRole('button', { name: 'Heating & Gas', exact: true }).click()
  await page.getByLabel('Another system').fill('Water softener')
  await page.getByRole('button', { name: 'Add' }).click()
  const yourSystems = page.getByRole('region', { name: /Your systems/ })
  await expect(yourSystems.getByLabel('Name for Water softener')).toHaveValue('Water softener')
  // Removing is a clear × button, not a tap on the name
  await yourSystems.getByRole('button', { name: 'Remove Water softener' }).click()
  await expect(yourSystems.getByLabel('Name for Water softener')).toHaveCount(0)
  await page.getByLabel('Another system').fill('Water softener')
  await page.getByRole('button', { name: 'Add' }).click()
  // A system can't share a room's name
  await yourSystems.getByLabel('Name for Water softener').fill('Kitchen')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('Two spaces are called "Kitchen". Give one a different name.')).toBeVisible()
  await yourSystems.getByLabel('Name for Water softener').fill('Water softener')
  await page.getByRole('button', { name: 'Continue' }).click()

  // 4. Room details
  await expect(page.getByText('Step 4 of 4')).toBeVisible()
  const kitchen = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Kitchen' }) })
  await kitchen.getByLabel('Length').fill('4.2')
  await kitchen.getByLabel('Width').fill('3.6')
  await expect(kitchen).toContainText('13′9″')
  const main = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Main bedroom' }) })
  await main.getByLabel('Length').fill('four')
  await page.getByRole('button', { name: 'Finish' }).click()
  await expect(main.getByText('Enter sizes in metres, like 4.2 or 3.65 (up to 100).')).toBeVisible()
  await main.getByLabel('Length').fill('')
  await page.getByRole('button', { name: 'Finish' }).click()

  await expect(page.getByRole('status')).toContainText('Welcome to Rose Cottage')
  await expect(page.getByRole('heading', { level: 1, name: 'Rose Cottage' })).toBeVisible()

  // Only what was picked exists
  await page.getByRole('link', { name: 'Spaces' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Spaces' })).toBeVisible()
  for (const name of ['Main bedroom', "Children's room", 'Bathroom', 'Kitchen', 'Snug', 'Heating & Gas', 'Water softener']) {
    await expect(page.getByRole('link', { name: new RegExp(`^${name}`) })).toBeVisible()
  }
  await expect(page.getByRole('link', { name: /^Plumbing/ })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /^Living room/ })).toHaveCount(0)

  await page.getByRole('link', { name: /^Kitchen/ }).click()
  await expect(page.getByText('4.20 × 3.60 m (13′9″ × 11′10″) · 15.1 m² (163 ft²)')).toBeVisible()
  await expect(page.getByText(/floor/i)).toHaveCount(0)

  // Setup is done: going back to it leads home
  await page.goto('/setup')
  await expect(page).toHaveURL(/\/$/)
})

test('room details can be skipped in setup and added later', async ({ page }) => {
  await logInAsNewUser(page, { setUp: false })
  await page.getByLabel('Name').fill('12 Elm Road')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Kitchen', exact: true }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Skip details for now' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '12 Elm Road' })).toBeVisible()

  await page.getByRole('link', { name: 'Spaces' }).click()
  await page.getByRole('link', { name: /^Kitchen/ }).click()
  await page.getByRole('button', { name: 'Edit room' }).click()
  await page.getByLabel('Length').fill('3')
  await page.getByLabel('Width').fill('2.5')
  await page.getByLabel('Ceiling').fill('2.4')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('status')).toContainText('Changes saved')
  await expect(page.getByText('3.00 × 2.50 m (9′10″ × 8′2″) · 7.5 m² (81 ft²) · 2.40 m ceiling (7′10″)')).toBeVisible()
})

test('home details are shown and checked in Settings', async ({ page }) => {
  await logIn(page, demo.email, demo.password)
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
  await expect(page.getByLabel('Name')).toHaveValue(demo.house.name)
  await expect(page.getByRole('radio', { name: 'Semi-detached' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByLabel('Year built')).toHaveValue('1934')
  await page.getByLabel('Year built').fill('3000')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText(/Enter a year like 1930, up to \d{4}/)).toBeVisible()
})

test('home details can be changed in Settings', async ({ page }) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByLabel('Name').fill('Hazel Cottage')
  await page.getByRole('radio', { name: 'Bungalow' }).click()
  await page.getByLabel('Year built').fill('1961')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('status')).toContainText('Home details saved')
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Bungalow' })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('link', { name: 'Timeline' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Hazel Cottage' })).toBeVisible()
})
