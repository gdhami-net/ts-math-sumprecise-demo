# ts-math-sumprecise-demo

The same prices added three ways, and each total compared with the exact one:

- the usual `prices.reduce((total, price) => total + price, 0)`,
- `Math.sumPrecise(prices)`, which adds the whole list as if with unlimited
  precision and rounds once at the end,
- whole cents: the prices kept as integers (`1999` for 19.99), added, and
  divided by 100 only to show the total.

It runs on fixed lists and on 5,000 invoices made with a fixed random seed,
natively in four browsers and with core-js on Node, and it type-checks the
call with TypeScript 6.0 and 7.1.

Companion to the post "Add up prices in TypeScript with fewer stray cents,
using Math.sumPrecise" on gdhami.net.

## What it proves

`npm run check` type-checks the sources with TypeScript 6.0.3, then asserts
each of these (`check.ts`):

1. Fixed lists (`src/cases.ts`), on Node with core-js:

   | list              | reduce                | Math.sumPrecise       | whole cents |
   | ----------------- | --------------------- | --------------------- | ----------- |
   | 1000 x 0.1        | 99.9999999999986      | 100                   | 100         |
   | [0.1, 0.2, 0.3]   | 0.6000000000000001    | 0.6                   | 0.6         |
   | [0.1, 0.2]        | 0.30000000000000004   | 0.30000000000000004   | 0.3         |
   | [] (empty)        | 0                     | -0                    | 0           |
   | [0.1, "0.2"]      | the string "0.10.2"   | TypeError             | n/a         |

   `[0.1, 0.2]` is not fixed: the stored 0.1 and 0.2 are already above their
   decimal values, and the exact sum of the two stored values rounds to
   0.30000000000000004. `Math.sumPrecise` removes the error of adding, not the
   error of storing a decimal in binary.

2. What a reader of the total sees: the thousand dimes added with `reduce` fail
   `total >= 100`, show `100.00` with `toFixed(2)`, and give `9999` with
   `Math.floor(total * 100)`. The empty list's `-0` shows as `0.00` with
   `toFixed(2)`, `$0.00` with Angular 22.3.4's `CurrencyPipe`, and `-$0.00` with
   `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })`
   (`$0.00` again with `signDisplay: 'negative'`).

3. 5,000 invoices of 50 lines, seed 2026, each line a whole number of cents
   from 1 to 99,999 (0.01 to 999.99), handed to the code as `cents / 100`
   (`src/invoices.ts`):

   | of 5,000 invoices                              | reduce   | Math.sumPrecise | whole cents |
   | ---------------------------------------------- | -------- | --------------- | ----------- |
   | raw total !== exact total                      | 3,549    | 180             | 0           |
   | `total.toFixed(2)` wrong                        | 0        | 0               | 0           |
   | `Math.floor(total * 100)` loses a cent          | 1,598    | 20              | (20)        |
   | `Math.round(total * 100)` wrong                 | 0        | 0               | 0           |
   | largest raw error, in cents                    | 1.8e-9   | 3.6e-10         | 0           |

   122 invoices are off both ways; on 58, `reduce` hit the exact total by luck
   and `Math.sumPrecise` did not. The first one is invoice 2, counting from 0: exact 23001.67,
   `Math.sumPrecise` 23001.670000000002, `reduce` 23001.669999999995. The
   `(20)` in the cents column is `Math.floor((cents / 100) * 100)`, the exact
   total turned into a decimal and back: it loses a cent on 20 invoices too,
   which is the storage error, and why whole cents never take that round trip.

4. Native browsers agree with core-js on every case and every invoice
   (`scripts/browsers.ts`, no polyfill in the page): Chromium 160.0.8195.19,
   Firefox 162.0, WebKit 27.2 and the installed Edge 159.0.4402.78. Each one
   passes core-js's checks for known engine bugs, so core-js would keep the
   native function there.

5. Node 26.12.1 (`scripts/node-native.ts`): `typeof Math.sumPrecise` is
   `"undefined"` and the call throws `TypeError: Math.sumPrecise is not a
   function`. With `node --js-sum-precise`, V8 14.6's own version gives the
   same results as core-js, but it accepts an array whose prototype has no
   iterator, so core-js would replace it.

6. The running totals every 100 dimes, which the post's animation shows
   (`src/drift.ts`): `reduce` goes 9.99999999999998, 20.000000000000014,
   30.000000000000156, 40.0000000000003, 50.00000000000044, 60.00000000000058,
   70.0000000000003, 79.99999999999973, 89.99999999999916, 99.9999999999986.
   `Math.sumPrecise` gives 10, 20, ... 100 at every step. The drift is not
   steady: under, over, then under again.

7. Prices 0.01 to 999.99 turned back into cents: `Math.round(price * 100)` is
   right on all 99,999; `Math.floor(price * 100)` is wrong on 4,586
   (`0.29 * 100` is `28.999999999999996`).

8. The post's code blocks (`src/snippets.ts`, `src/math-sum-precise.d.ts`).

