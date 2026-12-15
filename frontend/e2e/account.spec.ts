import { expect, test } from '@playwright/test'

test.describe('Account', () => {
  test('a new user signs up from the account page and has no plan yet', async ({ page }) => {
    // a new user never has a subscription or payments
    const email = `e2e-account-${Date.now()}@streamia.test`

    // without a session the account page sends the guest to the login
    await page.goto('/account')
    await expect(page).toHaveURL('/login')

    // inside <main>, because the navbar also has a "Sign up" link
    await page.getByRole('main').getByRole('link', { name: 'Sign up' }).click()
    await page.getByLabel('Name', { exact: true }).fill('Test')
    await page.getByLabel('Last name').fill('Playwright')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill('Password123')
    await page.getByRole('button', { name: 'Sign up' }).click()

    // after signing up it goes back to the account page
    await expect(page).toHaveURL('/account')
    await expect(page.getByRole('heading', { name: 'My account' })).toBeVisible()
    await expect(page.getByText("You don't have a subscription yet.")).toBeVisible()
    await expect(page.getByText('You have no payments yet.')).toBeVisible()

    // the navbar shows the link to the account
    await expect(page.getByRole('link', { name: 'My account' })).toBeVisible()
  })
})