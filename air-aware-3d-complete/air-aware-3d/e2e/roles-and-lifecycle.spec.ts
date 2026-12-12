import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const QA_MOD_EMAIL = process.env.QA_MOD_EMAIL || 'moderator@airaware.test';
const QA_MOD_PASS = process.env.QA_MOD_PASSWORD || 'ModeratorPass123!';
const QA_ADMIN_EMAIL = process.env.QA_ADMIN_EMAIL || 'admin@airaware.test';
const QA_ADMIN_PASS = process.env.QA_ADMIN_PASSWORD || 'AdminPass123!';

test.describe('100% Role-Based Login-to-Logout & Full Website Content Suite', () => {
  test('Complete lifecycle: Guest -> Citizen (all 15 pages + logout) -> Moderator (moderate + logout) -> Admin (role mgmt + reject + logout)', async ({ page }) => {
    test.setTimeout(120_000);

    // =========================================================================
    // PHASE 1: GUEST (UNAUTHENTICATED) ACCESS & RESTRICTIONS
    // =========================================================================
    await page.goto('/community');
    await expect(page.getByText(/Authentication is required/i)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign In or Register' })).toBeVisible();

    await page.goto('/profile');
    await expect(page.getByRole('button', { name: 'Sign In', exact: true }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: /Admin User & Role Management/i })).toHaveCount(0);

    // =========================================================================
    // PHASE 2: CITIZEN REGISTRATION -> LOGIN -> PREFERENCES -> ALL 15 PAGES -> LOGOUT
    // =========================================================================
    const citizenEmail = `citizen_full_${Date.now()}@airaware.test`;
    const citizenName = 'Full Lifecycle Citizen';
    await page.getByRole('button', { name: 'Create Account' }).click();
    await page.locator('#auth-name').fill(citizenName);
    await page.locator('#auth-email').fill(citizenEmail);
    await page.locator('#auth-password').fill('CitizenPass123!');
    await page.getByRole('button', { name: 'Create Citizen Account' }).click();

    await expect(page.getByText(citizenName)).toBeVisible();
    await expect(page.getByText('Role: citizen')).toBeVisible();
    // Citizen must NOT see Admin User & Role Management
    await expect(page.getByRole('heading', { name: /Admin User & Role Management/i })).toHaveCount(0);

    // Update and persist Citizen preferences
    await page.locator('#pref-city').selectOption('pune');
    await page.locator('#pref-health').selectOption('asthma');
    await page.getByRole('button', { name: 'Save Preferences' }).click();
    await expect(page.getByText(/synced securely to backend database/i)).toBeVisible();

    // Verify Page 1: Home / Landing Page
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /AIR AWARE/i })).toBeVisible();
    await expect(page.getByText(/Know Your Air\. Predict Pollution\. Protect Every Breath/i).first()).toBeVisible();
    // Click AERO 3D interactive guardian to cycle tip
    await page.getByRole('button', { name: /Interact with AERO/i }).click();
    // Check 3D Earth preview controls
    await expect(page.getByText(/Interactive 3D Earth/i)).toBeVisible();

    const homeAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(homeAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);

    // Verify Page 2: Live AQI Dashboard (all 6 pollutants + weather + station + precautions)
    await page.getByRole('link', { name: 'Live AQI', exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Indian CPCB AQI/i).first()).toBeVisible();
    await expect(page.getByText(/Monitoring Station & Source/i)).toBeVisible();
    await expect(page.getByText(/Meteorology Affecting Dispersion/i)).toBeVisible();
    await expect(page.getByText(/Contextual Daily Precaution Guidance/i)).toBeVisible();
    for (const code of ['PM2.5', 'PM10', 'NO₂', 'SO₂', 'CO', 'O₃']) {
      await expect(page.getByRole('heading', { name: new RegExp(code) }).first()).toBeVisible();
    }
    await page.getByRole('button', { name: 'Refresh live air quality data' }).click();

    // Verify Page 3: Interactive 3D Pollution Globe
    await page.getByRole('link', { name: '3D Globe', exact: true }).click();
    await expect(page).toHaveURL(/\/globe/);
    await expect(page.getByRole('heading', { name: /Interactive 3D Pollution Globe/i })).toBeVisible();
    await page.getByRole('button', { name: 'Atmospheric Particles' }).click();
    await page.getByRole('button', { name: 'Aerosol Grid Layer' }).click();
    await page.getByRole('button', { name: /Pause Spin|Auto Spin/i }).click();

    // Verify Page 4: India Pollution Map (all 7 layers + region + 2D/3D)
    await page.getByRole('link', { name: 'India Map', exact: true }).click();
    await expect(page).toHaveURL(/\/map/);
    for (const layerLabel of ['PM2.5', 'PM10', '24h Forecast', 'Monitoring Stations', 'Weather & Wind', 'Alerts & Reports', 'CPCB AQI']) {
      await page.getByRole('button', { name: layerLabel, exact: true }).click();
    }
    await page.getByRole('button', { name: 'Maharashtra Focus' }).click();
    await page.getByRole('button', { name: 'All India' }).click();
    await page.getByRole('button', { name: '3D Globe' }).click();
    await page.getByRole('button', { name: '2D Map' }).click();

    // Verify Page 5: Maharashtra City Explorer (all 13 locations + filters)
    await page.getByRole('link', { name: 'Maharashtra', exact: true }).click();
    await expect(page).toHaveURL(/\/maharashtra/);
    for (const town of [
      'Mumbai',
      'Pune',
      'Nashik',
      'Nagpur',
      'Kolhapur',
      'Chhatrapati Sambhajinagar',
      'Thane',
      'Navi Mumbai',
      'Solapur',
      'Amravati',
      'Lonavala',
      'Shirur',
      'Shikrapur',
    ]) {
      await expect(page.getByRole('heading', { name: town, exact: true })).toBeVisible();
    }
    await page.getByLabel('Filter by station availability').selectOption('nearest');
    await expect(page.getByRole('heading', { name: 'Lonavala', exact: true })).toBeVisible();
    await page.getByLabel('Filter by station availability').selectOption('all');

    // Verify Page 6: Air Quality Prediction Engine
    await page.getByRole('link', { name: 'Prediction', exact: true }).click();
    await expect(page).toHaveURL(/\/predict/);
    for (const h of ['+6 Hours', '+12 Hours', '+24 Hours', '+48 Hours', '+72 Hours']) {
      await expect(page.getByText(h)).toBeVisible();
    }
    await expect(page.getByText(/Prediction Limitations:/i)).toBeVisible();

    // Verify Page 7: Pollution Detective
    await page.getByRole('link', { name: 'Detective', exact: true }).click();
    await expect(page).toHaveURL(/\/detective/);
    await expect(page.getByText(/PM2\.5 \/ PM10 Ratio/i)).toBeVisible();
    await expect(page.getByText(/Scientific Evidence Distinction/i)).toBeVisible();

    // Verify Page 8: Health Awareness Center (6 categories, 6 citizen tabs, 4 SVGs)
    await page.getByRole('link', { name: 'Health', exact: true }).click();
    await expect(page).toHaveURL(/\/health/);
    for (const tab of ['Children', 'Older Adults', 'People with Asthma', 'Respiratory & Heart Conditions', 'Outdoor Workers', 'General Population']) {
      await page.getByRole('tab', { name: tab }).click();
    }
    await expect(page.getByRole('img', { name: /Comparison of human hair/i })).toBeVisible();
    await expect(page.getByRole('img', { name: /How Pollution Enters/i }).or(page.getByRole('img', { name: /upper airway/i }))).toBeVisible();
    await expect(page.getByText(/not a medical diagnosis platform/i)).toBeVisible();

    // Verify Page 9: Air Quality Analytics (all 12 chart headings + 7d/24h + CSV export)
    await page.getByRole('link', { name: 'Analytics', exact: true }).click();
    await expect(page).toHaveURL(/\/analytics/);
    await page.getByRole('button', { name: '7 Days' }).click();
    await page.getByRole('button', { name: '24 Hours' }).click();
    for (const heading of [
      /1\.\s+24-Hour CPCB AQI Trend/i,
      /2\.\s+48-Hour Atmospheric Pollution Forecast/i,
      /3 & 4\.\s+PM2\.5 vs PM10/i,
      /5\.\s+Current CPCB Pollutant Sub-Index/i,
      /6 & 7\.\s+7-Day Daily Average/i,
      /8\.\s+Cross-India City AQI Comparison/i,
      /9\.\s+Wind Speed .* vs CPCB AQI/i,
      /10\.\s+Hourly Diurnal Pollution Cycle/i,
      /11\.\s+Actual AQI vs 6-Hour Persistence/i,
      /12\.\s+7-Day CPCB AQI Category Distribution/i,
    ]) {
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    }
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export CSV' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('airaware-');

    // Verify Page 10: City Comparison
    await page.getByRole('link', { name: 'Compare', exact: true }).click();
    await expect(page).toHaveURL(/\/compare/);
    await page.getByRole('button', { name: 'Nagpur', exact: true }).click();

    // Verify Page 11: AERO AI Assistant
    await page.getByRole('link', { name: 'AERO AI', exact: true }).click();
    await expect(page).toHaveURL(/\/assistant/);
    await page.locator('#aero-question-input').fill('What is the current AQI in Pune?');
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    await expect(page.getByText(/CPCB AQI/i).last()).toBeVisible();

    // Verify Page 12: Citizen Reporting (Submit as Citizen; no moderation buttons visible)
    await page.getByRole('link', { name: 'Citizen Air', exact: true }).click();
    await expect(page).toHaveURL(/\/community/);
    const reportLocation = `Baner Highway_${Date.now()}`;
    await page.locator('#report-location').fill(reportLocation);
    await page.locator('#report-desc').fill('Thick black smoke plume near highway construction corridor.');
    await page.getByRole('button', { name: 'Submit Citizen Report' }).click();
    await expect(page.getByText(/marked as Unverified/i)).toBeVisible();
    await expect(page.getByText(reportLocation)).toBeVisible();
    // Citizen must NOT see moderation controls
    await expect(page.getByRole('button', { name: 'Acknowledge' })).toHaveCount(0);

    // Verify Page 13: Environmental Education
    await page.getByRole('link', { name: 'Learn', exact: true }).click();
    await expect(page).toHaveURL(/\/education/);
    await expect(page.getByRole('heading', { name: /Environmental Education Center/i })).toBeVisible();
    await expect(page.getByText(/How India Computes Official CPCB AQI/i)).toBeVisible();

    // Verify Page 14: About AirAware
    await page.getByRole('link', { name: 'About', exact: true }).click();
    await expect(page).toHaveURL(/\/about/);
    await expect(page.getByText(/Supported Indian Locations: 21/i)).toBeVisible();

    // Verify Page 15: Settings & Citizen Logout
    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    await expect(page).toHaveURL(/\/profile/);
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await expect(page.getByRole('button', { name: 'Sign In', exact: true }).first()).toBeVisible();

    // Confirm logged-out Guest state on /community
    await page.goto('/community');
    await expect(page.getByText(/Authentication is required/i)).toBeVisible();

    // =========================================================================
    // PHASE 3: MODERATOR LOGIN -> MODERATE REPORT -> LOGOUT
    // =========================================================================
    await page.goto('/profile');
    await page.locator('#auth-email').fill(QA_MOD_EMAIL);
    await page.locator('#auth-password').fill(QA_MOD_PASS);
    await page.locator('form button[type="submit"]').first().click();
    await expect(page.getByText('Role: moderator')).toBeVisible();
    // Moderator must NOT see Admin User & Role Management
    await expect(page.getByRole('heading', { name: /Admin User & Role Management/i })).toHaveCount(0);

    await page.goto('/community');
    await expect(page.getByText(reportLocation)).toBeVisible();
    const targetCard = page.locator('article', { hasText: reportLocation }).first();
    await targetCard.getByPlaceholder('Optional moderator note...').fill('Verified by QA Moderator');
    await targetCard.getByRole('button', { name: 'Acknowledge' }).click();
    await expect(targetCard.getByText('acknowledged', { exact: true })).toBeVisible();
    await expect(targetCard.getByText(/Moderator note: Verified by QA Moderator/i)).toBeVisible();

    // Moderator Logout
    await page.goto('/profile');
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await expect(page.getByRole('button', { name: 'Sign In', exact: true }).first()).toBeVisible();

    // =========================================================================
    // PHASE 4: ADMIN LOGIN -> USER ROLE MANAGEMENT + REPORT REJECTION -> LOGOUT
    // =========================================================================
    await page.locator('#auth-email').fill(QA_ADMIN_EMAIL);
    await page.locator('#auth-password').fill(QA_ADMIN_PASS);
    await page.locator('form button[type="submit"]').first().click();
    await expect(page.getByText('Role: admin')).toBeVisible();

    // Admin sees User & Role Management panel and promotes/demotes the citizen account
    await expect(page.getByRole('heading', { name: /Admin User & Role Management/i })).toBeVisible();
    const roleSelect = page.getByLabel(`Role for ${citizenEmail}`);
    await expect(roleSelect).toBeVisible();
    await roleSelect.selectOption('moderator');
    await expect(page.getByText(new RegExp(`Updated ${citizenEmail} to role moderator`))).toBeVisible();
    await roleSelect.selectOption('citizen');
    await expect(page.getByText(new RegExp(`Updated ${citizenEmail} to role citizen`))).toBeVisible();

    // Admin can also reject reports on /community -> disappears from public feed
    await page.goto('/community');
    const adminTargetCard = page.locator('article', { hasText: reportLocation }).first();
    await adminTargetCard.getByRole('button', { name: 'Reject' }).click();
    await expect(page.locator('article', { hasText: reportLocation })).toHaveCount(0);

    // Final Admin Logout
    await page.goto('/profile');
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await expect(page.getByRole('button', { name: 'Sign In', exact: true }).first()).toBeVisible();
  });
});
