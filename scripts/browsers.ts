// Runs src/run-all.ts inside real browsers, with no polyfill, so every number
// comes from the browser's own Math.sumPrecise. The .ts sources are served to
// the page through page.route, with their types stripped by Node.
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import {
  chromium,
  firefox,
  webkit,
  type Browser,
  type BrowserType,
  type LaunchOptions,
  type Page,
} from 'playwright-core';
import type { RunAll } from '../src/run-all.ts';

interface Engine {
  name: string;
  type: BrowserType;
  options: LaunchOptions;
}

// playwright-core 1.66.0 drives Chromium 160 (headless shell), Firefox 162 and
// WebKit 27.2. The msedge channel is the Edge installed on this machine.
export const engines: Engine[] = [
  { name: 'Chromium', type: chromium, options: {} },
  { name: 'Firefox', type: firefox, options: {} },
  { name: 'WebKit', type: webkit, options: {} },
  { name: 'Edge (installed)', type: chromium, options: { channel: 'msedge' } },
];

export interface BrowserRun extends RunAll {
  name: string;
  version: string;
}

// A blank page that can import the demo's src/*.ts files as plain JavaScript.
export async function openDemoPage(browser: Browser): Promise<Page> {
  const page = await browser.newPage();
  await page.route('http://demo.test/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') {
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>sumPrecise</title>' });
    }
    const source = readFileSync(new URL(`..${path}`, import.meta.url), 'utf8');
    return route.fulfill({ contentType: 'text/javascript', body: stripTypeScriptTypes(source) });
  });
  await page.goto('http://demo.test/');
  return page;
}

export async function runInBrowsers(): Promise<BrowserRun[]> {
  const runs: BrowserRun[] = [];
  for (const engine of engines) {
    const browser = await engine.type.launch({ headless: true, ...engine.options });
    try {
      const page = await openDemoPage(browser);
      const result = (await page.evaluate(
        async (url) => (await import(url)).runAll(),
        '/src/run-all.ts',
      )) as RunAll;
      runs.push({ name: engine.name, version: browser.version(), ...result });
    } finally {
      await browser.close();
    }
  }
  return runs;
}

if (import.meta.main) {
  for (const run of await runInBrowsers()) {
    console.log(`\n${run.name} ${run.version}, native: ${run.native}, core-js would replace it: ${run.coreJsWouldReplace ?? 'no'}`);
    console.table(run.cases);
    console.log(run.shown);
    console.log(run.stringError);
    const { reduce, precise, cents, bothOff } = run.survey;
    console.log({ reduce, precise, cents, bothOff });
  }
}
