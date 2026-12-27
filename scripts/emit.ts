// Prints runAll() as JSON with whatever Math.sumPrecise this process has.
// scripts/node-native.ts runs it under `node --js-sum-precise`, with no core-js.
import { runAll } from '../src/run-all.ts';

console.log(JSON.stringify(runAll()));
