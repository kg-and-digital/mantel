import { expect, test } from '@playwright/test'
import { formatShortDate, todayISO } from '../src/lib/format.ts'
import { logInAsNewUser, spaceChip, startLog } from './helpers.ts'

test('log, view, edit and delete a record', async ({ page }) => {
  await logInAsNewUser(page)
  await startLog(page, 'Repair or fix')

  // The only required field left is explained calmly
  await page.getByRole('button', { name: 'Save record' }).click()
  await expect(page.getByText("Give this record a short title so it's easy to find later.")).toBeVisible()

  await page.getByLabel('Title').fill('Kitchen extractor replaced')
  await spaceChip(page, 'Kitchen').click()
  await page.getByRole('radio', { name: 'Someone else' }).click()
  await page.getByLabel('Notes').fill('Old motor burnt out.\n- Two new filters\n- Manual: https://example.com/manual')
  await page.getByLabel('Cost (optional)').fill('£1,250.50')
  await page.getByLabel('Contractor or supplier').fill('Brightwire Electrical')
  await page.getByRole('button', { name: 'Save record' }).click()

  await expect(page.getByRole('status')).toContainText(`Filed to Kitchen · ${formatShortDate(todayISO())}`)
  await expect(page.getByRole('heading', { level: 1, name: 'Kitchen extractor replaced' })).toBeVisible()
  await expect(page.getByText('£1,250.50')).toBeVisible()
  await expect(page.getByText('Brightwire Electrical')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Two new filters' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'https://example.com/manual' })).toHaveAttribute('target', '_blank')

  // Edit
  await page.getByRole('link', { name: 'Edit' }).click()
  await page.getByLabel('Title').fill('Kitchen extractor fan replaced')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('status')).toContainText('Changes saved')
  await expect(page.getByRole('heading', { level: 1, name: 'Kitchen extractor fan replaced' })).toBeVisible()

  // It's on the timeline
  await page.getByRole('link', { name: 'Timeline' }).first().click()
  await expect(page.getByRole('link', { name: /Kitchen extractor fan replaced/ })).toBeVisible()
  // Spend totals refresh after a save (the empty timeline was seen, and cached, at sign-up)
  const spend = page.locator('dl').filter({ hasText: 'This year' })
  await expect(spend).toContainText('£1,250.50')
  await page.getByRole('link', { name: /Kitchen extractor fan replaced/ }).click()

  // Delete
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Remove this record and its attached receipts?')).toBeVisible()
  await page.getByRole('button', { name: 'Remove record' }).click()
  await expect(page.getByRole('status')).toContainText('Record removed')
  await expect(page.getByText('Your house record starts here.')).toBeVisible()
  await expect(spend).toHaveCount(0)
})

test('invalid costs are explained', async ({ page }) => {
  await logInAsNewUser(page)
  await startLog(page, 'Routine maintenance')
  await page.getByLabel('Title').fill('Something')
  await page.getByLabel('Cost (optional)').fill('about fifty')
  await page.getByRole('button', { name: 'Save record' }).click()
  await expect(page.getByText('Enter the cost as a number, like 450 or 450.00.')).toBeVisible()
})

test('out-of-range costs and dates are explained', async ({ page }) => {
  await logInAsNewUser(page)
  await startLog(page, 'Routine maintenance')
  await page.getByLabel('Title').fill('Something')
  await page.getByLabel('Cost (optional)').fill('£20,000,000')
  await page.getByLabel('Date').fill('1850-06-01')
  await page.getByLabel('Guarantee until').fill('2150-01-01')
  await page.getByRole('button', { name: 'Save record' }).click()
  await expect(page.getByText('Costs go up to £10,000,000. Check the amount.')).toBeVisible()
  await expect(page.getByText('Use a date from 1900 up to a year from today.')).toBeVisible()
  await expect(page.getByText('Use a date between 1900 and 2100.')).toBeVisible()
  await expect(page).toHaveURL(/\/entries\/new/) // nothing saved
})
