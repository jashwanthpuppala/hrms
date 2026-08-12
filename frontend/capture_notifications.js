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

  await page.waitForTimeout(2500);

  console.log('Navigating to /notifications...');
  await page.goto('http://localhost:5173/notifications');
  await page.waitForTimeout(2500);

  // 1. Capture Full Page
  const screenshotPath1 = path.join('C:', 'Users', 'kiran', '.gemini', 'antigravity', 'brain', 'cc2293de-77c0-4060-a367-390ee6ae8ad8', 'notifications_live_page.png');
  await page.screenshot({ path: screenshotPath1, fullPage: false });
  console.log(`Saved live page screenshot to: ${screenshotPath1}`);

  // 2. Click Broadcast Announcement Button (Real Interaction 1)
  console.log('Clicking BROADCAST ANNOUNCEMENT button...');
  const broadcastBtn = page.locator('button:has-text("BROADCAST ANNOUNCEMENT")');
  if (await broadcastBtn.isVisible()) {
    await broadcastBtn.click();
    await page.waitForTimeout(1000);
    const screenshotPath2 = path.join('C:', 'Users', 'kiran', '.gemini', 'antigravity', 'brain', 'cc2293de-77c0-4060-a367-390ee6ae8ad8', 'notifications_broadcast_modal.png');
    await page.screenshot({ path: screenshotPath2, fullPage: false });
    console.log(`Saved broadcast modal screenshot to: ${screenshotPath2}`);
  }

  await browser.close();
  console.log('Browser capture completed successfully.');
})();
