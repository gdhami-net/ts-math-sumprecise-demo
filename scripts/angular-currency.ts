// How Angular's CurrencyPipe shows the -0 that Math.sumPrecise returns for an
// empty list, next to Intl.NumberFormat. Runs on Node with core-js.
import '../src/polyfill.ts';
import '@angular/compiler'; // @angular/common is partly compiled; outside the Angular build it needs the JIT compiler
import { CurrencyPipe } from '@angular/common';

export function emptyCartShown() {
  const total = Math.sumPrecise([]);
  return {
    negativeZero: Object.is(total, -0),
    currencyPipe: new CurrencyPipe('en-US', 'USD').transform(total),
    intl: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(total),
  };
}

if (import.meta.main) {
  console.log(emptyCartShown());
}
