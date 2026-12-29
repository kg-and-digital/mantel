import { expect, test } from '@playwright/test'
import { makePdf, makePhoto } from './generate-files.ts'
import { cards, logInAsNewUser } from './helpers.ts'

test('uploads a resized photo and a PDF, then views them', async ({ page }) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Log work' }).click()
  await page.getByLabel('Title').fill('Boiler replaced')
  await page.getByRole('radio', { name: 'Improvement' }).click()

  const picker = page.locator('input[type="file"][multiple]')
  await picker.setInputFiles([
    { name: 'boiler.png', mimeType: 'image/png', buffer: makePhoto(['#B8B2A7', '#57534E'], 3200, 2400, 24) },
    { name: 'manual.pdf', mimeType: 'application/pdf', buffer: makePdf(['Boiler manual', 'Model X']) },
    { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('not allowed') },
  ])

  // Large photo is resized before upload; unsupported files are explained
  await expect(page.getByRole('listitem').filter({ hasText: 'boiler.png' })).toContainText(/Reduced from/)
  await expect(page.getByRole('listitem').filter({ hasText: 'manual.pdf' })).toContainText('Ready to add')
  await expect(page.getByRole('alert')).toContainText("notes.txt: This file type can't be added")

  await page.getByRole('button', { name: 'Save record' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Boiler replaced' })).toBeVisible()

  // Protected photo loads with a file token
  const photo = page.getByRole('img', { name: 'boiler.png' })
  await expect(photo).toHaveAttribute('src', /token=/)
  await expect.poll(() => photo.evaluate((img) => (img as unknown as { naturalWidth: number }).naturalWidth)).toBeGreaterThan(0)

  // Lightbox opens and closes
  await page.getByRole('button', { name: 'Open boiler.png' }).click()
  await expect(page.locator('.yarl__container')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.yarl__container')).toHaveCount(0)

  // PDF is listed with its size and a tokenised link
  const pdf = page.getByRole('link', { name: /manual\.pdf/ })
  await expect(pdf).toHaveAttribute('href', /token=/)
  await expect(pdf).toContainText(/\d+ (B|KB)/)

  // Timeline card shows a thumbnail
  await page.getByRole('link', { name: 'Timeline' }).first().click()
  await expect(cards(page).locator('img')).toHaveCount(1)
})

test('removes an attachment when editing', async ({ page }) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Log work' }).click()
  await page.getByLabel('Title').fill('Gutter photo')
  await page.getByRole('radio', { name: 'Maintenance' }).click()
  await page.locator('input[type="file"][multiple]').setInputFiles([
    { name: 'gutter.png', mimeType: 'image/png', buffer: makePhoto(['#A3B5A6', '#355044'], 800, 600) },
  ])
  await page.getByRole('button', { name: 'Save record' }).click()
  await expect(page.getByRole('img', { name: 'gutter.png' })).toBeVisible()

  await page.getByRole('link', { name: 'Edit' }).click()
  await page.getByRole('button', { name: 'Remove gutter.png' }).click()
  await expect(page.getByText('Will be removed when you save')).toBeVisible()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Gutter photo' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'gutter.png' })).toHaveCount(0)
})

test('the camera button only appears on touch devices', async ({ page }, testInfo) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Log work' }).click()
  const camera = page.getByRole('button', { name: 'Add photo' })
  if (testInfo.project.name === 'mobile') await expect(camera).toBeVisible()
  else await expect(camera).toBeHidden()
  await expect(page.getByRole('button', { name: 'Choose files' })).toBeVisible()
})
