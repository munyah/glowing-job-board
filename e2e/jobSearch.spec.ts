import { test, expect } from '@playwright/test'

test.describe('Job Search', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('happy path: search returns results or empty state', async ({ page }) => {
    await page.selectOption('#originTown', { index: 1 }) // pick first available town
    await page.click('button:has-text("Search")')
    // Wait for loading skeletons to appear then disappear, OR for results/empty state directly
    // Use Promise.race: either we get article cards or we get the "no jobs found" message
    await Promise.race([
      page.locator('article').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {}),
      page.getByText(/no jobs found/i).waitFor({ state: 'visible', timeout: 20000 }).catch(() => {}),
    ])
    // Either cards or empty state is acceptable
    const cards = await page.locator('article').count()
    const empty = await page.getByText(/no jobs found/i).isVisible().catch(() => false)
    expect(cards > 0 || empty).toBe(true)
  })

  test('visa filter: sponsored only toggle is functional', async ({ page }) => {
    await page.check('#sponsorOnly')
    await expect(page.locator('#sponsorOnly')).toBeChecked()
    await page.click('button:has-text("Search")')
    // Wait for loading to finish (skeletons gone) or empty state
    await Promise.race([
      page.locator('article').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {}),
      page.getByText(/no jobs found/i).waitFor({ state: 'visible', timeout: 20000 }).catch(() => {}),
    ])
    // All visible job cards should not show non-sponsored results
    const nonSponsoredBadge = page.locator('article:not(:has-text("Sponsorship Confirmed"))')
    const count = await nonSponsoredBadge.count()
    expect(count).toBe(0) // either sponsored cards or zero cards
  })

  test('empty state: very high salary shows no results message', async ({ page }) => {
    await page.fill('#minSalary', '9999999')
    await page.click('button:has-text("Search")')
    await expect(page.getByText(/no jobs found matching your criteria/i)).toBeVisible({ timeout: 20000 })
  })

  test('dark mode: toggle switches theme class', async ({ page }) => {
    // Force light mode first
    await page.evaluate(() => document.documentElement.classList.remove('dark'))
    await page.click('button[aria-label="Toggle theme"]')
    await expect(page.locator('html')).toHaveClass(/dark/, { timeout: 3000 })
  })
})
