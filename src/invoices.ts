// 5,000 invoices of 50 lines, made with a fixed seed. Each line is a whole
// number of cents (the truth) and the decimal price a program would be handed,
// cents / 100. Each way of adding is compared with the exact total.
import { mulberry32 } from './random.ts';
import { sumCents, sumPrecise, sumWithReduce } from './sum.ts';

export const SEED = 2026;
export const INVOICES = 5000;
export const LINES = 50;

export interface Invoice {
  cents: number[];
  prices: number[];
}

export function makeInvoices(seed = SEED, count = INVOICES, lines = LINES): Invoice[] {
  const next = mulberry32(seed);
  const invoices: Invoice[] = [];
  for (let i = 0; i < count; i++) {
    const cents: number[] = [];
    for (let j = 0; j < lines; j++) cents.push(1 + Math.floor(next() * 99999)); // 0.01 to 999.99
    invoices.push({ cents, prices: cents.map((c) => c / 100) });
  }
  return invoices;
}

// The exact total as text, built from the integer cents with no floating point.
export function centsToText(cents: number): string {
  return `${Math.trunc(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

export interface WayCounts {
  rawOff: number; // total !== the double nearest the exact total
  shownOff: number; // total.toFixed(2) !== the exact total as text
  timesHundredNotWhole: number; // total * 100 is not an integer
  flooredOff: number; // Math.floor(total * 100) !== the exact cents
  roundedOff: number; // Math.round(total * 100) !== the exact cents
  maxOffInCents: number; // the largest |total - exact|, in cents
}

export interface Survey {
  seed: number;
  invoices: number;
  lines: number;
  reduce: WayCounts;
  precise: WayCounts;
  cents: WayCounts;
  bothOff: number; // invoices where reduce AND sumPrecise are off as raw numbers
  firstPreciseOff: { invoice: number; exact: string; precise: string; reduce: string } | null;
}

function emptyCounts(): WayCounts {
  return { rawOff: 0, shownOff: 0, timesHundredNotWhole: 0, flooredOff: 0, roundedOff: 0, maxOffInCents: 0 };
}

function tally(counts: WayCounts, total: number, exactCents: number): boolean {
  const exact = exactCents / 100;
  const off = total !== exact;
  if (off) counts.rawOff++;
  if (total.toFixed(2) !== centsToText(exactCents)) counts.shownOff++;
  if (!Number.isInteger(total * 100)) counts.timesHundredNotWhole++;
  if (Math.floor(total * 100) !== exactCents) counts.flooredOff++;
  if (Math.round(total * 100) !== exactCents) counts.roundedOff++;
  counts.maxOffInCents = Math.max(counts.maxOffInCents, Math.abs(total - exact) * 100);
  return off;
}

export function survey(invoices = makeInvoices()): Survey {
  const result: Survey = {
    seed: SEED,
    invoices: invoices.length,
    lines: invoices[0]?.cents.length ?? 0,
    reduce: emptyCounts(),
    precise: emptyCounts(),
    cents: emptyCounts(),
    bothOff: 0,
    firstPreciseOff: null,
  };
  invoices.forEach((invoice, i) => {
    const exactCents = sumCents(invoice.cents);
    const reduceTotal = sumWithReduce(invoice.prices);
    const preciseTotal = sumPrecise(invoice.prices);
    const r = tally(result.reduce, reduceTotal, exactCents);
    const p = tally(result.precise, preciseTotal, exactCents);
    tally(result.cents, sumCents(invoice.cents) / 100, exactCents);
    if (r && p) result.bothOff++;
    if (p && !result.firstPreciseOff) {
      result.firstPreciseOff = {
        invoice: i,
        exact: centsToText(exactCents),
        precise: String(preciseTotal),
        reduce: String(reduceTotal),
      };
    }
  });
  return result;
}

if (import.meta.main) {
  console.log(JSON.stringify(survey(), null, 2));
}
