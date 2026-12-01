/**
 * 确定性伪随机数发生器（mulberry32）。
 *
 * 目的：让 `verify-core` 的随机输入在任何机器、任何时间都完全一致，
 * 失败可以被精确复现：种子 = GLOBAL_SEED ^ FNV-1a(算法 id)。
 */

export type Rng = () => number;

/** 全局种子：报告里会打印，改动它会改变全部随机用例。 */
export const GLOBAL_SEED = 0x5eed2026;

/** mulberry32：32 位状态，输出 [0, 1) 的浮点数。 */
export function mulberry32(seed: number): Rng {
  let state = seed >>> 0;
  return function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a：把算法 id 映射成稳定的 32 位整数。 */
export function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** 每条算法独立的种子。 */
export function seedFor(id: string): number {
  return (GLOBAL_SEED ^ fnv1a(id)) >>> 0;
}

export function rngFor(id: string): Rng {
  return mulberry32(seedFor(id));
}

/** [lo, hi] 闭区间随机整数。 */
export function randInt(rng: Rng, lo: number, hi: number): number {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

export function randPick<T>(rng: Rng, values: readonly T[]): T {
  return values[randInt(rng, 0, values.length - 1)];
}

export function randInts(rng: Rng, count: number, lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i += 1) out.push(randInt(rng, lo, hi));
  return out;
}

/** 取 count 个互不相同的整数（拒绝采样，要求区间足够大）。 */
export function randDistinctInts(rng: Rng, count: number, lo: number, hi: number): number[] {
  const span = hi - lo + 1;
  if (count > span) throw new Error(`区间 [${lo}, ${hi}] 无法取出 ${count} 个不同整数`);
  const seen = new Set<number>();
  const out: number[] = [];
  while (out.length < count) {
    const value = randInt(rng, lo, hi);
    if (seen.has(value)) continue;
    seen.add(value);
    out.push(value);
  }
  return out;
}

/** Fisher-Yates 洗牌，返回新数组。 */
export function randShuffle<T>(rng: Rng, values: readonly T[]): T[] {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randInt(rng, 0, i);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

export function randString(rng: Rng, length: number, alphabet: string): string {
  let out = '';
  for (let i = 0; i < length; i += 1) out += alphabet[randInt(rng, 0, alphabet.length - 1)];
  return out;
}
