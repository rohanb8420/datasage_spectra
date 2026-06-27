import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

const errors = [];
const failedRequests = [];

page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('requestfailed', req => failedRequests.push(`${req.method()} ${req.url()} — ${req.failure()?.errorText}`));
page.on('response', res => { if (res.status() >= 400) failedRequests.push(`HTTP ${res.status()} ${res.url()}`); });

await page.goto('http://localhost:3000/command-centre', { waitUntil: 'networkidle', timeout: 25000 });
await page.waitForTimeout(3000);

console.log('\n=== Console Errors ===');
errors.forEach(e => console.log(e));

console.log('\n=== Failed/Error Requests ===');
failedRequests.forEach(r => console.log(r));

await browser.close();
