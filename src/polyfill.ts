// Node 26.12.1 has no Math.sumPrecise: its V8 (14.6) keeps it behind the
// --js-sum-precise flag. So the Node side of the demo loads core-js's version.
// core-js installs it when the global is missing, and also replaces a native
// one that fails its checks for known engine bugs (src/corejs-check.ts).
import './core-js-flag.ts';
import 'core-js/stable/math/sum-precise.js';
