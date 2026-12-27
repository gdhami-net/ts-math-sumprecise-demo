// The running total of a thousand 0.10s, every hundred items, both ways. The
// post's animation shows these exact numbers.
export function drift(): { items: number; reduce: string; precise: string }[] {
  const rows: { items: number; reduce: string; precise: string }[] = [];
  const dimes: number[] = [];
  let total = 0;
  for (let i = 1; i <= 1000; i++) {
    total += 0.1;
    dimes.push(0.1);
    if (i % 100 === 0) rows.push({ items: i, reduce: String(total), precise: String(Math.sumPrecise(dimes)) });
  }
  return rows;
}

// Turning a decimal price back into cents: Math.round gets every price from
// 0.01 to 999.99 right, Math.floor gets some of them wrong (0.29 * 100 is
// 28.999999999999996).
export function centsFromPrices() {
  let roundRight = 0;
  let floorWrong = 0;
  for (let c = 1; c <= 99999; c++) {
    const price = c / 100;
    if (Math.round(price * 100) === c) roundRight++;
    if (Math.floor(price * 100) !== c) floorWrong++;
  }
  return { prices: 99999, roundRight, floorWrong, example: 0.29 * 100 };
}

if (import.meta.main) {
  console.table(drift());
  console.log(centsFromPrices());
}
