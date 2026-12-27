// The code blocks of the post, as they run here. check.ts asserts the values
// the post prints in its comments. The post shows the same lines without the
// `export` keywords and the return object.

// Post, first block.
export function firstBlock() {
  const dimes = Array<number>(1000).fill(0.1);

  const withReduce = dimes.reduce((total, price) => total + price, 0); // 99.9999999999986
  const withSumPrecise = Math.sumPrecise(dimes); // 100
  const pair = Math.sumPrecise([0.1, 0.2]); // 0.30000000000000004

  return { withReduce, withSumPrecise, pair };
}

// Post, second block: src/math-sum-precise.d.ts.

// Post, third block.
export interface CartLine {
  name: string;
  priceCents: number; // 1999 means 19.99
}

export function cartTotal(lines: CartLine[]): string {
  const totalCents = lines.reduce((sum, line) => sum + line.priceCents, 0);
  return (totalCents / 100).toFixed(2);
}

// A decimal price from an API becomes cents once, where it comes in.
export function toCents(price: number): number {
  return Math.round(price * 100);
}
