import fs from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const OUT_DIR = 'C:/Users/ASUS/.gemini/antigravity/brain/c3a84b9c-31ca-4284-854d-d3bdc462e11f';

function getAdminCreds() {
  const raw = fs.readFileSync('d:/Framework/backend-agrowisata-jeruk/.env', 'utf8');
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  return { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD };
}

async function main() {
  const creds = getAdminCreds();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();

    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', creds.email);
    await page.fill('input[type="password"]', creds.password);
    await Promise.all([
      page.waitForURL((u) => !u.pathname.includes('/admin/login')),
      page.click('button[type="submit"]'),
    ]);

    await page.goto(`${BASE_URL}/admin/users`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(450);

    // 1. Desktop screenshot of Manajemen Pengguna with Hapus button
    await page.screenshot({ path: `${OUT_DIR}/users-delete-desktop.png`, fullPage: true });

    // 2. Verify Hapus button exists and opens native <dialog>
    const firstDeleteBtn = page.locator('table button:has-text("Hapus")').first();
    assert.equal(await firstDeleteBtn.isVisible(), true, 'Hapus button must be visible in UsersTable');
    await firstDeleteBtn.click();

    const deleteDialog = page.locator('dialog[aria-labelledby="delete-user-dialog-title"]');
    assert.equal(await deleteDialog.isVisible(), true, 'Delete user confirmation dialog must open');
    await page.screenshot({ path: `${OUT_DIR}/users-delete-dialog.png` });

    // 3. Click Batal -> closes dialog without deleting
    await deleteDialog.locator('button:has-text("Batal")').click();
    assert.equal(await deleteDialog.isVisible().catch(() => false), false, 'Dialog must close on Batal');

    // 4. Filter Role = Admin -> try deleting current admin -> backend blocks with 409 & alert banner appears
    await page.selectOption('select[aria-label="Filter role"]', 'Admin');
    await page.waitForTimeout(450);
    await page.locator('table button:has-text("Hapus")').first().click();
    await deleteDialog.locator('button:has-text("Ya, Hapus")').click();
    await page.waitForSelector('main [role="alert"]');
    const alertText = await page.locator('main [role="alert"]').textContent();
    assert.match(alertText || '', /tidak dapat menghapus/i);
    await page.selectOption('select[aria-label="Filter role"]', 'Semua Role');
    await page.waitForTimeout(400);

    // 5. Mobile 375px check: 0 horizontal overflow, @container stacked table
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(300);
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    assert.equal(mobileOverflow, 0, 'Mobile 375px /admin/users must have 0 horizontal overflow');
    await page.screenshot({ path: `${OUT_DIR}/users-delete-mobile.png`, fullPage: true });

    console.log('PASS: Manajemen Pengguna Hapus button, native dialog, self-delete protection, and mobile responsiveness verified');
    await ctx.close();
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
