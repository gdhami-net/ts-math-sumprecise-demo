// TypeScript 6.0 (the compiler Angular 22 uses) has no declaration for
// Math.sumPrecise in any lib, esnext included. TypeScript 7.1 adds it in
// lib.es2026.math.d.ts with this same signature, so this file can stay when
// you move to 7.1: the two declarations merge without an error.
interface Math {
  sumPrecise(items: Iterable<number>): number;
}
