import { test, expect } from '@playwright/test';

test.describe('Food Listing & Discovery E2E', () => {
  test('Donor publishes a surplus food listing and it appears in Discovery feed', async ({ page }) => {
    const uniqueTitle = `E2E Fresh Khichdi ${Date.now()}`;

    await page.goto('/login');
    await page.getByLabel('Email Address').fill('canteen@manit.ac.in');
    await page.getByLabel('Password').fill('MealRescue@2026');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL(/\/donor$/);
    await page.getByLabel('Food Title').fill(uniqueTitle);
    await page.getByLabel('Estimated Meals').fill('45');
    await page.locator('#donor-safety-confirm').check();
    await page.getByRole('button', { name: 'Publish Food Listing' }).click();

    await expect(page.getByText(uniqueTitle).first()).toBeVisible();

    await page.goto('/listings');
    await page.getByLabel('Search food listings').fill(uniqueTitle);
    await expect(page.getByRole('heading', { name: uniqueTitle })).toBeVisible();
  });
});
