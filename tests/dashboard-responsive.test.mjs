import fs from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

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
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const page = await ctx.newPage();
    const errors = [];
    const failedResponses = [];

    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    // Login
    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', creds.email);
    await page.fill('input[type="password"]', creds.password);
    await Promise.all([
      page.waitForURL((u) => !u.pathname.includes('/admin/login')),
      page.click('button[type="submit"]'),
    ]);
    await page.waitForLoadState('networkidle');

    // 1. Mobile (375x812): Quick Actions, 2-col stats, mobile card list (no table visible), 0 overflow
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(300);

    const mobileChecks = await page.evaluate(() => {
      const overflow = document.documentElement.scrollWidth - window.innerWidth;
      const kpiLedger = document.querySelector('section[aria-label="Metrik operasional utama"]');
      const breadcrumb = document.querySelector('nav[aria-label="Breadcrumb"]');
      const thead = document.querySelector('.tx-table thead');
      const theadHiddenOnNarrow = thead ? getComputedStyle(thead).display === 'none' : true;
      const reloadBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Muat Ulang'),
      );
      return {
        overflow,
        hasKpiLedger: Boolean(kpiLedger),
        hasBreadcrumb: Boolean(breadcrumb),
        theadHiddenOnNarrow,
        hasReloadBtn: Boolean(reloadBtn),
      };
    });

    assert.equal(mobileChecks.overflow, 0, 'Mobile 375px must have 0 horizontal overflow');
    assert.equal(mobileChecks.hasKpiLedger, true, 'Unified KPI metric ledger must be present');
    assert.equal(mobileChecks.hasBreadcrumb, true, 'Header breadcrumb must be present');
    assert.equal(mobileChecks.theadHiddenOnNarrow, true, 'Table thead must hide into stacked @container layout on 375px');
    assert.equal(mobileChecks.hasReloadBtn, true, 'Muat Ulang button must be visible');

    // Test chart range switching on mobile
    await page.locator('button:has-text("7 hari")').click();
    await page.waitForTimeout(150);
    await page.locator('button:has-text("6 bulan")').click();
    await page.waitForTimeout(150);
    await page.locator('button:has-text("30 hari")').click();
    await page.waitForTimeout(150);

    // Test reload button
    await page.locator('button:has-text("Muat Ulang")').click();
    await page.waitForLoadState('networkidle');

    // 2. Tablet (768x1024): 0 overflow
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(200);
    const tabletOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    assert.equal(tabletOverflow, 0, 'Tablet 768px must have 0 horizontal overflow');

    // 3. Desktop (1280x800): full table thead visible, 0 overflow
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(200);
    const desktopChecks = await page.evaluate(() => {
      const thead = document.querySelector('.tx-table thead');
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        theadVisible: thead ? getComputedStyle(thead).display !== 'none' : true,
      };
    });
    assert.equal(desktopChecks.overflow, 0, 'Desktop 1280px must have 0 horizontal overflow');
    assert.equal(desktopChecks.theadVisible, true, 'Desktop 1280px must show full table header');

    // 4. Resize back down from 1280px -> 375px and verify Chart.js containers shrink cleanly
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(250);
    const dashboardChartWidth = await page
      .locator('[data-testid="dashboard-chart-container"]')
      .evaluate((el) => Math.round(el.getBoundingClientRect().width));
    assert.ok(
      dashboardChartWidth <= 375,
      `DashboardChart container must shrink <= 375px on resize, got ${dashboardChartWidth}px`,
    );

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE_URL}/admin/laporan`, { waitUntil: 'networkidle' });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(250);
    const reportChartWidth = await page
      .locator('[data-testid="report-chart-container"]')
      .evaluate((el) => Math.round(el.getBoundingClientRect().width));
    assert.ok(
      reportChartWidth <= 375,
      `ReportChart container must shrink <= 375px on resize, got ${reportChartWidth}px`,
    );

    assert.equal(errors.length, 0, `Console/page errors: ${errors.join('; ')}`);
    assert.equal(failedResponses.length, 0, `Failed HTTP responses: ${failedResponses.join('; ')}`);

    console.log('PASS: Admin Dashboard UI/UX & responsiveness verified across 375px, 768px, and 1280px');
    await ctx.close();
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
