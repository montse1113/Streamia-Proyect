import { test, expect } from '@playwright/test'

test.describe('Auth', () => {
  test('shows an error with a wrong password', async ({ page }) => {
    await page.goto('/login')

    await page.getByLabel('Email').fill('andrea@streamia.test')
    await page.getByLabel('Password').fill('WrongPassword1')
    await page.getByRole('button', { name: 'Log in' }).click()

    // the API answers 401 and the page shows its message
    await expect(page.getByRole('alert')).toHaveText('The email or password is incorrect.')
    await expect(page).toHaveURL('/login')
  })

  test('signs up a new user and logs in', async ({ page }) => {
    // a new email on every run, so the test does not depend on old data
    const email = `e2e-${Date.now()}@streamia.test`

    await page.goto('/register')

    await page.getByLabel('Name', { exact: true }).fill('Test')
    await page.getByLabel('Last name').fill('Playwright')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill('Password123')
    await page.getByRole('button', { name: 'Sign up' }).click()

    // after signing up the page logs in and goes to the catalog
    await expect(page).toHaveURL('/catalog')
    await expect(page.getByText('Hi, Test')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible()
  })
})
