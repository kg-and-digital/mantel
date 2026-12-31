import { expect, test, type Page } from './test.ts'
import { demo, logIn } from './helpers.ts'

const html = (page: Page) => page.locator('html')
const LIGHT = 'rgb(248, 245, 240)' // Warm Alabaster
const DARK = 'rgb(26, 21, 18)' // walnut near-black

test('dark mode follows the device, and Settings can override it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await logIn(page, demo.email, demo.password)
  await expect(html(page)).toHaveCSS('background-color', DARK)

  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('radio', { name: 'System' })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('radio', { name: 'Light' }).click()
  await expect(html(page)).toHaveCSS('background-color', LIGHT)

  // The choice is remembered, and applied before the page draws
  await page.reload()
  await expect(html(page)).toHaveCSS('background-color', LIGHT)
  await expect(page.getByRole('radio', { name: 'Light' })).toHaveAttribute('aria-checked', 'true')

  // Back to following the device
  await page.getByRole('radio', { name: 'System' }).click()
  await expect(html(page)).toHaveCSS('background-color', DARK)
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(html(page)).toHaveCSS('background-color', LIGHT)

  await page.getByRole('radio', { name: 'Dark' }).click()
  await expect(html(page)).toHaveCSS('background-color', DARK)
  await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute('content', '#1A1512')
})

test('selected chips stay readable in dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await logIn(page, demo.email, demo.password)
  await page.getByRole('button', { name: 'Project', exact: true }).click()
  const chip = page.getByRole('button', { name: 'Project', exact: true })
  await expect(chip).toHaveAttribute('aria-pressed', 'true')
  // Light chip, dark text: never white on a light background
  await expect(chip).toHaveCSS('color', DARK)
})
