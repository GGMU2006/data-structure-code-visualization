/**
 * 确定性伪随机数（mulberry32）。
 *
 * 验证测试必须可复现：每条算法用 `seedFor(id)` 得到固定种子，
 * 失败时按同样的种子重跑就能得到同样的输入。
 */

export interface Rng {
  /** [0, 1) */
  next(): number;
  /** 闭区间 [min, max] 的整数 */
  int(min: number, max: number): number;
  /** 以 p 的概率返回 true（默认 0.5） */
  bool(p?: number): boolean;
  pick<T>(items: readonly T[]): T;
  shuffle<T>(items: readonly T[]): T[];
  /** 从不重复的整数区间 [min, max] 中取 count 个互不相同的值 */
  distinctInts(min: number, max: number, count: number): number[];
  /** 从数组里取 count 个互不相同的元素（按随机顺序） */
  sample<T>(items: readonly T[], count: number): T[];
}

export function mulberry32(seed: number): Rng {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const int = (min: number, max: number): number => {
    if (max < min) throw new Error(`rng.int 区间非法：[${min}, ${max}]`);
    return min + Math.floor(next() * (max - min + 1));
  };

  const shuffle = <T>(items: readonly T[]): T[] => {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  };

  return {
    next,
    int,
    bool: (p = 0.5) => next() < p,
    pick: <T>(items: readonly T[]): T => {
      if (items.length === 0) throw new Error('rng.pick 不能用于空数组');
      return items[int(0, items.length - 1)];
    },
    shuffle,
    distinctInts: (min: number, max: number, count: number): number[] => {
      const pool: number[] = [];
      for (let i = min; i <= max; i++) pool.push(i);
      if (count > pool.length) throw new Error(`rng.distinctInts 取值过多：${count} > ${pool.length}`);
      return shuffle(pool).slice(0, count);
    },
    sample: <T>(items: readonly T[], count: number): T[] => {
      if (count > items.length) throw new Error(`rng.sample 取值过多：${count} > ${items.length}`);
      return shuffle(items).slice(0, count);
    },
  };
}

/** FNV-1a：把算法 id 映射成稳定的 32 位种子。 */
export function seedFor(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
