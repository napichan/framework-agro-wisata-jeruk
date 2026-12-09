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
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
    ],
  });

  try {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 2,
      permissions: ['camera'],
    });
    const page = await ctx.newPage();
    const errors = [];

    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (
        m.type() === 'error' &&
        !m.text().includes('status of 404 (Not Found)')
      ) {
        errors.push(m.text());
      }
    });

    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', creds.email);
    await page.fill('input[type="password"]', creds.password);
    await Promise.all([
      page.waitForURL((u) => !u.pathname.includes('/admin/login')),
      page.click('button[type="submit"]'),
    ]);
    await page.goto(`${BASE_URL}/admin/tiket`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);

    // 1. Manual input is hidden by default (simple UI, no forced copy-paste)
    assert.equal(
      await page.locator('input[aria-label="Kode tiket manual"]').isVisible().catch(() => false),
      false,
      'Manual input must be collapsed by default',
    );

    // 2. Desktop screenshot of clean default view
    await page.screenshot({ path: `${OUT_DIR}/tiket-scan-desktop.png`, fullPage: true });

    // 3. Click "Scan QR / Barcode" -> opens native <dialog> camera/image scanner
    await page.locator('button:has-text("Scan QR / Barcode")').click();
    const scannerDialog = page.locator('dialog[aria-labelledby="qr-scanner-dialog-title"]');
    assert.equal(await scannerDialog.isVisible(), true, 'QR Scanner dialog must open');
    assert.equal(
      await scannerDialog.locator('button:has-text("Pilih Gambar QR")').isVisible(),
      true,
      'Pilih Gambar QR fallback button must be visible',
    );
    await page.waitForTimeout(600);
    const videoPlaying = await scannerDialog.locator('video').evaluate(
      (v) => v.readyState >= 2 && v.videoWidth > 0,
    );
    assert.equal(videoPlaying, true, 'Live camera video stream must play inside QR scanner dialog');
    await page.screenshot({ path: `${OUT_DIR}/tiket-scan-modal.png` });
    await scannerDialog.locator('button:has-text("Selesai")').click();
    assert.equal(await scannerDialog.isVisible().catch(() => false), false, 'Scanner dialog must close');

    // 4. Active tickets have 1-click "Check-in" button right on the row
    const checkInBtns = await page.locator('table button:has-text("Check-in")').count();
    assert.ok(checkInBtns > 0, 'Active tickets in table must have 1-click Check-in button');

    // 5. "Batalkan" opens native <dialog> instead of window.confirm
    await page.locator('table button:has-text("Batalkan")').first().click();
    const cancelDialog = page.locator('dialog[aria-labelledby="cancel-ticket-dialog-title"]');
    assert.equal(await cancelDialog.isVisible(), true, 'Cancel ticket dialog must open');
    await cancelDialog.locator('button:has-text("Kembali")').click();
    assert.equal(await cancelDialog.isVisible().catch(() => false), false, 'Cancel ticket dialog must close');

    // 6. Toggle secondary USB/manual input & test invalid code banner
    await page.locator('button:has-text("Input Kode / USB")').click();
    await page.fill('input[aria-label="Kode tiket manual"]', 'TKT-TIDAK-ADA-000');
    await page.locator('button:has-text("Validasi Kode")').click();
    await page.waitForSelector('section[role="status"]');
    const bannerText = await page.locator('section[role="status"]').textContent();
    assert.match(bannerText || '', /Tiket Tidak Dikenali/);
    await page.locator('button[aria-label="Tutup hasil validasi"]').click();
    await page.locator('button:has-text("Tutup")').click();

    // 7. Switch tab to Riwayat Scan and back
    await page.locator('button[role="tab"]:has-text("Riwayat Scan")').click();
    await page.waitForTimeout(150);
    await page.locator('button[role="tab"]:has-text("Daftar Tiket")').click();

    // 8. Mobile 375px check: 0 horizontal overflow, @container table stacks (thead hidden)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(300);
    const mobileInfo = await page.evaluate(() => {
      const thead = document.querySelector('.data-table thead');
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        theadHidden: thead ? getComputedStyle(thead).display === 'none' : true,
      };
    });
    assert.equal(mobileInfo.overflow, 0, 'Mobile 375px must have 0 horizontal overflow');
    assert.equal(mobileInfo.theadHidden, true, 'Mobile 375px table thead must transform via @container');
    await page.screenshot({ path: `${OUT_DIR}/tiket-scan-mobile.png`, fullPage: true });

    assert.equal(errors.length, 0, `Console/page errors: ${errors.join('; ')}`);
    console.log('PASS: Tiket & Scan UI/UX, QR scanner dialog, 1-click Check-in, and mobile responsiveness verified');
    await ctx.close();
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
