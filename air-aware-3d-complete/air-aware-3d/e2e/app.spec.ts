import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('AirAware 3D End-to-End User Journeys & Accessibility', () => {
  test('1-12 & 15: Core navigation, city search, dashboard, map 2D/3D, analytics, prediction, detective, health, AERO AI', async ({ page }) => {
    // 1. Open homepage
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /AIR AWARE/i })).toBeVisible();

    // Run axe accessibility check on homepage
    const homeAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const seriousViolations = homeAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(seriousViolations).toEqual([]);

    // 2. Search Pune
    const searchInput = page.locator('#city-search-input');
    await searchInput.fill('Pune');
    await page.getByRole('option', { name: /Pune/i }).first().click();

    // 3 & 4. Open Pune's air-quality dashboard & view monitoring stations
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: /Pune/i })).toBeVisible();
    await expect(page.getByText(/Monitoring Station & Source/i)).toBeVisible();
    await expect(page.getByText(/Individual Pollutant Breakdown/i)).toBeVisible();

    // 5. Select another city (Mumbai)
    await page.locator('#city-search-input').fill('Mumbai');
    await page.getByRole('option', { name: /^Mumbai/i }).first().click();
    await expect(page.getByRole('heading', { name: /Mumbai/i })).toBeVisible();

    // 6 & 7. Open pollution map and switch between 2D and 3D views
    await page.getByRole('link', { name: 'India Map' }).click();
    await expect(page).toHaveURL(/\/map/);
    await expect(page.getByRole('heading', { name: /India & Maharashtra Live Pollution Map/i })).toBeVisible();
    await page.getByRole('button', { name: '3D Globe' }).click();
    await expect(page.getByText(/Interactive 3D Earth/i)).toBeVisible();
    await page.getByRole('button', { name: '2D Map' }).click();
    await page.getByRole('button', { name: 'Maharashtra Focus' }).click();

    // 8. View AQI history & Analytics
    await page.getByRole('link', { name: 'Analytics' }).click();
    await expect(page).toHaveURL(/\/analytics/);
    await expect(page.getByRole('heading', { name: /Air Quality Analytics/i })).toBeVisible();
    await page.getByRole('button', { name: '7 Days' }).click();
    await page.getByRole('button', { name: '24 Hours' }).click();

    // 9. Open prediction dashboard
    await page.getByRole('link', { name: 'Prediction' }).click();
    await expect(page).toHaveURL(/\/predict/);
    await expect(page.getByRole('heading', { name: /Air Quality Prediction Engine/i })).toBeVisible();
    await expect(page.getByText(/\+24 Hours/i)).toBeVisible();

    // 10. Use Pollution Detective
    await page.getByRole('link', { name: 'Detective' }).click();
    await expect(page).toHaveURL(/\/detective/);
    await expect(page.getByRole('heading', { name: /POLLUTION DETECTIVE/i })).toBeVisible();
    await expect(page.getByText(/Scientific Evidence Distinction/i)).toBeVisible();

    // 11. Open Health Awareness Center
    await page.getByRole('link', { name: 'Health', exact: true }).click();
    await expect(page).toHaveURL(/\/health/);
    await expect(page.getByRole('heading', { name: /BREATHE SAFE/i })).toBeVisible();
    await page.getByRole('tab', { name: 'People with Asthma' }).click();
    await expect(page.getByText(/reliever inhaler/i)).toBeVisible();

    // 12. Ask AERO AI a question
    await page.getByRole('link', { name: 'AERO AI', exact: true }).click();
    await expect(page).toHaveURL(/\/assistant/);
    await page.getByRole('button', { name: 'What is PM2.5?' }).click();
    await expect(page.getByText(/fine inhalable particulate matter/i)).toBeVisible();

    // Also verify Maharashtra Explorer & City Comparison
    await page.getByRole('link', { name: 'Maharashtra', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Lonavala' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Shirur' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Shikrapur' })).toBeVisible();

    await page.getByRole('link', { name: 'Compare', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Indian City Air Quality Comparison/i })).toBeVisible();
  });

  test('13: Register user and submit a citizen pollution report', async ({ page }) => {
    await page.goto('/profile');
    await page.getByRole('button', { name: 'Create Account' }).click();

    const uniqueEmail = `e2e_${Date.now()}@airaware.test`;
    await page.locator('#auth-name').fill('Playwright Citizen');
    await page.locator('#auth-email').fill(uniqueEmail);
    await page.locator('#auth-password').fill('CitizenPass123!');
    await page.getByRole('button', { name: 'Create Citizen Account' }).click();
    await expect(page.getByText('Playwright Citizen')).toBeVisible();

    await page.getByRole('link', { name: 'Citizen Air' }).click();
    await expect(page).toHaveURL(/\/community/);
    await page.locator('#report-location').fill('Kothrud Depot Circle');
    await page.locator('#report-desc').fill('Observed visible road dust and smoke plume near junction.');
    await page.getByRole('button', { name: 'Submit Citizen Report' }).click();
    await expect(page.getByText(/marked as Unverified/i)).toBeVisible();
    await expect(page.getByText(/Kothrud Depot Circle/i).first()).toBeVisible();
  });

  test('14: Mobile navigation drawer works cleanly', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const menuBtn = page.getByRole('button', { name: /Open navigation menu/i });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();
    await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Live AQI' }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });
});
