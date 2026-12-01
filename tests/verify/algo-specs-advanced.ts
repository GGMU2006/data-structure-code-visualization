/**
 * 进阶分类（3 条）的独立验证用例。
 */

import type { AlgoCase } from './algo-support';
import type { Rng } from './algo-rng';
import * as ref from './algo-ref';

function randomString(rng: Rng, length: number, alphabet: string): string {
  let text = '';
  for (let i = 0; i < length; i++) text += alphabet[rng.int(0, alphabet.length - 1)];
  return text;
}

export const ADVANCED_SPECS: Record<string, (rng: Rng) => AlgoCase[]> = {
  'advanced/sliding-window': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const length = rng.int(1, 8);
      const text = randomString(rng, length, 'abcd');
      const best = ref.longestUniqueSubstringLength(text);
      cases.push({
        label: `s="${text}", 第 ${round + 1} 组`,
        input: text,
        check: (actual) => {
          const outputLines = actual.length === 0 ? [] : actual.split('\n');
          if (outputLines.length !== 2) return `应输出两行（长度、子串），实际：${JSON.stringify(actual)}`;
          const printedLength = Number(outputLines[0]);
          const substring = outputLines[1];
          if (!Number.isInteger(printedLength)) return `长度行不是整数：${outputLines[0]}`;
          if (printedLength !== best) return `最长长度 ${printedLength}，参考 ${best}`;
          if (substring.length !== printedLength) {
            return `子串 "${substring}" 的长度 ${substring.length} ≠ 打印长度 ${printedLength}`;
          }
          if (!text.includes(substring)) return `子串 "${substring}" 不是输入 "${text}" 的子串`;
          if (new Set(substring.split('')).size !== substring.length) {
            return `子串 "${substring}" 含重复字符`;
          }
          return null;
        },
      });
    }
    return cases;
  },

  'advanced/two-pointers': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(3, 8);
      const values = Array.from({ length: n }, () => rng.int(-8, 8));
      const expected = ref.threeSumUnique(values).map((triplet) => ref.sortedKey(triplet));
      cases.push({
        label: `n=${n}, values=[${values.join(',')}]，第 ${round + 1} 组`,
        input: `${n}\n${values.join(' ')}`,
        check: (actual) => {
          const rows = actual.trim().length === 0 ? [] : ref.parseNumberRows(actual);
          if (rows.some((row) => row.length !== 3)) return `存在非三元组输出行：${actual}`;
          const keys = rows.map((row) => ref.sortedKey(row));
          if (new Set(keys).size !== keys.length) return `输出包含重复三元组：${actual}`;
          const actualKeys = [...keys].sort();
          const expectedKeys = [...expected].sort();
          if (actualKeys.join('|') !== expectedKeys.join('|')) {
            return `三元组集合不符：期望 [${expectedKeys.join(' | ')}]，实际 [${actualKeys.join(' | ')}]`;
          }
          return null;
        },
      });
    }
    return cases;
  },

  'advanced/binary-answer': (rng) => {
    const cases: AlgoCase[] = [];
    for (let round = 0; round < 3; round++) {
      const n = rng.int(1, 8);
      const piles = Array.from({ length: n }, () => rng.int(1, 20));
      const total = ref.sum(piles);
      const h = rng.int(n, total + 3);
      cases.push({
        label: `n=${n}, h=${h}, piles=[${piles.join(',')}]，第 ${round + 1} 组`,
        input: `${n} ${h}\n${piles.join(' ')}`,
        expected: `${ref.minEatingSpeed(piles, h)}`,
      });
    }
    return cases;
  },
};
