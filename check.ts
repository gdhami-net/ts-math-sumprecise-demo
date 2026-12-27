// Asserts every number and behaviour the post quotes. Run with `npm run check`
// (it type-checks with TypeScript 6.0.3 first). Exits non-zero on the first
// failed assertion.
import './src/polyfill.ts';
import assert from 'node:assert/strict';
import { emptyCartShown } from './scripts/angular-currency.ts';
import { runInBrowsers } from './scripts/browsers.ts';
import { flaggedNode, plainNode } from './scripts/node-native.ts';
import { facts } from './scripts/support.ts';
import { runProbes } from './scripts/types.ts';
import { centsFromPrices, drift } from './src/drift.ts';
import { runAll } from './src/run-all.ts';
import { cartTotal, firstBlock, toCents } from './src/snippets.ts';

let passed = 0;
function check(label: string, test: () => void): void {
  test();
  passed++;
  console.log(`ok  ${label}`);
}

// 1. Node 26.12.1 without core-js, which is what a server render runs on.
const plain = plainNode();
check(`Node ${process.version}: typeof Math.sumPrecise is "undefined"`, () => assert.equal(plain.type, 'undefined'));
check('Node: calling it throws "TypeError: Math.sumPrecise is not a function"', () =>
  assert.equal(plain.error, 'TypeError: Math.sumPrecise is not a function'),
);

// 2. The fixed lists, on Node with core-js.
const node = runAll();
check('core-js is the one in use on Node (not native)', () => assert.equal(node.native, false));
const expectedCases = [
  { name: '1000 x 0.1', reduce: '99.9999999999986', precise: '100', cents: '100' },
  { name: '[0.1, 0.2, 0.3]', reduce: '0.6000000000000001', precise: '0.6', cents: '0.6' },
  { name: '[0.1, 0.2]', reduce: '0.30000000000000004', precise: '0.30000000000000004', cents: '0.3' },
  { name: '[] (empty)', reduce: '0', precise: '-0', cents: '0' },
  { name: '[0.1, "0.2"]', reduce: 'string "0.10.2"', precise: 'TypeError', cents: 'n/a' },
];
check('fixed lists: reduce, sumPrecise and whole cents give the expected values', () =>
  assert.deepEqual(node.cases, expectedCases),
);
check('a thousand 0.10s: reduce total >= 100 is false, sumPrecise total >= 100 is true', () => {
  assert.equal(node.shown.reduceDimesAtLeast100, false);
  assert.equal(node.shown.preciseDimesAtLeast100, true);
});
check('a thousand 0.10s: reduce shows "100.00" with toFixed(2), and Math.floor(total * 100) is 9999', () => {
  assert.equal(node.shown.reduceDimesFixed2, '100.00');
  assert.equal(node.shown.reduceDimesTimes100Floored, 9999);
});
check('empty list: -0 prints "0.00" with toFixed, "-$0.00" with Intl.NumberFormat, "$0.00" with signDisplay "negative"', () => {
  assert.equal(node.shown.emptyFixed2, '0.00');
  assert.equal(node.shown.emptyTemplate, '0');
  assert.equal(node.shown.emptyIntlUsd, '-$0.00');
  assert.equal(node.shown.emptyIntlUsdSignNegative, '$0.00');
});
const angular = emptyCartShown();
check('empty list: Angular 22.3.4 CurrencyPipe shows "$0.00", Intl shows "-$0.00"', () =>
  assert.deepEqual(angular, { negativeZero: true, currencyPipe: '$0.00', intl: '-$0.00' }),
);

// 3. The 5,000 invoices.
const s = node.survey;
check('5,000 invoices of 50 lines, seed 2026', () => {
  assert.equal(s.invoices, 5000);
  assert.equal(s.lines, 50);
  assert.equal(s.seed, 2026);
});
check('raw total off the exact total: reduce 3,549, sumPrecise 180, whole cents 0', () => {
  assert.equal(s.reduce.rawOff, 3549);
  assert.equal(s.precise.rawOff, 180);
  assert.equal(s.cents.rawOff, 0);
  assert.equal(s.bothOff, 122);
});
check('shown with toFixed(2): 0 wrong for every way', () => {
  assert.equal(s.reduce.shownOff, 0);
  assert.equal(s.precise.shownOff, 0);
  assert.equal(s.cents.shownOff, 0);
});
check('largest raw error: under 2e-9 cents with reduce, under 4e-10 cents with sumPrecise', () => {
  assert.ok(s.reduce.maxOffInCents > 1e-9 && s.reduce.maxOffInCents < 2e-9);
  assert.ok(s.precise.maxOffInCents > 1e-10 && s.precise.maxOffInCents < 4e-10);
});
check('sumPrecise off while reduce hit the exact total by luck: 58 invoices (180 - 122)', () =>
  assert.equal(s.precise.rawOff - s.bothOff, 58),
);
check('Math.floor(total * 100) loses a cent: reduce 1,598 invoices, sumPrecise 20, the exact total itself (cents / 100) 20', () => {
  assert.equal(s.reduce.flooredOff, 1598);
  assert.equal(s.precise.flooredOff, 20);
  assert.equal(s.cents.flooredOff, 20);
});
check('Math.round(total * 100) gives the exact cents on all 5,000, both ways', () => {
  assert.equal(s.reduce.roundedOff, 0);
  assert.equal(s.precise.roundedOff, 0);
});
check('first invoice where sumPrecise is off: #2, exact 23001.67, sumPrecise 23001.670000000002', () =>
  assert.deepEqual(s.firstPreciseOff, {
    invoice: 2,
    exact: '23001.67',
    precise: '23001.670000000002',
    reduce: '23001.669999999995',
  }),
);

