import { expect, test } from '@playwright/test'
import { formatShortDate, todayISO } from '../src/lib/format.ts'
import { logInAsNewUser } from './helpers.ts'

test('log, view, edit and delete a record', async ({ page }) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Log work' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Log work' })).toBeVisible()

  // Required fields are explained calmly
  await page.getByRole('button', { name: 'Save record' }).click()
  await expect(page.getByText("Give this record a short title so it's easy to find later.")).toBeVisible()
  await expect(page.getByText("Choose the kind of work so it's easy to filter later.")).toBeVisible()

  await page.getByLabel('Title').fill('Kitchen extractor replaced')
  await page.getByRole('radio', { name: 'Repair' }).click()
  await page.getByLabel('Space or system').selectOption({ label: 'Kitchen' })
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
  await page.getByRole('link', { name: /Kitchen extractor fan replaced/ }).click()

  // Delete
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Remove this record and its attached receipts?')).toBeVisible()
  await page.getByRole('button', { name: 'Remove record' }).click()
  await expect(page.getByRole('status')).toContainText('Record removed')
  await expect(page.getByText('Your house record starts here.')).toBeVisible()
})

test('invalid costs are explained', async ({ page }) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Log work' }).click()
  await page.getByLabel('Title').fill('Something')
  await page.getByRole('radio', { name: 'Other' }).click()
  await page.getByLabel('Cost (optional)').fill('about fifty')
  await page.getByRole('button', { name: 'Save record' }).click()
  await expect(page.getByText('Enter the cost as a number, like 450 or 450.00.')).toBeVisible()
})
