// A rough speed comparison, not a benchmark: the 5,000 invoices added with
// reduce and with Math.sumPrecise, 20 times over (5 million numbers a pass),
// best of 10 passes, in Chromium (native) and on Node with core-js. Timings
// move from run to run; check.ts asserts none.
import { chromium } from 'playwright-core';
import { openDemoPage } from './browsers.ts';

// Runs as-is on Node and, through page.evaluate, inside the browser page.
async function timeBoth(invoicesModule: string) {
  const { makeInvoices } = await import(invoicesModule);
  const invoices: { prices: number[] }[] = makeInvoices();
  const best = (add: (prices: number[]) => number) => {
    let bestMs = Infinity;
    let sink = 0;
    for (let pass = 0; pass < 10; pass++) {
      const start = performance.now();
      for (let round = 0; round < 20; round++) for (const invoice of invoices) sink += add(invoice.prices);
      bestMs = Math.min(bestMs, performance.now() - start);
    }
    return { ms: bestMs, sink };
  };
  const reduce = best((p) => p.reduce((a, b) => a + b, 0));
  const precise = best((p) => Math.sumPrecise(p));
  return { reduceMs: reduce.ms, preciseMs: precise.ms, ratio: precise.ms / reduce.ms };
}

function line(where: string, r: { reduceMs: number; preciseMs: number; ratio: number }): string {
  return `${where}: reduce ${r.reduceMs.toFixed(2)} ms, sumPrecise ${r.preciseMs.toFixed(2)} ms, ${r.ratio.toFixed(1)}x`;
}

if (import.meta.main) {
  await import('../src/polyfill.ts');
  console.log(line(`Node ${process.version} + core-js`, await timeBoth(new URL('../src/invoices.ts', import.meta.url).href)));
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await openDemoPage(browser);
    console.log(line(`Chromium ${browser.version()} native`, await page.evaluate(timeBoth, '/src/invoices.ts')));
  } finally {
    await browser.close();
  }
}