// 4. Native browsers agree with core-js on every case and every invoice.
const browsers = await runInBrowsers();
for (const b of browsers) {
  check(`${b.name} ${b.version}: native Math.sumPrecise that core-js would keep, same results as core-js on Node`, () => {
    assert.equal(b.native, true);
    assert.equal(b.coreJsWouldReplace, null);
    assert.deepEqual(b.cases, node.cases);
    assert.deepEqual(b.shown, node.shown);
    assert.deepEqual(b.survey, node.survey);
    assert.match(b.stringError, /^TypeError: /);
  });
}
check('four engines ran: Chromium, Firefox, WebKit and the installed Edge', () =>
  assert.deepEqual(
    browsers.map((b) => b.name),
    ['Chromium', 'Firefox', 'WebKit', 'Edge (installed)'],
  ),
);

// 5. Node's own V8 version behind --js-sum-precise agrees too.
const flagged = flaggedNode();
check('Node with --js-sum-precise: native, same results as core-js, but core-js would replace it (accepts a non-iterable)', () => {
  assert.equal(flagged.native, true);
  assert.equal(flagged.coreJsWouldReplace, 'an array with no iterator is accepted (Chromium 500536164)');
  assert.deepEqual(flagged.cases, node.cases);
  assert.deepEqual(flagged.survey, node.survey);
});

// 6. The running totals the animation shows.
check('running totals every 100 dimes (the animation)', () =>
  assert.deepEqual(
    drift().map((r) => [r.items, r.reduce, r.precise]),
    [
      [100, '9.99999999999998', '10'],
      [200, '20.000000000000014', '20'],
      [300, '30.000000000000156', '30'],
      [400, '40.0000000000003', '40'],
      [500, '50.00000000000044', '50'],
      [600, '60.00000000000058', '60'],
      [700, '70.0000000000003', '70'],
      [800, '79.99999999999973', '80'],
      [900, '89.99999999999916', '90'],
      [1000, '99.9999999999986', '100'],
    ],
  ),
);
check('prices 0.01 to 999.99 back to cents: Math.round right on all 99,999, Math.floor wrong on 4,586; 0.29 * 100 = 28.999999999999996', () =>
  assert.deepEqual(centsFromPrices(), { prices: 99999, roundRight: 99999, floorWrong: 4586, example: 28.999999999999996 }),
);

// 7. The post's code blocks.
check('post block 1: 99.9999999999986, 100, 0.30000000000000004', () =>
  assert.deepEqual(firstBlock(), { withReduce: 99.9999999999986, withSumPrecise: 100, pair: 0.30000000000000004 }),
);
check('post block 3: whole cents give "100.00" for a thousand 10-cent lines, toCents(0.29) is 29', () => {
  assert.equal(cartTotal(Array.from({ length: 1000 }, () => ({ name: 'dime', priceCents: 10 }))), '100.00');
  assert.equal(toCents(0.29), 29);
});

// 8. TypeScript.
const probes = runProbes();
const verdict = Object.fromEntries(probes.map((p) => [p.label, p.ok ? 'compiles' : p.output]));
const ts6Error = "types-probe/probe.ts(4,35): error TS2339: Property 'sumPrecise' does not exist on type 'Math'.";
const ts7Error =
  "types-probe/probe.ts(4,35): error TS2550: Property 'sumPrecise' does not exist on type 'Math'. Do you need to change your target library? Try changing the 'lib' compiler option to 'es2026' or later.";
check('TypeScript 6.0.3: TS2339 with es2022 and with esnext; compiles with the three-line declaration', () =>
  assert.deepEqual(
    [verdict['TypeScript 6.0.3, lib es2022 + dom'], verdict['TypeScript 6.0.3, lib esnext + dom'], verdict['TypeScript 6.0.3, lib es2022 + dom, with math-sum-precise.d.ts']],
    [ts6Error, ts6Error, 'compiles'],
  ),
);
check('TypeScript 7.1.2: TS2550 below es2026; compiles with es2026, esnext, and es2026 plus the declaration', () =>
  assert.deepEqual(
    [
      verdict['TypeScript 7.1.2, lib es2022 + dom'],
      verdict['TypeScript 7.1.2, lib es2025 + dom'],
      verdict['TypeScript 7.1.2, lib es2026 + dom'],
      verdict['TypeScript 7.1.2, lib esnext + dom'],
      verdict['TypeScript 7.1.2, lib es2026 + dom, with math-sum-precise.d.ts'],
    ],
    [ts7Error, ts7Error, 'compiles', 'compiles', 'compiles'],
  ),
);

// 9. Support data.
const f = facts();
check(`browser-compat-data ${f.bcdVersion}: Chrome 147, Edge 147, Firefox 137, Safari 26.2, Node none`, () =>
  assert.deepEqual(
    [f.added.chrome, f.added.edge, f.added.firefox, f.added.safari, f.added.safari_ios, f.added.nodejs],
    ['147', '147', '137', '26.2', '26.2', 'false'],
  ),
);
check('release dates: Chrome 147 2026-04-07, Edge 147 2026-04-10, Firefox 137 2025-04-01, Safari 26.2 2025-12-12', () =>
  assert.deepEqual(f.releaseDates, { chrome: '2026-04-07', edge: '2026-04-10', firefox: '2025-04-01', safari: '2025-12-12' }),
);
check(`web-features ${f.webFeaturesVersion}: Baseline newly available ("low") since 2026-04-10`, () => {
  assert.equal(f.baseline, 'low');
  assert.equal(f.baselineLowDate, '2026-04-10');
});

console.log(`\n${passed} checks passed`);
