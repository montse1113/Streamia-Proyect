import { test, expect } from '@playwright/test'

test.describe('Plans', () => {
  test('shows the plans and sends a guest to the login before subscribing', async ({ page }) => {
    await page.goto('/plans')

    // the three plans come from the API
    await expect(page.getByRole('heading', { name: 'Basic' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Subscribe' })).toHaveCount(3)

    // without a session the user can not subscribe, so the page goes to the login
    await page.getByRole('button', { name: 'Subscribe' }).first().click()

    await expect(page).toHaveURL('/login')
    await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible()
  })
})
