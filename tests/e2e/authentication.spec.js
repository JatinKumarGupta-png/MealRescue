import { test, expect } from '@playwright/test';

test.describe('Authentication & Protected Routes E2E', () => {
  test('registers a new donor, accesses donor dashboard, and logs out', async ({ page }) => {
    const uniqueEmail = `e2e-donor-${Date.now()}@mealrescue.test`;

    await page.goto('/register');
    await page.getByLabel('Account Role').selectOption('DONOR');
    await page.getByLabel('Full Name').fill('E2E Donor User');
    await page.getByLabel('Email Address').fill(uniqueEmail);
    await page.getByLabel('Password (min 8 chars)').fill('Password@123');
    await page.getByRole('button', { name: 'Create Account' }).click();

    await expect(page).toHaveURL(/\/donor$/);
    await expect(page.getByRole('heading', { name: /Donor \/ Canteen Dashboard/i })).toBeVisible();

    await page.getByRole('button', { name: /Logout/i }).click();
    await expect(page.getByRole('link', { name: 'Login' })).toBeVisible();
    await page.goto('/donor');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('logs in with seeded NGO account and reaches NGO dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email Address').fill('coordinator@annadaanbhopal.org');
    await page.getByLabel('Password').fill('MealRescue@2026');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL(/\/ngo$/);
    await expect(page.getByRole('heading', { name: /NGO Dashboard/i })).toBeVisible();
    await expect(page.getByText('VERIFIED', { exact: true })).toBeVisible();
  });
});
