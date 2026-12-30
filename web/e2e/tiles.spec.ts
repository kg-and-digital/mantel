import { expect, test } from '@playwright/test'
import { demo, logIn, logInAsNewUser, spaceChip, startLog } from './helpers.ts'

test('the picker offers four helper tiles', async ({ page }) => {
  await logInAsNewUser(page)
  await page.getByRole('link', { name: 'Log work' }).click()
  for (const name of [
    'Routine maintenance Services and regular upkeep',
    'Repair or fix Something broken, put right',
    'Project Improvements, alterations, extensions',
    'Note Something noticed, or to remember',
  ]) {
    await expect(page.getByRole('button', { name })).toBeVisible()
  }
})

test('tiles preset the routine flag; fields follow the category', async ({ page }) => {
  await logInAsNewUser(page)

  await startLog(page, 'Routine maintenance')
  await expect(page.getByText('Maintenance', { exact: true })).toBeVisible() // category badge
  await expect(page.getByLabel('Routine upkeep')).toBeChecked()
  await expect(page.getByLabel('Guarantee until')).toBeVisible()

  await page.getByRole('link', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: /^Repair or fix/ }).click()
  await expect(page.getByText('Maintenance', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Routine upkeep')).not.toBeChecked()

  await page.getByRole('link', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: /^Project/ }).click()
  await expect(page.getByText('Project', { exact: true })).toBeVisible() // category badge
  await expect(page.getByLabel('Guarantee until')).toBeVisible()
  await expect(page.getByText('Drawings, approvals and completion certificates')).toBeVisible()
  await expect(page.getByLabel('Routine upkeep')).toHaveCount(0)

  await page.getByRole('link', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: /^Note/ }).click()
  await expect(page.getByLabel('Cost (optional)')).toHaveCount(0)
  await expect(page.getByLabel('Contractor or supplier')).toHaveCount(0)
  await expect(page.getByLabel('Notes')).toBeVisible()
})

test('a repair is saved as non-routine maintenance and reopens as a repair', async ({ page }) => {
  await logInAsNewUser(page)
  await startLog(page, 'Repair or fix')
  await page.getByLabel('Title').fill('Leaking kitchen tap')
  await page.getByRole('radio', { name: 'I did' }).click()
  await expect(page.getByLabel('Contractor or supplier')).toHaveCount(0) // "I did" hides it
  await page.getByRole('button', { name: 'Save record' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Leaking kitchen tap' })).toBeVisible()
  await expect(page.getByText('Maintenance', { exact: true })).toBeVisible()
  await expect(page.getByText('Routine', { exact: true })).toHaveCount(0)
  await expect(page.locator('dl')).toContainText('I did it')

  await page.getByRole('link', { name: 'Edit' }).click()
  await expect(page.getByRole('radio', { name: 'Maintenance' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByLabel('Routine upkeep')).not.toBeChecked()
})

test('leaving a new form discards what was typed', async ({ page }) => {
  await logInAsNewUser(page)
  const typeSomething = async () => {
    await page.getByLabel('Title').fill('Half-written record')
    await page.getByLabel('Cost (optional)').fill('99')
  }

  // Back to the tiles
  await startLog(page, 'Repair or fix')
  await typeSomething()
  await page.getByRole('link', { name: 'Back', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'What are you logging?' })).toBeVisible()
  await page.getByRole('button', { name: /^Repair or fix/ }).click()
  await expect(page.getByLabel('Title')).toHaveValue('')
  await expect(page.getByLabel('Cost (optional)')).toHaveValue('')

  // The browser's back button
  await typeSomething()
  await page.goBack()
  await page.getByRole('button', { name: /^Repair or fix/ }).click()
  await expect(page.getByLabel('Title')).toHaveValue('')

  // Cancel, then start again
  await typeSomething()
  await page.getByRole('link', { name: 'Cancel' }).click()
  await startLog(page, 'Repair or fix')
  await expect(page.getByLabel('Title')).toHaveValue('')
})

test('editing a record can change its category; hidden fields are dropped', async ({ page }) => {
  await logInAsNewUser(page)
  await startLog(page, 'Repair or fix')
  await page.getByLabel('Title').fill('Damp patch by the loft hatch')
  await page.getByLabel('Cost (optional)').fill('120')
  await page.getByLabel('Contractor or supplier').fill('Dryline Damp Ltd')
  await page.getByRole('button', { name: 'Save record' }).click()
  await expect(page.getByText('£120.00')).toBeVisible()

  await page.getByRole('link', { name: 'Edit' }).click()
  await expect(page.getByRole('button', { name: 'Change type' })).toHaveCount(0)
  await page.getByRole('radio', { name: 'Note' }).click()
  await page.getByRole('radio', { name: 'Note' }).click() // a category is required: tapping again keeps it
  await expect(page.getByRole('radio', { name: 'Note' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByLabel('Cost (optional)')).toHaveCount(0)
  await page.getByRole('button', { name: 'Save changes' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Damp patch by the loft hatch' })).toBeVisible()
  await expect(page.getByText('Note', { exact: true })).toBeVisible()
  await expect(page.getByText('£120.00')).toHaveCount(0)
  await expect(page.getByText('Dryline Damp Ltd')).toHaveCount(0)
})

test('project details are saved and shown', async ({ page }) => {
  await logInAsNewUser(page)
  await startLog(page, 'Project')
  await page.getByLabel('Title').fill('Loft conversion')
  await page.getByRole('radio', { name: 'Someone else' }).click()
  await page.getByLabel('Contractor or supplier').fill('Skyline Lofts')
  await page.getByLabel('Guarantee until').fill('2036-05-31')
  await page.getByRole('button', { name: 'Save record' }).click()

  const facts = page.locator('dl')
  await expect(facts).toContainText('Skyline Lofts')
  await expect(facts).toContainText('31 MAY 2036')
  await expect(page.getByText('Project', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Edit' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Edit record' })).toBeVisible()
  await expect(page.getByLabel('Guarantee until')).toHaveValue('2036-05-31')
})

test('a routine service shows its tag and who did it', async ({ page }) => {
  await logIn(page, demo.email, demo.password)
  await page.getByRole('link', { name: /Annual boiler service/ }).first().click()
  await expect(page.getByText('Routine', { exact: true })).toBeVisible()
  await expect(page.locator('dl')).toContainText('Warmhome Heating Ltd')
})

test('spaces are picked with chips; tapping again returns to the whole house', async ({ page }) => {
  await logInAsNewUser(page)
  await startLog(page, 'Note')
  const group = page.getByRole('radiogroup', { name: 'Space or system' })
  await expect(group.getByText('Rooms')).toBeVisible()
  await expect(group.getByText('Systems')).toBeVisible()
  await expect(spaceChip(page, 'Whole house')).toHaveAttribute('aria-checked', 'true')

  await spaceChip(page, 'Heating').click()
  await expect(spaceChip(page, 'Heating')).toHaveAttribute('aria-checked', 'true')
  await expect(spaceChip(page, 'Whole house')).toHaveAttribute('aria-checked', 'false')

  await spaceChip(page, 'Heating').click()
  await expect(spaceChip(page, 'Whole house')).toHaveAttribute('aria-checked', 'true')

  await spaceChip(page, 'Bathroom').click()
  await page.getByLabel('Title').fill('Grout looking tired')
  await page.getByRole('button', { name: 'Save record' }).click()
  await expect(page.getByRole('status')).toContainText('Filed to Bathroom')
})
