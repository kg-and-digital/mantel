import { expect, test } from './test.ts'
import { CONTACT_DETAILS } from './fixtures.ts'
import { cards, demo, logIn, logInAsNewUser, startLog } from './helpers.ts'

test('add, find, edit and remove a contact', async ({ page }) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Contacts', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Contacts' })).toBeVisible()
  await expect(page.getByText('No contacts yet.')).toBeVisible()

  await page.getByRole('button', { name: 'Add contact' }).click()
  await page.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.getByText('Add the business name, like Warmhome Heating.')).toBeVisible()

  await page.getByLabel('Business name').fill('Clearflow Gutters')
  await page.getByLabel('Contact name').fill('Office')
  await page.getByLabel('Phone').fill('01632 960123')
  await page.getByLabel('Email').fill('hello@clearflow')
  await page.getByLabel('Website').fill('clearflow.example')
  await page.getByLabel('Address').fill('1 Example Street\nTestville')
  await page.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.getByText('Check the email address, like name@example.co.uk.')).toBeVisible()
  await page.getByLabel('Email').fill('hello@clearflow.example')
  await page.getByLabel('Email').press('Enter') // Enter saves, as in any form
  await expect(page.getByRole('status')).toContainText('Clearflow Gutters added to your contacts')

  const search = page.getByLabel('Search contacts')
  await search.fill('gutter')
  await page.getByRole('link', { name: /Clearflow Gutters/ }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Clearflow Gutters' })).toBeVisible()
  await expect(page.getByRole('link', { name: '01632 960123' })).toHaveAttribute('href', 'tel:01632960123')
  await expect(page.getByRole('link', { name: 'hello@clearflow.example' })).toHaveAttribute('href', 'mailto:hello@clearflow.example')
  const site = page.getByRole('link', { name: 'clearflow.example', exact: true })
  await expect(site).toHaveAttribute('href', 'https://clearflow.example')
  await expect(site).toHaveAttribute('rel', 'noopener noreferrer')
  await expect(page.getByText('Nothing logged with Clearflow Gutters yet.')).toBeVisible()

  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Business name').fill('Clearflow Gutters & Drains')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Clearflow Gutters & Drains' })).toBeVisible()

  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Records of their work stay in your logbook, without their name.')).toBeVisible()
  await page.getByRole('button', { name: 'Remove contact' }).click()
  await expect(page.getByRole('status')).toContainText('Clearflow Gutters & Drains removed')
  await expect(page.getByText('No contacts yet.')).toBeVisible()
})

test('pick a contact by searching, see their work, and keep the record if they go', async ({ page }) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Contacts', exact: true }).click()
  for (const name of ['Brightwire Electrical', 'Northgate Builders']) {
    await page.getByRole('button', { name: 'Add contact' }).click()
    await page.getByLabel('Business name').fill(name)
    await page.getByRole('button', { name: 'Save contact' }).click()
    await expect(page.getByRole('status')).toContainText(`${name} added`)
  }

  await startLog(page, 'Repair or fix')
  await page.getByLabel('Title').fill('Fuse box checked')
  await page.getByLabel('Cost (optional)').fill('80')
  const picker = page.getByRole('combobox', { name: 'Contractor or supplier' })
  await picker.fill('wire')
  await expect(page.getByRole('option')).toHaveText(['Brightwire Electrical', 'Add “wire” as a new contact'])
  await picker.press('Enter') // the first match; Enter never submits the record from here
  await expect(picker).toHaveValue('Brightwire Electrical')
  await expect(page.getByRole('heading', { level: 1, name: 'Repair or fix' })).toBeVisible()
  await page.getByRole('button', { name: 'Save record' }).click()

  const doneBy = page.getByRole('link', { name: 'Brightwire Electrical' })
  await expect(doneBy).toBeVisible()
  await doneBy.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Brightwire Electrical' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Fuse box checked/ })).toBeVisible()
  await expect(page.locator('dl').filter({ hasText: 'All time' })).toContainText('£80.00')

  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Remove contact' }).click()
  await expect(page.getByRole('status')).toContainText('Brightwire Electrical removed')
  await page.getByRole('link', { name: 'Timeline' }).first().click()
  await page.getByRole('link', { name: /Fuse box checked/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Fuse box checked' })).toBeVisible()
  await expect(page.getByText('Brightwire Electrical')).toHaveCount(0)
})

test('the demo logbook: existing contractors became contacts, with only this home’s work', async ({ page }) => {
  await logIn(page, demo.email, demo.password)
  await page.getByRole('link', { name: 'Contacts', exact: true }).click()
  await page.getByRole('link', { name: /Warmhome Heating Ltd/ }).click()

  const details = CONTACT_DETAILS['Warmhome Heating Ltd']
  await expect(page.getByRole('link', { name: details.phone! })).toBeVisible()
  const theirs = demo.entries.filter((e) => e.contractor === 'Warmhome Heating Ltd')
  await expect(cards(page)).toHaveCount(theirs.length)
  await expect(page.getByText(/Isolation marker/)).toHaveCount(0) // the neighbour's job with the same firm
})
