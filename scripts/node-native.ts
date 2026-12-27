// What Node 26 does without core-js: the plain call (what a server render
// hits), and the native V8 version behind the --js-sum-precise flag.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import type { RunAll } from '../src/run-all.ts';

const emit = fileURLToPath(new URL('./emit.ts', import.meta.url));

export function plainNode(): { type: string; error: string } {
  const code =
    'let error = "no error"; try { Math.sumPrecise([0.1, 0.2]); } catch (e) { error = `${e.name}: ${e.message}`; }' +
    'console.log(JSON.stringify({ type: typeof Math.sumPrecise, error }));';
  return JSON.parse(execFileSync(process.execPath, ['-e', code], { encoding: 'utf8' }));
}

export function flaggedNode(): RunAll {
  return JSON.parse(execFileSync(process.execPath, ['--js-sum-precise', emit], { encoding: 'utf8' }));
}

if (import.meta.main) {
  console.log(`Node ${process.version}, V8 ${process.versions.v8}`);
  console.log('without core-js:', plainNode());
  const run = flaggedNode();
  console.log('with --js-sum-precise, native:', run.native, '| core-js would replace it:', run.coreJsWouldReplace ?? 'no');
  console.table(run.cases);
  console.log(run.shown);
  console.log(run.stringError);
  const { reduce, precise, bothOff } = run.survey;
  console.log({ reduce, precise, bothOff });
}
