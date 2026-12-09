import { expect, test } from '@playwright/test'

test.describe('Player', () => {
  test('sends a guest to the login before watching', async ({ page }) => {
    // title 1 is the movie Big Buck Bunny (database/schema.sql)
    await page.goto('/watch/1')

    await expect(page).toHaveURL('/login')
    await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible()
  })

  test('sends a user without a subscription to the plans', async ({ page }) => {
    // a new user never has a subscription
    const email = `e2e-player-${Date.now()}@streamia.test`

    await page.goto('/titles/1')
    await page.getByRole('link', { name: '▶ Play' }).click()

    // the guest goes to the login, and the sign up link keeps where they were going
    await expect(page).toHaveURL('/login')
    // inside <main>, because the navbar also has a "Sign up" link
    await page.getByRole('main').getByRole('link', { name: 'Sign up' }).click()

    await page.getByLabel('Name', { exact: true }).fill('Test')
    await page.getByLabel('Last name').fill('Playwright')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill('Password123')
    await page.getByRole('button', { name: 'Sign up' }).click()

    // after signing up it goes back to the player, the API answers 403 and the page sends them to the plans
    await expect(page).toHaveURL('/plans')
    await expect(page.getByRole('heading', { name: 'Basic' })).toBeVisible()
  })
})