/** Small deterministic generator (mulberry32). All room variety comes from here. */
export class Rng {
  private a: number;
  constructor(seed: number) { this.a = seed >>> 0; }
  next(): number {
    let t = (this.a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n: number): number { return Math.floor(this.next() * n); }
  pick<T>(a: readonly T[]): T { return a[this.int(a.length)]; }
  shuffle<T>(a: readonly T[]): T[] {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = this.int(i + 1); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  }
}
/** The n-th permutation of [0..k), used to number variants. */
export function perm(n: number, k: number): number[] {
  const pool = Array.from({ length: k }, (_, i) => i), out: number[] = [];
  for (let i = k; i > 0; i--) { const j = n % i; n = Math.floor(n / i); out.push(pool.splice(j, 1)[0]); }
  return out;
}
