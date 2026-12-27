// Browser and runtime support for Math.sumPrecise, read from MDN's
// browser-compat-data and from web-features (the data Baseline is built from).
import { readFileSync } from 'node:fs';

function json(path: string): any {
  // Read the files straight from node_modules: their package exports hide them.
  return JSON.parse(readFileSync(new URL(`../node_modules/${path}`, import.meta.url), 'utf8'));
}

const engines = ['chrome', 'edge', 'firefox', 'safari', 'safari_ios', 'nodejs', 'deno', 'bun'] as const;

export function facts() {
  const bcd = json('@mdn/browser-compat-data/data.json');
  const wf = json('web-features/data.json');
  const support = bcd.javascript.builtins.Math.sumPrecise.__compat.support;
  const added = Object.fromEntries(engines.map((e) => [e, String(support[e].version_added)]));
  const releaseDates = Object.fromEntries(
    (['chrome', 'edge', 'firefox', 'safari'] as const).map((b) => [
      b,
      bcd.browsers[b].releases[added[b]]?.release_date as string,
    ]),
  );
  const status = wf.features['math-sum-precise'].status;
  return {
    bcdVersion: bcd.__meta.version as string,
    webFeaturesVersion: json('web-features/package.json').version as string,
    added,
    releaseDates,
    baseline: status.baseline as string,
    baselineLowDate: status.baseline_low_date as string,
    specUrl: bcd.javascript.builtins.Math.sumPrecise.__compat.spec_url as string,
  };
}

if (import.meta.main) {
  const f = facts();
  console.log(`browser-compat-data ${f.bcdVersion}, web-features ${f.webFeaturesVersion}`);
  console.log('version_added:', f.added);
  console.log('released:', f.releaseDates);
  console.log(`web-features "math-sum-precise": baseline ${JSON.stringify(f.baseline)}, since ${f.baselineLowDate}`);
  console.log(`spec: ${f.specUrl}`);
}
