import { test, expect } from '@playwright/test';

test.describe('Complete End-to-End Food Rescue Workflow', () => {
  test('Donor -> Verified NGO Request -> Atomic Accept -> Volunteer Pickup & Delivery -> Dynamic Impact', async ({
    browser,
  }) => {
    const uniqueTitle = `E2E Full Rescue ${Date.now()}`;

    // Check baseline Impact count
    const publicContext = await browser.newContext();
    const publicPage = await publicContext.newPage();
    await publicPage.goto('/impact');
    await expect(publicPage.getByRole('heading', { name: /Real-Time Impact Analytics/i })).toBeVisible();
    await publicContext.close();

    // 1. Donor logs in and publishes listing
    const donorCtx = await browser.newContext();
    const donorPage = await donorCtx.newPage();
    await donorPage.goto('/login');
    await donorPage.getByLabel('Email Address').fill('canteen@manit.ac.in');
    await donorPage.getByLabel('Password').fill('MealRescue@2026');
    await donorPage.getByRole('button', { name: 'Sign In' }).click();
    await expect(donorPage).toHaveURL(/\/donor$/);

    await donorPage.getByLabel('Food Title').fill(uniqueTitle);
    await donorPage.getByLabel('Estimated Meals').fill('55');
    await donorPage.locator('#donor-safety-confirm').check();
    await donorPage.getByRole('button', { name: 'Publish Food Listing' }).click();
    await expect(donorPage.getByText(uniqueTitle).first()).toBeVisible();

    // 2. Verified NGO discovers listing and submits rescue request
    const ngoCtx = await browser.newContext();
    const ngoPage = await ngoCtx.newPage();
    await ngoPage.goto('/login');
    await ngoPage.getByLabel('Email Address').fill('coordinator@annadaanbhopal.org');
    await ngoPage.getByLabel('Password').fill('MealRescue@2026');
    await ngoPage.getByRole('button', { name: 'Sign In' }).click();
    await expect(ngoPage).toHaveURL(/\/ngo$/);

    await ngoPage.goto('/listings');
    await ngoPage.getByLabel('Search food listings').fill(uniqueTitle);
    await expect(ngoPage.getByRole('heading', { name: uniqueTitle })).toBeVisible();
    const listingCard = ngoPage
      .locator('.rounded-xl', { hasText: uniqueTitle })
      .filter({ has: ngoPage.getByRole('button', { name: 'Request Rescue' }) })
      .first();
    await listingCard.getByRole('button', { name: 'Request Rescue' }).click();
    await expect(ngoPage.getByText(/Rescue request submitted/i)).toBeVisible();

    // 3. Donor accepts incoming request atomically
    await donorPage.goto('/requests');
    const donorCard = donorPage
      .locator('.rounded-xl', { hasText: uniqueTitle })
      .filter({ has: donorPage.getByRole('button', { name: 'Accept' }) })
      .first();
    await donorCard.getByRole('button', { name: 'Accept' }).click();
    await expect(donorPage.getByText(/accepted/i).first()).toBeVisible();

    // 4. NGO assigns volunteer (Rohan Verma)
    await ngoPage.goto('/requests');
    const ngoCard = ngoPage
      .locator('.rounded-xl', { hasText: uniqueTitle })
      .filter({ has: ngoPage.getByRole('button', { name: 'Assign Volunteer' }) })
      .first();
    const volunteerSelect = ngoCard.getByLabel('Select volunteer');
    const rohanValue = await volunteerSelect
      .locator('option', { hasText: 'Rohan Verma' })
      .getAttribute('value');
    await volunteerSelect.selectOption(rohanValue);
    await ngoCard.getByRole('button', { name: 'Assign Volunteer' }).click();
    await expect(ngoPage.getByText(/Volunteer assigned/i)).toBeVisible();

    // 5. Volunteer marks PICKED_UP then DELIVERED
    const volCtx = await browser.newContext();
    const volPage = await volCtx.newPage();
    await volPage.goto('/login');
    await volPage.getByLabel('Email Address').fill('rohan.volunteer@mealrescue.org');
    await volPage.getByLabel('Password').fill('MealRescue@2026');
    await volPage.getByRole('button', { name: 'Sign In' }).click();
    await expect(volPage).toHaveURL(/\/volunteer$/);

    const volCard = volPage.locator('.rounded-xl', { hasText: uniqueTitle }).first();
    await volCard.getByRole('button', { name: 'Mark Picked Up' }).click();
    await expect(volCard.getByText('PICKED_UP', { exact: true })).toBeVisible();

    await volCard.getByRole('button', { name: 'Mark Delivered' }).click();
    await expect(volCard.getByText('DELIVERED', { exact: true })).toBeVisible();

    // 6. Verify Impact Analytics reflects the delivered listing
    await volPage.goto('/impact');
    await expect(volPage.getByText(uniqueTitle)).toBeVisible();

    await donorCtx.close();
    await ngoCtx.close();
    await volCtx.close();
  });
});
