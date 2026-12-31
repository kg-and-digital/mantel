import { expect, test } from './test.ts'
import { demo, logIn } from './helpers.ts'

test('signed-out visitors are sent to log in', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Mantel' })).toBeVisible()
})

test('sign up, log out and log back in', async ({ page }) => {
  const email = `participant_e2e_signup_${Date.now()}@example.test`
  await page.goto('/login')
  await page.getByRole('button', { name: 'Create an account' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('e2e-password-123')
  await page.getByRole('button', { name: 'Create account' }).click()

  // A new account starts by setting up its home (setup.spec.ts goes through it).
  await expect(page.getByRole('heading', { level: 1, name: 'Set up your home' })).toBeVisible()

  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/\/login$/)

  await logIn(page, email, 'e2e-password-123')
  await expect(page.getByRole('heading', { level: 1, name: 'Set up your home' })).toBeVisible()
})

test('a wrong password gets a calm message', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill(demo.email)
  await page.getByLabel('Password').fill('not-the-password')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText("That email and password don't match. Check them and try again.")
})

test('short passwords are explained before sign-up', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Create an account' }).click()
  await page.getByLabel('Email').fill('participant_e2e_short@example.test')
  await page.getByLabel('Password').fill('short')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('alert')).toContainText('at least 8 characters')
})
