// Type-checks types-probe/probe.ts under TypeScript 6.0.3 and 7.1.2, with and
// without src/math-sum-precise.d.ts, and records what tsc prints. The
// tsconfig files it writes go to types-probe/tmp/ (git-ignored).
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const tmp = join(root, 'types-probe', 'tmp');

export const compilers = {
  '6.0.3': join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
  '7.1.2': join(root, 'node_modules', 'typescript-7.1', 'bin', 'tsc'),
} as const;

export interface Probe {
  ts: keyof typeof compilers;
  lib: string[];
  declaration: boolean;
}

export const probes: Probe[] = [
  { ts: '6.0.3', lib: ['es2022', 'dom'], declaration: false },
  { ts: '6.0.3', lib: ['esnext', 'dom'], declaration: false },
  { ts: '6.0.3', lib: ['es2022', 'dom'], declaration: true },
  { ts: '7.1.2', lib: ['es2022', 'dom'], declaration: false },
  { ts: '7.1.2', lib: ['es2025', 'dom'], declaration: false },
  { ts: '7.1.2', lib: ['es2026', 'dom'], declaration: false },
  { ts: '7.1.2', lib: ['esnext', 'dom'], declaration: false },
  { ts: '7.1.2', lib: ['es2026', 'dom'], declaration: true },
];

export interface ProbeResult {
  label: string;
  ok: boolean;
  output: string;
}

export function label(p: Probe): string {
  return `TypeScript ${p.ts}, lib ${p.lib.join(' + ')}${p.declaration ? ', with math-sum-precise.d.ts' : ''}`;
}

export function runProbes(): ProbeResult[] {
  mkdirSync(tmp, { recursive: true });
  return probes.map((p, i) => {
    const config = join(tmp, `tsconfig.${i}.json`);
    const files = ['../probe.ts', ...(p.declaration ? ['../../src/math-sum-precise.d.ts'] : [])];
    writeFileSync(
      config,
      JSON.stringify({ compilerOptions: { target: 'ES2022', lib: p.lib, strict: true, noEmit: true, types: [] }, files }),
    );
    try {
      const out = execFileSync(process.execPath, [compilers[p.ts], '-p', config, '--pretty', 'false'], {
        encoding: 'utf8',
      });
      return { label: label(p), ok: true, output: out.trim() };
    } catch (e) {
      const err = e as { stdout?: string; stderr?: string };
      return { label: label(p), ok: false, output: `${err.stdout ?? ''}${err.stderr ?? ''}`.trim() };
    }
  });
}

if (import.meta.main) {
  for (const r of runProbes()) {
    console.log(`${r.ok ? 'compiles' : 'ERROR   '}  ${r.label}`);
    if (r.output) console.log('          ' + r.output.replaceAll('\n', '\n          '));
  }
}
