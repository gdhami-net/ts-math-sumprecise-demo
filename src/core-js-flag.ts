// Loaded by src/polyfill.ts just before core-js. It notes whether this runtime
// had no Math.sumPrecise of its own, because core-js's version answers
// toString() with "[native code]", the same as a built-in one.
(globalThis as { sumPreciseWasMissing?: boolean }).sumPreciseWasMissing = typeof Math.sumPrecise !== 'function';
