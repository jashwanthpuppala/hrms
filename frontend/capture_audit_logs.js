import { chromium } from 'playwright';
import path from 'path';

(async () => {
  console.log('Launching Chromium browser...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  console.log('Navigating to login page...');
  await page.goto('http://localhost:5173/login');
  await page.waitForSelector('input[type="email"]');

  console.log('Logging in as Admin...');
  await page.fill('input[type="email"]', 'admin@neuzenai.com');
  await page.fill('input[type="password"]', 'Admin@123');
  await page.click('button[type="submit"]');

  console.log('Waiting for redirect after login...');
  await page.waitForTimeout(3000);

  console.log('Navigating to /audit-logs...');
  await page.goto('http://localhost:5173/audit-logs');
  await page.waitForTimeout(3000);

  const screenshotPath1 = path.join('C:', 'Users', 'kiran', '.gemini', 'antigravity', 'brain', 'cc2293de-77c0-4060-a367-390ee6ae8ad8', 'audit_logs_live_table.png');
  await page.screenshot({ path: screenshotPath1, fullPage: false });
  console.log(`Saved live table screenshot to: ${screenshotPath1}`);

  // Click Inspect/View button on first row
  console.log('Clicking Inspect modal button...');
  const viewButtons = page.locator('button:has-text("View")');
  const count = await viewButtons.count();
  console.log(`Found ${count} View buttons.`);
  if (count > 0) {
    await viewButtons.first().click();
    await page.waitForTimeout(1500);
    const screenshotPath2 = path.join('C:', 'Users', 'kiran', '.gemini', 'antigravity', 'brain', 'cc2293de-77c0-4060-a367-390ee6ae8ad8', 'audit_logs_inspect_modal.png');
    await page.screenshot({ path: screenshotPath2, fullPage: false });
    console.log(`Saved inspect modal screenshot to: ${screenshotPath2}`);
  }

  await browser.close();
  console.log('Browser capture completed successfully.');
})();
