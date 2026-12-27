// Everything the demo measures, in one call. scripts/browsers.ts loads this
// file in each browser (with no polyfill), and check.ts runs it on Node with
// core-js, then compares the two.
import { fixedCases, shownTotals, stringErrorMessage } from './cases.ts';
import { coreJsWouldReplace } from './corejs-check.ts';
import { survey } from './invoices.ts';

export function runAll() {
  // core-js's function also prints "[native code]", so on Node the flag set by
  // src/core-js-flag.ts decides. A browser page here loads no core-js at all.
  const wasMissing = (globalThis as { sumPreciseWasMissing?: boolean }).sumPreciseWasMissing === true;
  return {
    native: !wasMissing && String(Math.sumPrecise).includes('[native code]'),
    coreJsWouldReplace: coreJsWouldReplace(),
    cases: fixedCases(),
    shown: shownTotals(),
    stringError: stringErrorMessage(),
    survey: survey(),
  };
}

export type RunAll = ReturnType<typeof runAll>;
