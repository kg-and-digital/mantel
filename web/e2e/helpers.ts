import { expect, type Page } from '@playwright/test'
import { formatCost } from '../src/lib/format.ts'
import { DEMO_USERS, fixtureDate } from './fixtures.ts'

export const demo = DEMO_USERS[0]
export const neighbour = DEMO_USERS[1]

export async function logIn(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await page.waitForURL('/')
}

/** Sign up a brand-new user through the API, then log in through the UI. */
export async function logInAsNewUser(page: Page) {
  const email = `participant_e2e_${Date.now()}_${Math.random().toString(36).slice(2, 8)}@example.test`
  const password = 'e2e-password-123'
  const res = await page.request.post('/api/collections/users/records', {
    data: { email, password, passwordConfirm: password },
  })
  expect(res.ok()).toBe(true)
  await logIn(page, email, password)
  return { email, password }
}

/** Entry cards on the timeline. */
export function cards(page: Page) {
  return page.locator('main ol > li')
}

/** Expected spend figures for the demo household, from the fixtures. */
export function demoSpend(today = new Date()) {
  let all = 0
  let year = 0
  for (const e of demo.entries) {
    const pence = Math.round((e.cost ?? 0) * 100)
    all += pence
    if (fixtureDate(e, today).startsWith(`${today.getFullYear()}-`)) year += pence
  }
  return { allTime: formatCost(all / 100), thisYear: formatCost(year / 100) }
}

export function demoCount(space: string) {
  return demo.entries.filter((e) => e.space === space).length
}
