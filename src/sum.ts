// The three ways this demo adds up prices.

// The usual way: one addition per line. Each addition rounds to the nearest
// double, and those small roundings pile up over a long list.
export function sumWithReduce(prices: readonly number[]): number {
  return prices.reduce((total, price) => total + price, 0);
}

// Math.sumPrecise adds the whole list as if with unlimited precision and rounds
// once, at the end. On Node 26 this is core-js (see polyfill.ts); in a browser
// that has it, it is the native function.
export function sumPrecise(prices: Iterable<number>): number {
  return Math.sumPrecise(prices);
}

// Whole cents: the prices are integers, and integers add exactly up to 2^53, so
// nothing rounds until you divide by 100 to show the total.
export function sumCents(cents: readonly number[]): number {
  return cents.reduce((total, c) => total + c, 0);
}
