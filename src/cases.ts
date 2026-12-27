// The fixed lists from the post, each added three ways. Numbers are shown with
// String(), which prints the shortest text that reads back as the same double,
// and -0 is written out because String(-0) is "0".
import { sumCents, sumPrecise, sumWithReduce } from './sum.ts';

export function show(compute: () => unknown): string {
  try {
    const value = compute();
    if (typeof value === 'number') return Object.is(value, -0) ? '-0' : String(value);
    return `${typeof value} ${JSON.stringify(value)}`;
  } catch (e) {
    return (e as Error).name; // TypeError everywhere; the message differs per engine
  }
}

export interface CaseResult {
  name: string;
  reduce: string;
  precise: string;
  cents: string;
}

export function fixedCases(): CaseResult[] {
  const dimes = Array<number>(1000).fill(0.1);
  const dimeCents = Array<number>(1000).fill(10);
  // What a JSON API with one price sent as a string hands you.
  const withString = [0.1, '0.2'] as unknown as number[];
  return [
    {
      name: '1000 x 0.1',
      reduce: show(() => sumWithReduce(dimes)),
      precise: show(() => sumPrecise(dimes)),
      cents: show(() => sumCents(dimeCents) / 100),
    },
    {
      name: '[0.1, 0.2, 0.3]',
      reduce: show(() => sumWithReduce([0.1, 0.2, 0.3])),
      precise: show(() => sumPrecise([0.1, 0.2, 0.3])),
      cents: show(() => sumCents([10, 20, 30]) / 100),
    },
    {
      name: '[0.1, 0.2]',
      reduce: show(() => sumWithReduce([0.1, 0.2])),
      precise: show(() => sumPrecise([0.1, 0.2])),
      cents: show(() => sumCents([10, 20]) / 100),
    },
    {
      name: '[] (empty)',
      reduce: show(() => sumWithReduce([])),
      precise: show(() => sumPrecise([])),
      cents: show(() => sumCents([]) / 100),
    },
    {
      name: '[0.1, "0.2"]',
      reduce: show(() => sumWithReduce(withString)),
      precise: show(() => sumPrecise(withString)),
      cents: 'n/a',
    },
  ];
}

// What a reader of the total sees, for the thousand dimes and for the empty list.
export function shownTotals() {
  const dimes = Array<number>(1000).fill(0.1);
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const empty = sumPrecise([]);
  return {
    reduceDimesAtLeast100: sumWithReduce(dimes) >= 100,
    preciseDimesAtLeast100: sumPrecise(dimes) >= 100,
    reduceDimesFixed2: sumWithReduce(dimes).toFixed(2),
    reduceDimesTimes100Floored: Math.floor(sumWithReduce(dimes) * 100),
    emptyFixed2: empty.toFixed(2),
    emptyTemplate: `${empty}`,
    emptyIntlUsd: usd.format(empty),
    emptyIntlUsdSignNegative: new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      signDisplay: 'negative',
    }).format(empty),
  };
}

// The TypeError's own text, which is engine-specific.
export function stringErrorMessage(): string {
  try {
    sumPrecise([0.1, '0.2'] as unknown as number[]);
    return 'no error';
  } catch (e) {
    return `${(e as Error).name}: ${(e as Error).message}`;
  }
}

if (import.meta.main) {
  console.table(fixedCases());
  console.log(shownTotals());
  console.log(stringErrorMessage());
}
