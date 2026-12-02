import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const APP_URL = process.env.DEMO_APP_URL || 'http://localhost:3000';
const OUT_DIR = path.join(process.cwd(), 'demo', 'tmp');

async function verifyEndpoints() {
  const checks = [
    { name: 'narratives', url: '/api/narratives', method: 'GET' },
    { name: 'survival', url: '/api/survival', method: 'GET' },
    { name: 'telemetry', url: '/api/telemetry', method: 'GET' },
    { name: 'digest', url: '/api/digest', method: 'GET' },
    {
      name: 'embed_token',
      url: '/api/embed-token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
      method: 'GET'
    },
    { name: 'search_jup', url: '/api/search?q=jup', method: 'GET' },
    { name: 'actions_manifest', url: '/actions.json', method: 'GET' },
    { name: 'blink_get', url: '/api/actions/digest', method: 'GET' },
    {
      name: 'blink_post',
      url: '/api/actions/digest?mode=bookmark',
      method: 'POST',
      body: { account: 'FkaLnX17cXZGyeu3kZGdHCNdFMJJzBrPPYVvd18B3MZp' }
    }
  ];

  for (const c of checks) {
    const res = await fetch(`${APP_URL}${c.url}`, {
      method: c.method,
      headers: c.body ? { 'Content-Type': 'application/json' } : undefined,
      body: c.body ? JSON.stringify(c.body) : undefined
    });
    const text = await res.text();
    let json = {};
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(`${c.name} non-JSON (${res.status}): ${text.slice(0, 200)}`);
    }
    if (!res.ok) throw new Error(`${c.name} failed ${res.status}: ${text.slice(0, 200)}`);

    if (c.name === 'narratives') {
      console.log(
        `[PASS] narratives: ${json.narratives?.length} sectors, ${json.leaders?.length} leaders, top=${json.highlights?.topGainingNarrative?.name}`
      );
    } else if (c.name === 'survival') {
      console.log(
        `[PASS] survival: ${json.totalPoolsAnalyzed} pools, >=25K=${json.overallSurvived25kPct}%, launchpads=${json.launchpads?.length}`
      );
    } else if (c.name === 'telemetry') {
      console.log(`[PASS] telemetry: tps=${json.tps}, epoch=${json.epoch}`);
    } else if (c.name === 'digest') {
      console.log(`[PASS] digest: ${json.tweets?.length} tweets, hash=${json.contentHash?.slice(0, 12)}`);
    } else if (c.name === 'embed_token') {
      console.log(`[PASS] embed_token: ${json.symbol} ohlcv=${json.ohlcv?.length} candles`);
    } else if (c.name === 'blink_post') {
      if (!json.transaction) throw new Error('blink_post missing transaction');
      console.log(`[PASS] blink_post: txLen=${json.transaction.length}`);
    } else {
      console.log(`[PASS] ${c.name}: ok`);
    }
  }
}

async function verifyUiAndScreenshots() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const consoleErrors = [];
  const pageErrors = [];

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => pageErrors.push(e.message));

  await page.goto(APP_URL, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=Automated Editorial Market Thesis', { timeout: 30000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT_DIR, 'ui_narratives.png') });

  await page.click('[data-tab="survival"]');
  await page.waitForSelector('text=Cohort Findings', { timeout: 20000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT_DIR, 'ui_survival.png') });

  await page.click('[data-tab="embed"]');
  await page.waitForSelector('text=Live Newsletter Iframe Preview', { timeout: 20000 });
  await page.frameLocator('iframe').locator('text=Live via CoinGecko').waitFor({ timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT_DIR, 'ui_embed.png') });

  await page.click('[data-tab="digest"]');
  await page.waitForSelector('text=Ready-to-Post X (Twitter) Thread', { timeout: 20000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(OUT_DIR, 'ui_digest.png') });

  // Standalone embed widget light mode check
  await page.goto(
    `${APP_URL}/embed/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN?theme=light`,
    { waitUntil: 'domcontentloaded' }
  );
  await page.waitForSelector('text=Live via CoinGecko', { timeout: 20000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT_DIR, 'ui_embed_widget.png') });

  await browser.close();

  console.log(`Console errors: ${consoleErrors.length}`, consoleErrors);
  console.log(`Page errors: ${pageErrors.length}`, pageErrors);
  if (pageErrors.length > 0) throw new Error(`Page errors: ${pageErrors.join('; ')}`);
}

await verifyEndpoints();
await verifyUiAndScreenshots();
console.log('ALL SOLPULSE VERIFICATION CHECKS PASSED');