9. TypeScript (`scripts/types.ts`, compiling `types-probe/probe.ts`):

   | compiler | lib                         | result |
   | -------- | --------------------------- | ------ |
   | 6.0.3    | es2022 + dom                | TS2339 Property 'sumPrecise' does not exist on type 'Math'. |
   | 6.0.3    | esnext + dom                | TS2339 |
   | 6.0.3    | es2022 + dom + the .d.ts    | compiles |
   | 7.1.2    | es2022 + dom, es2025 + dom  | TS2550 ... Try changing the 'lib' compiler option to 'es2026' or later. |
   | 7.1.2    | es2026 + dom, esnext + dom  | compiles |
   | 7.1.2    | es2026 + dom + the .d.ts    | compiles (the declarations merge) |

   TypeScript 7.1 declares it in `lib.es2026.math.d.ts`. 7.0.2 has no such
   file. Angular 22.3.4's compiler needs `typescript >=6.0 <6.1`.

10. Support data: browser-compat-data 8.1.14 gives Chrome 147 (2026-04-07),
    Edge 147 (2026-04-10), Firefox 137 (2025-04-01), Safari and Safari on iOS
    26.2 (2025-12-12), Node.js none. web-features 3.51.0 gives
    `math-sum-precise` Baseline "low" (newly available) since 2026-04-10.

## Run it

```
npm install
npm run check
```

Node 26 runs the `.ts` files directly (type stripping); nothing is built.

| script                  | what it prints |
| ----------------------- | -------------- |
| `npm run cases`         | the fixed lists and the shown totals, Node with core-js |
| `npm run invoices`      | the 5,000-invoice counts, Node with core-js |
| `npm run browsers`      | the same, natively in Chromium, Firefox, WebKit and Edge |
| `npm run node-native`   | Node without core-js, and with `--js-sum-precise` |
| `npm run types`         | the TypeScript 6.0.3 and 7.1.2 probes |
| `npm run support`       | browser-compat-data and web-features |
| `npm run bench`         | a rough speed comparison (not asserted) |
| `node scripts/angular-currency.ts` | Angular's CurrencyPipe on the empty total |

The browsers need Playwright's builds for playwright-core 1.66.0
(`npx playwright-core@1.66.0 install chromium firefox webkit`) and an installed
Microsoft Edge for the `msedge` channel.

## Tool versions

- Node 26.12.1 (V8 14.6.202.34-node.40), Windows 11
- core-js 3.52.0 (`core-js/stable/math/sum-precise.js`)
- playwright-core 1.66.0: Chromium 160.0.8195.19 (headless shell), Firefox
  162.0, WebKit 27.2; Edge 159.0.4402.78 installed. 1.66.0 and not 1.66.1
  because these browser builds were already on the machine; 1.66.1 wants
  Chromium 161.
- typescript 6.0.3, and typescript 7.1.2 as `typescript-7.1`
- @angular/common, @angular/core, @angular/compiler 22.3.4, rxjs 7.8.2
- @mdn/browser-compat-data 8.1.14, web-features 3.51.0
- @types/node 26.6.12

## Speed, roughly

`npm run bench` adds the 5,000 invoices 20 times over (5 million numbers),
best of 10 passes. Two runs:

```
Node v26.12.1 + core-js: reduce 2.67 ms, sumPrecise 208.10 ms, 78.0x
Chromium 160.0.8195.19 native: reduce 8.70 ms, sumPrecise 14.20 ms, 1.6x
Node v26.12.1 + core-js: reduce 3.24 ms, sumPrecise 220.31 ms, 68.0x
Chromium 160.0.8195.19 native: reduce 1.80 ms, sumPrecise 14.60 ms, 8.1x
```

Native, about 3 ns a number. core-js, 70 to 110 times slower than `reduce` from run to run,
about 2 microseconds for a 50-line invoice. The browser's `reduce` timing
jumps around (timer resolution in the headless shell); trust the order of
magnitude only.

## Left out of the post

- The TypeError text differs per engine: V8 says `Type of 'Iterator value'
  must be 'number', found 'string'`, Firefox `values passed to
  Math.sumPrecise must be numbers`, WebKit `Math.sumPrecise was passed a
  non-number`, core-js `Value is not a number`. Only the name is asserted.
- core-js doesn't only fill in a missing `Math.sumPrecise`. It also replaces
  a native one that fails three checks for known engine bugs (WebKit 315450,
  Chromium 500536164 and 572987948; see `src/corejs-check.ts`). The four
  browsers here pass; Node's flagged V8 14.6 version doesn't.
- `signDisplay: 'negative'` needs `lib` es2023 or later in TypeScript; this
  repo's own `tsconfig.json` uses es2023 for that reason.
- Angular's `CurrencyPipe` checks `value < 0` before it adds the minus sign,
  which is false for `-0`. Outside an Angular build, `@angular/common` needs
  `import '@angular/compiler'` first, because it ships partially compiled.
- The post doesn't run an Angular server-rendered app. It shows that the call
  throws on Node 26.12.1, which is what server rendering runs on; what your
  server does with the error depends on how it handles render errors.
- Angular 22 supports the "widely available" Baseline of 2026-05-07, browsers
  released less than 30 months before that date
  (https://angular.dev/reference/versions). The older ones in that set have no
  `Math.sumPrecise`.
- Deno 2.7.8 and Bun 1.2.18 have it (browser-compat-data); not run here.
- Not tested: `Infinity`, `NaN`, overflow near `Number.MAX_VALUE`, and the
  `RangeError` TypeScript 7.1's declaration documents for 2^53 or more values.
- The counts are for seed 2026 with uniform cents. Another seed or another
  price distribution gives other counts of the same order.

## License

MIT
