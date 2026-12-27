// core-js 3.52.0 doesn't only fill in a missing Math.sumPrecise: it also
// replaces a native one that fails three checks for known engine bugs (see the
// FORCED block in node_modules/core-js/modules/es.math.sum-precise.js). This
// is a copy of those checks. It returns the first one that fails, or null when
// core-js would keep the native function.
export function coreJsWouldReplace(): string | null {
  const sum = Math.sumPrecise as (items: unknown) => number;
  try {
    // https://bugs.webkit.org/show_bug.cgi?id=315450
    if (sum([-1]) !== -1 || sum([-Number.MAX_VALUE]) !== -Number.MAX_VALUE) {
      return 'a single negative value comes back wrong (WebKit 315450)';
    }
    // https://issues.chromium.org/issues/500536164
    try {
      sum(Object.setPrototypeOf([1], {}));
      return 'an array with no iterator is accepted (Chromium 500536164)';
    } catch {}
    // https://issues.chromium.org/issues/572987948
    try {
      const proto = {
        [Symbol.iterator]() {
          return this;
        },
      };
      sum(Object.setPrototypeOf([1][Symbol.iterator](), proto));
      return 'an iterator with no next() is accepted (Chromium 572987948)';
    } catch {}
    return null;
  } catch (e) {
    return `a check threw ${(e as Error).name}`;
  }
}
