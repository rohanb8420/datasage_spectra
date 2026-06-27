import { chromium } from 'playwright';

const BASE = 'http://localhost:3000';
const OUT  = 'C:\\Users\\rohan\\AppData\\Local\\Temp\\claude\\c--Users-rohan-Documents-GitHub-SPECTRA-ai-platform\\7388a9bb-0c73-41df-8c04-0e386f644573\\scratchpad';

const shots = [
  { name: 'command-centre', path: '/command-centre' },
  { name: 'procurement-board', path: '/procurement' },
  { name: 'procurement-vendor-risk', path: '/procurement', tab: 'Vendor Risk' },
  { name: 'procurement-cost-model', path: '/procurement', tab: 'Cost Model' },
  { name: 'procurement-demand', path: '/procurement', tab: 'Demand' },
  { name: 'customers', path: '/customers' },
  { name: 'sales', path: '/sales' },
  { name: 'forecasting', path: '/forecasting' },
  { name: 'reports', path: '/reports' },
];

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

for (const { name, path, tab } of shots) {
  try {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 25000 });
    // Wait for React hydration + useQuery API calls to resolve
    await page.waitForTimeout(5000);

    if (tab) {
      const trigger = page.getByRole('tab', { name: tab, exact: true });
      if (await trigger.count() > 0) {
        await trigger.click();
        await page.waitForTimeout(3500);
      }
    }

    await page.screenshot({ path: `${OUT}\\${name}.png` });
    console.log(`done: ${name}`);
  } catch (e) {
    console.error(`fail: ${name} — ${e.message.split('\n')[0]}`);
  }
}

await browser.close();
console.log('all done');
