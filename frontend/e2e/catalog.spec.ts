import { test, expect } from '@playwright/test'

// the catalog shows 15 titles per page and the seed has 16, so there is a page 2
test.describe('Catalog', () => {
  test('shows the titles and goes to the next page', async ({ page }) => {
    await page.goto('/catalog')

    await expect(page.getByRole('heading', { name: 'Catalog' })).toBeVisible()
    await expect(page.getByText(/Page 1 of \d+/)).toBeVisible()

    await page.getByRole('button', { name: 'Next' }).click()

    await expect(page.getByText(/Page 2 of \d+/)).toBeVisible()
    // on page 2 we can go back
    await expect(page.getByRole('button', { name: 'Previous' })).toBeEnabled()
  })
})
