import { expect, type Page } from '@playwright/test'
import { formatCost } from '../src/lib/format.ts'
import { DEMO_USERS, STANDARD_SPACES, fixtureDate } from './fixtures.ts'

export const demo = DEMO_USERS[0]
export const neighbour = DEMO_USERS[1]

export async function logIn(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await page.waitForURL((url) => url.pathname === '/' || url.pathname === '/setup') // a new home starts with setup
}

/**
 * Sign up a brand-new user through the API, give their home the standard spaces (as if they had been
 * through the setup screens), then log in through the UI. setup.spec.ts covers the setup screens themselves.
 */
export async function logInAsNewUser(page: Page, { setUp = true } = {}) {
  const email = `participant_e2e_${Date.now()}_${Math.random().toString(36).slice(2, 8)}@example.test`
  const password = 'e2e-password-123'
  const res = await page.request.post('/api/collections/users/records', {
    data: { email, password, passwordConfirm: password },
  })
  expect(res.ok()).toBe(true)
  if (setUp) {
    const auth = await page.request.post('/api/collections/users/auth-with-password', {
      data: { identity: email, password },
    })
    const headers = { Authorization: (await auth.json()).token as string }
    const list = await page.request.get('/api/collections/houses/records', { headers })
    const house = (await list.json()).items[0]
    for (const space of STANDARD_SPACES) {
      const created = await page.request.post('/api/collections/spaces/records', { headers, data: { house: house.id, ...space } })
      expect(created.ok()).toBe(true)
    }
    await page.request.patch(`/api/collections/houses/records/${house.id}`, { headers, data: { setup_complete: true } })
  }
  await logIn(page, email, password)
  return { email, password }
}

/** In the record form: type a name into the contact search and add it as a new contact. */
export async function addNewContact(page: Page, name: string) {
  await page.getByRole('combobox', { name: 'Contractor or supplier' }).fill(name)
  await page.getByRole('option', { name: `Add “${name}” as a new contact` }).click()
  await expect(page.getByLabel('Business name')).toHaveValue(name)
  await page.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.getByRole('combobox', { name: 'Contractor or supplier' })).toHaveValue(name)
}

/** Entry cards on the timeline. */
export function cards(page: Page) {
  return page.locator('main ol > li')
}

/** Expected spend figures for the demo household (optionally some of its records), from the fixtures. */
export function demoSpend(today = new Date(), include: (e: (typeof demo.entries)[number]) => boolean = () => true) {
  let all = 0
  let year = 0
  for (const e of demo.entries.filter(include)) {
    const pence = Math.round((e.cost ?? 0) * 100)
    all += pence
    if (fixtureDate(e, today).startsWith(`${today.getFullYear()}-`)) year += pence
  }
  return { allTime: formatCost(all / 100), thisYear: formatCost(year / 100) }
}

export function demoCount(space: string) {
  return demo.entries.filter((e) => e.space === space).length
}

/** Tap "Log work", then pick a tile on "What are you logging?". */
export async function startLog(page: Page, tile: 'Routine maintenance' | 'Repair or fix' | 'Project' | 'Note') {
  await page.getByRole('link', { name: 'Log work' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'What are you logging?' })).toBeVisible()
  await page.getByRole('button', { name: new RegExp(`^${tile}`) }).click()
  await expect(page.getByRole('heading', { level: 1, name: tile })).toBeVisible()
}

/** The space chips on the Log work form. */
export function spaceChip(page: Page, name: string) {
  return page.getByRole('radiogroup', { name: 'Space or system' }).getByRole('radio', { name, exact: true })
}
