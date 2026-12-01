/**
 * 独立于实现的算法正确性验证 —— core 六大分类（51 条）。
 *
 * 与 `tests/content/conformance.test.ts` 的区别：
 * - conformance 只比较 stdout 与作者手写的 expectedOutput，作者把同一个错误写进两处时无法发现；
 * - 这里用确定性随机输入（mulberry32，n ≤ 12）驱动 `runC`，再用 TypeScript 参考实现
 *   （core-refs.ts）独立算出语义结果，做交叉验证。
 *
 * 覆盖：linear(12) + stack-queue(9) + array-string(7) + tree(10) + search(4) + sort(9) = 51。
 * 运行：pnpm.cmd vitest run tests/verify/verify-core.test.ts
 */

import { describe, expect, it } from 'vitest';
import { algorithmsOf } from '@content/catalog/registry';
import type { AlgorithmMeta, CategoryId } from '@content/catalog/types';
import {
  GLOBAL_SEED,
  fnv1a,
  randDistinctInts,
  randInt,
  randInts,
  randPick,
  randShuffle,
  randString,
  rngFor,
  seedFor,
  type Rng,
} from './core-rng';
import { assertEqual, assertTrue, runAlgorithmStdin, runVerifyCases, type CaseContext, type VerifyCase } from './core-harness';
import * as ref from './core-refs';

const SCOPE: CategoryId[] = ['linear', 'stack-queue', 'array-string', 'tree', 'search', 'sort'];

// ============================================================
// 小工具
// ============================================================

function c(label: string, stdin: string, check: (ctx: CaseContext) => void): VerifyCase {
  return { label, stdin, check };
}

function lineAt(ctx: CaseContext, index: number): string {
  return ctx.lines[index] ?? '';
}

/** 把一行按空白切成整数数组（空行 → []）。 */
function ints(line: string | undefined): number[] {
  const text = (line ?? '').trim();
  if (text === '') return [];
  return text.split(/\s+/u).map((piece) => Number(piece));
}

function expectLine(ctx: CaseContext, index: number, expected: string, label = ''): void {
  assertEqual(ctx, `第 ${index + 1} 行${label ? `（${label}）` : ''}`, expected, lineAt(ctx, index));
}

/** 断言第 index 行以 prefix 开头，并返回去掉前缀后的内容。 */
function afterPrefix(ctx: CaseContext, index: number, prefix: string): string {
  const line = lineAt(ctx, index);
  assertTrue(ctx, `第 ${index + 1} 行以 ${JSON.stringify(prefix)} 开头`, line.startsWith(prefix), line);
  return line.slice(prefix.length);
}

function stdinList(values: readonly number[]): string {
  return `${values.length}\n${values.join(' ')}`;
}

function randomList(rng: Rng, maxN: number, lo = -60, hi = 99): { n: number; values: number[] } {
  const n = randInt(rng, 1, maxN);
  return { n, values: randInts(rng, n, lo, hi) };
}

/** 在 [lo, hi] 里挑一个不在 values 中的整数。 */
function keyOutside(rng: Rng, values: readonly number[], lo: number, hi: number): number {
  const present = new Set(values);
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const candidate = randInt(rng, lo, hi);
    if (!present.has(candidate)) return candidate;
  }
  let candidate = hi + 1;
  while (present.has(candidate)) candidate += 1;
  return candidate;
}

/** 尾部单行整数列表的通用用例：输入 `n` + 序列，输出序列。 */
function listCases(
  rng: Rng,
  maxN: number,
  expected: (values: readonly number[]) => number[],
  count = 4,
  lo = -60,
  hi = 99,
): VerifyCase[] {
  const cases: VerifyCase[] = [];
  for (let k = 0; k < count; k += 1) {
    const { n, values } = randomList(rng, maxN, lo, hi);
    cases.push(
      c(`随机 #${k + 1}（n=${n}）`, stdinList(values), (ctx) => {
        assertEqual(ctx, '输出序列', expected(values), ints(lineAt(ctx, 0)));
      }),
    );
  }
  // 单元素边界
  const single = randInt(rng, lo, hi);
  cases.push(
    c('单元素', stdinList([single]), (ctx) => {
      assertEqual(ctx, '输出序列', expected([single]), ints(lineAt(ctx, 0)));
    }),
  );
  return cases;
}

/** 1 基位序删除类算法（先输出被删值，再输出剩余序列）。 */
function deleteCases(rng: Rng, maxN: number): VerifyCase[] {
  const cases: VerifyCase[] = [];
  for (let k = 0; k < 4; k += 1) {
    const { n, values } = randomList(rng, maxN);
    const pos = randInt(rng, 1, n);
    const removed = ref.listDeleteAt(values, pos);
    cases.push(
      c(`删除第 ${pos} 个（n=${n}）`, `${stdinList(values)}\n${pos}`, (ctx) => {
        expectLine(ctx, 0, `deleted ${removed.value}`, '被删元素');
        assertEqual(ctx, '删除后序列', removed.rest, ints(lineAt(ctx, 1)));
      }),
    );
  }
  return cases;
}

/** 1 基位序插入类算法。 */
function insertCases(rng: Rng, maxN: number): VerifyCase[] {
  const cases: VerifyCase[] = [];
  for (let k = 0; k < 4; k += 1) {
    const { n, values } = randomList(rng, maxN);
    const pos = randInt(rng, 1, n + 1);
    const value = randInt(rng, -50, 99);
    cases.push(
      c(`插入 pos=${pos} x=${value}（n=${n}）`, `${stdinList(values)}\n${pos} ${value}`, (ctx) => {
        assertEqual(ctx, '插入后序列', ref.listInsertAt(values, pos, value), ints(lineAt(ctx, 0)));
      }),
    );
  }
  return cases;
}

/** 树的遍历类算法：随机建树 → 先序 + -1 序列化 → 与参考遍历对比。 */
function traversalCases(
  prefix: string,
  traversal: (root: ref.TreeNode | null) => number[],
  maxNodes = 8,
): (rng: Rng) => VerifyCase[] {
  return (rng: Rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 4; k += 1) {
      const n = randInt(rng, 1, maxNodes);
      const labels = randDistinctInts(rng, n, 1, 99);
      const root = ref.randomBinaryTree(rng, n, labels);
      const tokens = ref.encodePreorderWithNulls(root);
      const expected = traversal(root);
      cases.push(
        c(`随机 #${k + 1}（n=${n}）`, tokens.join(' '), (ctx) => {
          const body = afterPrefix(ctx, 0, prefix);
          assertEqual(ctx, '遍历序列', expected, ints(body));
        }),
      );
    }
    return cases;
  };
}

// ============================================================
// 随机输入生成器（表达式 / 括号 / AVL 分组）
// ============================================================

/** 随机合法括号串（嵌套层数 ≤ 3）。 */
function randomBalancedBrackets(rng: Rng): string {
  const opens = ['(', '[', '{'];
  const closes = [')', ']', '}'];
  const pairs = randInt(rng, 1, 3);
  const pending: number[] = [];
  let out = '';
  for (let i = 0; i < pairs; i += 1) {
    const kind = randInt(rng, 0, 2);
    out += opens[kind];
    pending.push(kind);
    if (pending.length > 0 && rng() < 0.55) out += closes[pending.pop() as number];
  }
  while (pending.length > 0) out += closes[pending.pop() as number];
  return out;
}

function mutateBrackets(rng: Rng, text: string): string {
  const chars = [...text];
  const alphabet = ['(', ')', '[', ']', '{', '}'];
  const mode = randInt(rng, 0, 2);
  if (mode === 0 && chars.length > 0) {
    chars[randInt(rng, 0, chars.length - 1)] = randPick(rng, alphabet);
  } else if (mode === 1 && chars.length > 1) {
    chars.splice(randInt(rng, 0, chars.length - 1), 1);
  } else {
    chars.splice(randInt(rng, 0, chars.length), 0, randPick(rng, alphabet));
  }
  return chars.join('');
}

/** 随机中缀表达式：单字母操作数、+ - * /、可带冗余括号。 */
function randomInfix(rng: Rng, leaves: number): string {
  if (leaves <= 1) return randPick(rng, ['a', 'b', 'c', 'd', 'e']);
  const leftLeaves = randInt(rng, 1, leaves - 1);
  const left = randomInfix(rng, leftLeaves);
  const right = randomInfix(rng, leaves - leftLeaves);
  const op = randPick(rng, ['+', '-', '*', '/']);
  const body = `${left}${op}${right}`;
  return rng() < 0.4 ? `(${body})` : body;
}

interface GeneratedExpr {
  postfix: string[];
  value: number;
}

/** 随机生成「求值全程非负、不除零、数值可控」的后缀表达式。 */
function generateValueExpr(rng: Rng, leaves: number): GeneratedExpr {
  if (leaves <= 1) {
    const value = randInt(rng, 1, 20);
    return { postfix: [String(value)], value };
  }
  const leftLeaves = randInt(rng, 1, leaves - 1);
  const left = generateValueExpr(rng, leftLeaves);
  const right = generateValueExpr(rng, leaves - leftLeaves);
  const a = left.value;
  const b = right.value;
  const pick = randInt(rng, 0, 3);
  let op: string;
  let value: number;
  if (pick === 0) {
    op = '+';
    value = a + b;
  } else if (pick === 1) {
    if (a >= b) {
      op = '-';
      value = a - b;
    } else {
      op = '+';
      value = a + b;
    }
  } else if (pick === 2) {
    if (a * b <= 200) {
      op = '*';
      value = a * b;
    } else {
      op = '+';
      value = a + b;
    }
  } else if (b !== 0 && a % b === 0) {
    op = '/';
    value = a / b;
  } else {
    op = '+';
    value = a + b;
  }
  return { postfix: [...left.postfix, ...right.postfix, op], value };
}

/**
 * 3 个互异关键字插入 AVL 的期望结果：
 * 平衡后根必为中位数，先序恒为 [中, 小, 大]；
 * 标签由插入顺序模式决定（降序 LL / 升序 RR / 大-小-中 LR / 小-大-中 RL），
 * 其余模式（先中位数）不触发旋转，没有标签。
 */
function expectedThreeNodeAvl(values: readonly number[]): { label: string; preorder: number[] } {
  const [first, second] = values;
  const sorted = ref.ascending(values);
  const [small, mid, large] = sorted;
  let label = '';
  if (first === large && second === mid) label = 'LL case: ';
  else if (first === small && second === mid) label = 'RR case: ';
  else if (first === large && second === small) label = 'LR case: ';
  else if (first === small && second === large) label = 'RL case: ';
  return { label, preorder: [mid, small, large] };
}

/** 按排序模式（1=最小 2=中间 3=最大）生成一组 3 个互异关键字。 */
function avlGroup(rng: Rng, pattern: readonly number[]): number[] {
  const ranks = ref.ascending(randDistinctInts(rng, 3, 1, 99));
  return pattern.map((rank) => ranks[rank - 1]);
}

// ============================================================
// 各算法的独立验证规则
// ============================================================

const SPECS: Record<string, (rng: Rng) => VerifyCase[]> = {
  // ----------------------------------------------------------
  // 线性表
  // ----------------------------------------------------------
  'linear/singly-tail': (rng) => listCases(rng, 10, (values) => [...values]),
  'linear/singly-head': (rng) => listCases(rng, 10, ref.listReverse),
  'linear/reverse': (rng) => listCases(rng, 10, ref.listReverse),
  'linear/sequence-insert': (rng) => insertCases(rng, 10),
  'linear/singly-insert': (rng) => insertCases(rng, 10),
  'linear/sequence-delete': (rng) => deleteCases(rng, 10),
  'linear/singly-delete': (rng) => deleteCases(rng, 10),

  'linear/sequence-traverse': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 4; k += 1) {
      const { n, values } = randomList(rng, 10);
      cases.push(
        c(`随机 #${k + 1}（n=${n}）`, stdinList(values), (ctx) => {
          assertEqual(ctx, '按存储顺序输出', values, ints(lineAt(ctx, 0)));
          const match = /^sum = (-?\d+)$/u.exec(lineAt(ctx, 1));
          if (!match) assertTrue(ctx, 'sum 行格式', false, lineAt(ctx, 1));
          assertEqual(ctx, '元素之和', ref.sum(values), match ? Number(match[1]) : Number.NaN);
        }),
      );
    }
    return cases;
  },

  'linear/sequence-search': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 5; k += 1) {
      const n = randInt(rng, 1, 10);
      const values = randDistinctInts(rng, n, -30, 60);
      const hit = k % 2 === 0;
      const key = hit ? values[randInt(rng, 0, n - 1)] : keyOutside(rng, values, -30, 60);
      const expectedText = hit ? String(values.indexOf(key) + 1) : 'not found';
      cases.push(
        c(`${hit ? '命中' : '落空'} n=${n} key=${key}`, `${stdinList(values)}\n${key}`, (ctx) => {
          assertEqual(ctx, '查找结果', expectedText, lineAt(ctx, 0).trim());
        }),
      );
    }
    return cases;
  },

  'linear/static-list': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 4; k += 1) {
      const { n, values } = randomList(rng, 10);
      const pos = randInt(rng, 1, n);
      const logical = ref.listReverse(values); // 头插建表 → 逻辑顺序是输入的逆序
      const removed = ref.listDeleteAt(logical, pos);
      cases.push(
        c(`删除第 ${pos} 个（n=${n}）`, `${stdinList(values)}\n${pos}`, (ctx) => {
          assertEqual(ctx, '逻辑序列（头插 → 逆序）', logical, ints(lineAt(ctx, 0)));
          expectLine(ctx, 1, `deleted ${removed.value}`, '被删元素');
          assertEqual(ctx, '删除后序列', removed.rest, ints(lineAt(ctx, 2)));
        }),
      );
    }
    return cases;
  },

  'linear/doubly-insert': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 4; k += 1) {
      const { n, values } = randomList(rng, 10);
      const pos = randInt(rng, 1, n + 1);
      const value = randInt(rng, -50, 99);
      const dpos = randInt(rng, 1, n + 1);
      const inserted = ref.listInsertAt(values, pos, value);
      const removed = ref.listDeleteAt(inserted, dpos);
      cases.push(
        c(`pos=${pos} x=${value} dpos=${dpos}（n=${n}）`, `${stdinList(values)}\n${pos} ${value}\n${dpos}`, (ctx) => {
          assertEqual(ctx, '插入后序列', inserted, ints(lineAt(ctx, 0)));
          expectLine(ctx, 1, `deleted ${removed.value}`, '被删元素');
          assertEqual(ctx, '删除后序列', removed.rest, ints(lineAt(ctx, 2)));
        }),
      );
    }
    return cases;
  },

  'linear/circular-josephus': (rng) => {
    const cases: VerifyCase[] = [];
    const fixed: Array<[number, number]> = [
      [5, 3],
      [7, 2],
      [6, 1],
      [1, 1],
    ];
    for (const [n, m] of fixed) {
      cases.push(
        c(`固定 n=${n} m=${m}`, `${n} ${m}`, (ctx) => {
          assertEqual(ctx, '出列顺序', ref.josephusOrder(n, m), ints(lineAt(ctx, 0)));
        }),
      );
    }
    for (let k = 0; k < 4; k += 1) {
      const n = randInt(rng, 1, 12);
      const m = randInt(rng, 1, 9);
      cases.push(
        c(`随机 n=${n} m=${m}`, `${n} ${m}`, (ctx) => {
          assertEqual(ctx, '出列顺序', ref.josephusOrder(n, m), ints(lineAt(ctx, 0)));
        }),
      );
    }
    return cases;
  },

  // ----------------------------------------------------------
  // 栈与队列
  // ----------------------------------------------------------
  'stack-queue/bracket-match': (rng) => {
    const cases: VerifyCase[] = [];
    const texts: string[] = [];
    texts.push(randomBalancedBrackets(rng));
    texts.push(mutateBrackets(rng, randomBalancedBrackets(rng)));
    let randomText = '';
    const randomLength = randInt(rng, 1, 8);
    for (let i = 0; i < randomLength; i += 1) randomText += randPick(rng, ['(', ')', '[', ']', '{', '}']);
    texts.push(randomText);
    // 固定边界：合法嵌套 / 交叉嵌套 / 左括号多余 / 右括号多余
    texts.push('([{}])', '([)]', '(()', '())');
    for (const text of texts) {
      cases.push(
        c(`括号串 ${JSON.stringify(text)}`, text, (ctx) => {
          assertEqual(ctx, '匹配结论', ref.bracketsBalanced(text) ? 'YES' : 'NO', lineAt(ctx, 0).trim());
        }),
      );
    }
    return cases;
  },

  'stack-queue/infix-to-postfix': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 5; k += 1) {
      const leaves = randInt(rng, 1, 4);
      const expression = randomInfix(rng, leaves);
      cases.push(
        c(`随机 #${k + 1}（${expression}）`, expression, (ctx) => {
          assertEqual(ctx, '后缀表达式', ref.infixToPostfix(expression), lineAt(ctx, 0).trim());
        }),
      );
    }
    const fixed = ['(a+b)*c', 'a+b*c', 'a*b+c*d', 'a+b-c', '((a))', 'a+b-(c-d)/e'];
    for (const expression of fixed) {
      cases.push(
        c(`固定 ${expression}`, expression, (ctx) => {
          assertEqual(ctx, '后缀表达式', ref.infixToPostfix(expression), lineAt(ctx, 0).trim());
        }),
      );
    }
    return cases;
  },

  'stack-queue/postfix-eval': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 5; k += 1) {
      const leaves = randInt(rng, 1, 5);
      const generated = generateValueExpr(rng, leaves);
      const stdin = `${generated.postfix.length}\n${generated.postfix.join(' ')}`;
      cases.push(
        c(`随机 #${k + 1}（${generated.postfix.join(' ')}）`, stdin, (ctx) => {
          assertEqual(ctx, '表达式求值', generated.value, Number(lineAt(ctx, 0).trim()));
        }),
      );
    }
    const fixed: Array<[string[], number]> = [
      [['3', '4', '+', '5', '*'], 35],
      [['6', '2', '3', '*', '-', '4', '+'], 4],
      [['8', '3', '-'], 5],
      [['7'], 7],
    ];
    for (const [tokens, value] of fixed) {
      cases.push(
        c(`固定 ${tokens.join(' ')}`, `${tokens.length}\n${tokens.join(' ')}`, (ctx) => {
          assertEqual(ctx, '表达式求值', value, Number(lineAt(ctx, 0).trim()));
        }),
      );
    }
    return cases;
  },

  'stack-queue/stack-sequence': (rng) => listCases(rng, 8, ref.listReverse),
  'stack-queue/stack-link': (rng) => listCases(rng, 10, ref.listReverse),
  'stack-queue/queue-link': (rng) => listCases(rng, 10, (values) => [...values]),

  'stack-queue/circular-queue': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 5; k += 1) {
      const n = randInt(rng, 1, 6);
      const values = randInts(rng, n, 1, 99);
      const dequeue = randInt(rng, 0, n);
      const maxExtra = Math.min(3, 7 - n); // 保证 n + m ≤ 7，不会绕回覆盖未出队元素
      const m = randInt(rng, 0, maxExtra);
      const extra = randInts(rng, m, 1, 99);
      const stdin = `${stdinList(values)}\n${dequeue}\n${m}${m > 0 ? `\n${extra.join(' ')}` : ''}`;
      const expectedCount = n - dequeue + m;
      cases.push(
        c(`入队 ${n} / 出队 ${dequeue} / 再入队 ${m}`, stdin, (ctx) => {
          assertEqual(ctx, '前 k 次出队', values.slice(0, dequeue), ints(lineAt(ctx, 0)));
          expectLine(ctx, 1, `count = ${expectedCount}`, '队列长度');
          assertEqual(ctx, '剩余队列', [...values.slice(dequeue), ...extra], ints(lineAt(ctx, 2)));
        }),
      );
    }
    return cases;
  },

  'stack-queue/deque': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 4; k += 1) {
      const n = randInt(rng, 4, 8);
      const values = randInts(rng, n, 1, 99);
      const expected = ref.dequeSemantics(values);
      cases.push(
        c(`n=${n}`, stdinList(values), (ctx) => {
          assertEqual(ctx, '两端出队', expected.popped, ints(lineAt(ctx, 0)));
          assertEqual(ctx, '队列剩余', expected.rest, ints(lineAt(ctx, 1)));
        }),
      );
    }
    return cases;
  },

  'stack-queue/monotonic-stack': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 5; k += 1) {
      const n = randInt(rng, 1, 12);
      const values = randInts(rng, n, -20, 30);
      cases.push(
        c(`随机 #${k + 1}（n=${n}）`, stdinList(values), (ctx) => {
          assertEqual(ctx, '下一个更大元素', ref.nextGreaterToRight(values), ints(lineAt(ctx, 0)));
        }),
      );
    }
    return cases;
  },

  // ----------------------------------------------------------
  // 数组与串
  // ----------------------------------------------------------
  'array-string/array-address': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 5; k += 1) {
      const rows = randInt(rng, 2, 6);
      const cols = randInt(rng, 2, 6);
      const base = randInt(rng, 100, 5000);
      const size = randInt(rng, 1, 8);
      const i = randInt(rng, 0, rows - 1);
      const j = randInt(rng, 0, cols - 1);
      const address = ref.rowMajorAddress(rows, cols, base, size, i, j);
      cases.push(
        c(`A[${i}][${j}] of ${rows}x${cols}`, `${rows} ${cols} ${base} ${size} ${i} ${j}`, (ctx) => {
          expectLine(ctx, 0, `k = ${i} * ${cols} + ${j} = ${address.k}`, '线性下标');
          expectLine(ctx, 1, `LOC(A[${i}][${j}]) = ${base} + ${address.k} * ${size} = ${address.loc}`, '字节地址');
        }),
      );
    }
    return cases;
  },

  'array-string/kmp': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 5; k += 1) {
      const n = randInt(rng, 1, 10);
      const m = randInt(rng, 1, 8);
      const haystack = randString(rng, n, 'abc');
      const needle = randString(rng, m, 'abc');
      const expectedNext = ref.kmpNextByDefinition(needle);
      const position = ref.firstOccurrence(haystack, needle);
      cases.push(
        c(`S=${haystack} T=${needle}`, `${haystack}\n${needle}`, (ctx) => {
          const body = afterPrefix(ctx, 0, 'next: ');
          assertEqual(ctx, 'next 数组', expectedNext, ints(body));
          expectLine(ctx, 1, position >= 0 ? `match at ${position}` : 'not found', '首次匹配位置');
        }),
      );
    }
    const fixed: Array<[string, string]> = [
      ['ababa', 'aba'],
      ['aaaaa', 'aa'],
      ['abcabcacb', 'abc'],
      ['ababcd', 'abd'],
    ];
    for (const [haystack, needle] of fixed) {
      const position = ref.firstOccurrence(haystack, needle);
      cases.push(
        c(`固定 S=${haystack} T=${needle}`, `${haystack}\n${needle}`, (ctx) => {
          const body = afterPrefix(ctx, 0, 'next: ');
          assertEqual(ctx, 'next 数组', ref.kmpNextByDefinition(needle), ints(body));
          expectLine(ctx, 1, position >= 0 ? `match at ${position}` : 'not found', '首次匹配位置');
        }),
      );
    }
    return cases;
  },

  'array-string/naive-match': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 5; k += 1) {
      const n = randInt(rng, 1, 10);
      const m = randInt(rng, 1, 6);
      const haystack = randString(rng, n, 'ab');
      const needle = randString(rng, m, 'ab');
      const positions = ref.allOccurrences(haystack, needle);
      cases.push(
        c(`S=${haystack} T=${needle}`, `${haystack}\n${needle}`, (ctx) => {
          if (positions.length === 0) {
            expectLine(ctx, 0, 'not found', '无匹配');
            return;
          }
          const body = afterPrefix(ctx, 0, 'matches: ');
          assertEqual(ctx, '全部匹配位置（含重叠）', positions, ints(body));
        }),
      );
    }
    return cases;
  },

  'array-string/sparse-triplet': (rng) => {
    const cases: VerifyCase[] = [];
    // t = 0 边界
    const emptyRows = randInt(rng, 2, 6);
    const emptyCols = randInt(rng, 2, 6);
    cases.push(
      c('没有非零元（t=0）', `${emptyRows} ${emptyCols} 0`, (ctx) => {
        expectLine(ctx, 0, 'triplets:', '表头');
        assertEqual(ctx, '三元组行数', 1, ctx.lines.length);
      }),
    );
    for (let k = 0; k < 4; k += 1) {
      const rows = randInt(rng, 2, 6);
      const cols = randInt(rng, 2, 6);
      const t = randInt(rng, 1, 5);
      const cells = new Set<string>();
      const triplets: number[][] = [];
      while (triplets.length < t) {
        const r = randInt(rng, 0, rows - 1);
        const c = randInt(rng, 0, cols - 1);
        const key = `${r},${c}`;
        if (cells.has(key)) continue;
        cells.add(key);
        triplets.push([r, c, randInt(rng, -9, 30)]);
      }
      const stdin = `${rows} ${cols} ${t}\n${triplets.map((row) => row.join(' ')).join('\n')}`;
      cases.push(
        c(`t=${t}（${rows}x${cols}）`, stdin, (ctx) => {
          expectLine(ctx, 0, 'triplets:', '表头');
          assertEqual(ctx, '三元组表', triplets, ctx.lines.slice(1).map((line) => ints(line)));
        }),
      );
    }
    return cases;
  },

  'array-string/symmetric-matrix': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 4; k += 1) {
      const n = randInt(rng, 2, 6);
      const matrix: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      for (let i = 0; i < n; i += 1) {
        for (let j = 0; j <= i; j += 1) {
          const value = randInt(rng, -9, 30);
          matrix[i][j] = value;
          matrix[j][i] = value;
        }
      }
      const packed = ref.lowerTriangleRowMajor(matrix, n);
      const row = 1;
      const col = n - 1;
      const index = ref.lowerTriangleIndex(col, row);
      const stdin = `${n}\n${matrix.map((line) => line.join(' ')).join('\n')}`;
      cases.push(
        c(`n=${n}`, stdin, (ctx) => {
          const body = afterPrefix(ctx, 0, 'packed: ');
          assertEqual(ctx, '下三角压缩序列', packed, ints(body));
          expectLine(ctx, 1, `A[${row}][${col}] = sa[${index}] = ${matrix[row][col]}`, '上三角元素映射');
        }),
      );
    }
    return cases;
  },

  'array-string/triangular-matrix': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 4; k += 1) {
      const n = randInt(rng, 2, 6);
      const constant = randInt(rng, -9, 30);
      const matrix: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      for (let i = 0; i < n; i += 1) {
        for (let j = 0; j < n; j += 1) {
          matrix[i][j] = j <= i ? randInt(rng, -9, 30) : constant;
        }
      }
      const lower = ref.lowerTriangleRowMajor(matrix, n);
      const packed = [...lower, constant];
      const index = (n * (n + 1)) / 2;
      const stdin = `${n}\n${matrix.map((line) => line.join(' ')).join('\n')}`;
      cases.push(
        c(`n=${n}（上三角常量 ${constant}）`, stdin, (ctx) => {
          const body = afterPrefix(ctx, 0, 'packed: ');
          assertEqual(ctx, '下三角 + 常量槽', packed, ints(body));
          expectLine(ctx, 1, `A[0][${n - 1}] = sa[${index}] = ${constant}`, '常量槽映射');
        }),
      );
    }
    return cases;
  },

  'array-string/tridiagonal-matrix': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 4; k += 1) {
      const n = randInt(rng, 3, 6);
      const matrix: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      for (let i = 0; i < n; i += 1) {
        for (let j = 0; j < n; j += 1) {
          if (Math.abs(i - j) <= 1) matrix[i][j] = randInt(rng, -9, 30);
        }
      }
      const packed = ref.tridiagonalRowMajor(matrix, n);
      const row = n - 2;
      const col = n - 3;
      const index = 2 * row + col;
      // 独立核对「一维下标 = 2i + j」这个映射本身
      const mapped = index >= 0 && index < packed.length ? packed[index] : Number.NaN;
      const stdin = `${n}\n${matrix.map((line) => line.join(' ')).join('\n')}`;
      cases.push(
        c(`n=${n}`, stdin, (ctx) => {
          assertTrue(ctx, '参考实现的 2i+j 映射自洽', mapped === matrix[row][col], { index, mapped });
          const body = afterPrefix(ctx, 0, 'packed: ');
          assertEqual(ctx, '三对角压缩序列', packed, ints(body));
          expectLine(ctx, 1, `A[${row}][${col}] = sa[${index}] = ${matrix[row][col]}`, '带内元素映射');
        }),
      );
    }
    return cases;
  },

  // ----------------------------------------------------------
  // 树
  // ----------------------------------------------------------
  'tree/preorder': traversalCases('preorder: ', ref.preorderValues),
  'tree/inorder': traversalCases('inorder: ', ref.inorderValues),
  'tree/postorder': traversalCases('postorder: ', ref.postorderValues),
  'tree/level-order': traversalCases('level order: ', ref.levelOrderValues),
  'tree/threaded': traversalCases('threaded inorder: ', ref.inorderValues),

  'tree/bst-insert': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 5; k += 1) {
      const n = randInt(rng, 1, 10);
      const values = randDistinctInts(rng, n, -50, 99);
      const expected = ref.sortedUnique(values);
      cases.push(
        c(`随机 #${k + 1}（n=${n}）`, stdinList(values), (ctx) => {
          const body = afterPrefix(ctx, 0, 'inorder: ');
          assertEqual(ctx, 'BST 中序 = 去重升序', expected, ints(body));
        }),
      );
    }
    return cases;
  },

  'tree/bst-search': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 6; k += 1) {
      const n = randInt(rng, 1, 10);
      const values = randDistinctInts(rng, n, -50, 99);
      const tree = ref.bstFrom(values);
      const hit = k % 2 === 0;
      const key = hit ? values[randInt(rng, 0, n - 1)] : keyOutside(rng, values, -50, 99);
      const expected = ref.bstSearchPath(tree, key);
      cases.push(
        c(`${hit ? '命中' : '落空'} key=${key}（n=${n}）`, `${stdinList(values)}\n${key}`, (ctx) => {
          const body = afterPrefix(ctx, 0, 'path: ');
          assertEqual(ctx, '查找路径', expected.path, ints(body));
          expectLine(ctx, 1, expected.found ? `found ${key}` : `not found ${key}`, '查找结论');
        }),
      );
    }
    return cases;
  },

  'tree/bst-delete': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 6; k += 1) {
      const n = randInt(rng, 1, 10);
      const values = randDistinctInts(rng, n, -50, 99);
      const before = ref.sortedUnique(values);
      const hit = k % 2 === 0;
      const key = hit ? before[randInt(rng, 0, before.length - 1)] : keyOutside(rng, values, -50, 99);
      const after = before.filter((value) => value !== key);
      cases.push(
        c(`${hit ? '删除存在' : '删除不存在'} key=${key}（n=${n}）`, `${stdinList(values)}\n${key}`, (ctx) => {
          assertEqual(ctx, '删除前中序', before, ints(afterPrefix(ctx, 0, 'inorder before: ')));
          assertEqual(ctx, '删除后中序', after, ints(afterPrefix(ctx, 1, 'inorder after: ')));
        }),
      );
    }
    return cases;
  },

  'tree/huffman': (rng) => {
    const cases: VerifyCase[] = [];
    const build = (weights: number[]): VerifyCase => {
      const stdin = `${weights.length}\n${weights.join(' ')}`;
      return c(`权值 ${weights.join(' ')}`, stdin, (ctx) => {
        const line0 = lineAt(ctx, 0);
        assertTrue(ctx, 'codes 行以 "codes: " 开头', line0.startsWith('codes: '), line0);
        const body = line0.slice('codes: '.length).trim();
        const entries = body === '' ? [] : body.split(/\s+/u).map((token) => {
          const at = token.indexOf(':');
          assertTrue(ctx, `编码条目 ${token} 形如 权值:编码`, at > 0, token);
          return { weight: Number(token.slice(0, at)), code: token.slice(at + 1) };
        });
        assertEqual(ctx, '叶子编码条数', weights.length, entries.length);
        assertEqual(ctx, '权值多重集', ref.ascending(weights), ref.ascending(entries.map((entry) => entry.weight)));
        for (const entry of entries) {
          assertTrue(ctx, `编码 ${entry.weight}:${entry.code} 只含 0/1`, /^[01]+$/u.test(entry.code), entry.code);
        }
        // 前缀无关 ⇒ 是一棵合法的前缀码
        for (let i = 0; i < entries.length; i += 1) {
          for (let j = i + 1; j < entries.length; j += 1) {
            const a = entries[i].code;
            const b = entries[j].code;
            assertTrue(ctx, `前缀无关（${a} vs ${b}）`, !a.startsWith(b) && !b.startsWith(a), `${a} / ${b}`);
          }
        }
        const wplMatch = /^WPL = (\d+)$/u.exec(lineAt(ctx, 1));
        if (!wplMatch) assertTrue(ctx, 'WPL 行格式', false, lineAt(ctx, 1));
        const reported = wplMatch ? Number(wplMatch[1]) : Number.NaN;
        const fromCodes = entries.reduce((acc, entry) => acc + entry.weight * entry.code.length, 0);
        assertEqual(ctx, 'WPL 与编码长度自洽', fromCodes, reported);
        const reference = ref.huffmanReference(weights);
        assertEqual(ctx, 'WPL 与独立哈夫曼最优值一致', reference.wpl, reported);
        // 完整前缀码的 Kraft 等式：Σ 2^(maxLen - len) === 2^maxLen
        const maxLen = Math.max(...entries.map((entry) => entry.code.length));
        const kraft = entries.reduce((acc, entry) => acc + 2 ** (maxLen - entry.code.length), 0);
        assertEqual(ctx, 'Kraft 等式（完整二叉树）', 2 ** maxLen, kraft);
        if (reference.tieFree) {
          const actual = entries.map((entry) => [entry.weight, entry.code.length]).sort((a, b) => a[0] - b[0]);
          const truth = ref
            .ascending(weights)
            .map((weight) => [weight, reference.depthByWeight.get(weight) as number]);
          assertEqual(ctx, '各权值编码长度（无并列选择时唯一）', truth, actual);
        }
      });
    };
    cases.push(build([7, 5, 2, 4, 9]));
    cases.push(build([1, 2, 3, 4]));
    for (let k = 0; k < 5; k += 1) {
      const n = randInt(rng, 2, 8);
      cases.push(build(randDistinctInts(rng, n, 1, 40)));
    }
    return cases;
  },

  'tree/avl-rotate': (rng) => {
    const cases: VerifyCase[] = [];
    const check = (groups: number[][]): VerifyCase => {
      const stdin = groups.flat().join(' ');
      const expected = groups.map((group) => expectedThreeNodeAvl(group));
      return c(`分组 ${groups.map((group) => `[${group.join(',')}]`).join(' ')}`, stdin, (ctx) => {
        for (let i = 0; i < groups.length; i += 1) {
          const match = /^(LL case: |RR case: |LR case: |RL case: )?(.*)$/u.exec(lineAt(ctx, i));
          if (!match) assertTrue(ctx, `第 ${i + 1} 组行格式`, false, lineAt(ctx, i));
          assertEqual(ctx, `第 ${i + 1} 组旋转类型`, expected[i].label, match ? (match[1] ?? '') : '');
          assertEqual(ctx, `第 ${i + 1} 组先序`, expected[i].preorder, ints(match ? match[2] : ''));
        }
      });
    };
    cases.push(check([[30, 20, 10], [10, 20, 30], [30, 10, 20], [10, 30, 20]]));
    // 输入格式固定为 12 个整数 = 4 组 × 3 个，因此每组用例都只放 4 组
    const patterns: Array<number[]> = [
      [3, 2, 1], // 降序 → LL
      [1, 2, 3], // 升序 → RR
      [3, 1, 2], // 大-小-中 → LR
      [1, 3, 2], // 小-大-中 → RL
      [2, 1, 3], // 先中位数 → 不旋转
    ];
    for (let k = 0; k < 4; k += 1) {
      const chosen = randShuffle(rng, patterns).slice(0, 4);
      const groups = chosen.map((pattern) => avlGroup(rng, pattern));
      cases.push(check(groups));
    }
    return cases;
  },

  // ----------------------------------------------------------
  // 查找
  // ----------------------------------------------------------
  'search/binary-search': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 6; k += 1) {
      const n = randInt(rng, 1, 15);
      const values = ref.ascending(randDistinctInts(rng, n, -40, 60));
      const hit = k % 2 === 0;
      const key = hit ? values[randInt(rng, 0, n - 1)] : keyOutside(rng, values, -40, 60);
      const expected = ref.binarySearchTrace(values, key);
      cases.push(
        c(`${hit ? '命中' : '落空'} key=${key}（n=${n}）`, `${stdinList(values)}\n${key}`, (ctx) => {
          expectLine(ctx, 0, `index = ${expected.index}`, '命中下标');
          expectLine(ctx, 1, `cmp = ${expected.cmp}`, '比较次数');
        }),
      );
    }
    return cases;
  },

  'search/linear-sentinel': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 6; k += 1) {
      const n = randInt(rng, 1, 10);
      const values = randInts(rng, n, 1, 40);
      const hit = k % 2 === 0;
      const key = hit ? values[randInt(rng, 0, n - 1)] : keyOutside(rng, values, 1, 40);
      const expected = ref.sentinelSearch(values, key);
      cases.push(
        c(`${hit ? '命中' : '落空'} key=${key}（n=${n}）`, `${stdinList(values)}\n${key}`, (ctx) => {
          expectLine(ctx, 0, `pos = ${expected.pos}`, '位序（0 表示未找到）');
          expectLine(ctx, 1, `cmp = ${expected.cmp}`, '比较次数');
        }),
      );
    }
    return cases;
  },

  'search/hash-chaining': (rng) => {
    const cases: VerifyCase[] = [];
    const p = 7;
    for (let k = 0; k < 5; k += 1) {
      const n = randInt(rng, 1, 10);
      const keys = randDistinctInts(rng, n, 1, 99);
      const buckets = ref.chainingBuckets(keys, p);
      const queryCount = randInt(rng, 1, 4);
      const queries: number[] = [];
      for (let t = 0; t < queryCount; t += 1) {
        if (t % 2 === 0) queries.push(keys[randInt(rng, 0, n - 1)]);
        else queries.push(keyOutside(rng, keys, 1, 99));
      }
      const stdin = `${n} ${p} ${queryCount}\n${keys.join(' ')}\n${queries.join(' ')}`;
      cases.push(
        c(`n=${n} q=${queryCount}`, stdin, (ctx) => {
          for (let bucket = 0; bucket < p; bucket += 1) {
            const chain = buckets[bucket].map((value) => ` ${value}`).join('');
            expectLine(ctx, bucket, `${bucket}:${chain}`, `第 ${bucket} 桶`);
          }
          queries.forEach((key, index) => {
            const result = ref.chainSearch(buckets[key % p], key);
            const suffix = `${result.found ? 'found' : 'not found'}, cmp = ${result.cmp}`;
            expectLine(ctx, p + index, `search ${key}: ${suffix}`, `查询 ${key}`);
          });
        }),
      );
    }
    return cases;
  },

  'search/hash-open-address': (rng) => {
    const cases: VerifyCase[] = [];
    for (let k = 0; k < 5; k += 1) {
      const size = randInt(rng, 6, 11);
      const n = randInt(rng, 1, size - 2); // 至少留一个空槽，否则查找会退化
      const keys = randDistinctInts(rng, n, 1, 99);
      const table = ref.openAddressTable(keys, size);
      const queryCount = randInt(rng, 1, 4);
      const queries: number[] = [];
      for (let t = 0; t < queryCount; t += 1) {
        if (t % 2 === 0) queries.push(keys[randInt(rng, 0, n - 1)]);
        else queries.push(keyOutside(rng, [...keys, ...table.filter((value) => value !== 0)], 1, 99));
      }
      const stdin = `${n} ${size} ${queryCount}\n${keys.join(' ')}\n${queries.join(' ')}`;
      cases.push(
        c(`n=${n} size=${size} q=${queryCount}`, stdin, (ctx) => {
          assertEqual(ctx, '散列表', table, ints(lineAt(ctx, 0)));
          queries.forEach((key, index) => {
            const result = ref.openAddressSearch(table, size, key);
            const text = result.found
              ? `search ${key}: found at ${result.pos}, probe = ${result.probe}`
              : `search ${key}: not found, probe = ${result.probe}`;
            expectLine(ctx, 1 + index, text, `查询 ${key}`);
          });
        }),
      );
    }
    return cases;
  },

  // ----------------------------------------------------------
  // 排序（统一检查：结果是输入的多重集重排且非降序）
  // ----------------------------------------------------------
  'sort/bubble': (rng) => sortCases(rng, false),
  'sort/insert': (rng) => sortCases(rng, false),
  'sort/binary-insert': (rng) => sortCases(rng, false),
  'sort/shell': (rng) => sortCases(rng, false),
  'sort/select': (rng) => sortCases(rng, false),
  'sort/heap': (rng) => sortCases(rng, false),
  'sort/merge': (rng) => sortCases(rng, false),
  'sort/quick': (rng) => sortCases(rng, false),
  'sort/radix': (rng) => sortCases(rng, true),
};

/** 排序类：随机 / 已升序 / 逆序 / 全相等 / 大量重复 / 单元素。 */
function sortCases(rng: Rng, nonNegative: boolean): VerifyCase[] {
  const lo = nonNegative ? 0 : -60;
  const hi = nonNegative ? 999 : 99;
  const cases: VerifyCase[] = [];
  const push = (label: string, values: number[]): void => {
    cases.push(
      c(label, `${values.length}\n${values.join(' ')}`, (ctx) => {
        const actual = ints(lineAt(ctx, 0));
        assertEqual(ctx, '排序结果', ref.ascending(values), actual);
        assertTrue(ctx, '结果非降序', ref.isNonDecreasing(actual), actual);
        assertTrue(ctx, '结果是输入的多重集重排', ref.sameMultiset(values, actual), actual);
      }),
    );
  };
  const randomSize = randInt(rng, 2, 12);
  push(`随机 n=${randomSize}`, randInts(rng, randomSize, lo, hi));
  const ascendingSize = randInt(rng, 2, 12);
  push(`已升序 n=${ascendingSize}`, ref.ascending(randInts(rng, ascendingSize, lo, hi)));
  const descendingSize = randInt(rng, 2, 12);
  push(`完全逆序 n=${descendingSize}`, ref.ascending(randInts(rng, descendingSize, lo, hi)).reverse());
  const equalSize = randInt(rng, 1, 8);
  push(`全部相等 n=${equalSize}`, new Array<number>(equalSize).fill(randInt(rng, lo, hi)));
  const duplicateSize = randInt(rng, 3, 12);
  push(`大量重复 n=${duplicateSize}`, randInts(rng, duplicateSize, nonNegative ? 0 : -3, nonNegative ? 5 : 3));
  push('单元素', [randInt(rng, lo, hi)]);
  return cases;
}

// ============================================================
// 注册测试
// ============================================================

const allIds: string[] = SCOPE.flatMap((category) => algorithmsOf(category).map((meta) => meta.id));
const coveredIds = allIds.filter((id) => Object.prototype.hasOwnProperty.call(SPECS, id));
const skippedIds = allIds.filter((id) => !Object.prototype.hasOwnProperty.call(SPECS, id));

describe('verify-core · 独立参考交叉验证', () => {
  for (const category of SCOPE) {
    describe(category, () => {
      for (const meta of algorithmsOf(category)) {
        const builder = SPECS[meta.id];
        if (!builder) {
          it.skip(`${meta.id} · 未实现独立参考（跳过）`, () => {});
          continue;
        }
        it(`${meta.id} · ${meta.title}`, () => {
          const cases = builder(rngFor(meta.id));
          expect(cases.length, `${meta.id} 的随机用例不足 2 组`).toBeGreaterThanOrEqual(2);
          runVerifyCases(meta, cases);
        });
      }
    });
  }
});

/** meta.input 的默认预设（作者声明的默认输入）。 */
function defaultInputOf(meta: AlgorithmMeta): string {
  if (!meta.input || meta.input.presets.length === 0) return '';
  const index = Math.min(meta.input.defaultIndex ?? 0, meta.input.presets.length - 1);
  return meta.input.presets[index].text;
}

/**
 * 默认输入冒烟：语义正确性由上面的随机用例覆盖，
 * 这里只保证「按 meta.input 的默认预设喂进去」也能正常跑完并产出输出。
 */
describe('verify-core · 默认输入可运行', () => {
  for (const category of SCOPE) {
    for (const meta of algorithmsOf(category)) {
      it(`${meta.id}`, () => {
        const stdin = defaultInputOf(meta);
        const outcome = runAlgorithmStdin(meta, stdin);
        expect(
          outcome.errorText,
          `${meta.id} 默认输入运行出错：${outcome.errorText}\n输入: ${JSON.stringify(stdin)}`,
        ).toBeUndefined();
        expect(outcome.output.length, `${meta.id} 默认输入没有任何输出`).toBeGreaterThan(0);
        expect(outcome.steps, `${meta.id} 轨迹步数`).toBeGreaterThan(0);
      });
    }
  }
});

describe('verify-core · 覆盖与报告', () => {
  it('覆盖率 ≥ 85%', () => {
    const coverage = coveredIds.length / allIds.length;
    let totalCases = 0;
    for (const id of coveredIds) totalCases += SPECS[id](rngFor(id)).length;
    console.log(
      `[verify-core] 覆盖 ${coveredIds.length}/${allIds.length} = ${(coverage * 100).toFixed(1)}%；` +
        `跳过 ${skippedIds.length} 条：${skippedIds.length === 0 ? '无' : skippedIds.join(', ')}`,
    );
    console.log(
      `[verify-core] 分类：${SCOPE.map((category) => `${category}=${algorithmsOf(category).length}`).join(' ')}；` +
        `确定性用例共 ${totalCases} 组`,
    );
    console.log(
      `[verify-core] 全局种子 0x${GLOBAL_SEED.toString(16)}；每条算法种子 = GLOBAL_SEED ^ FNV-1a(id)，` +
        `例如 ${coveredIds[0]}: 0x${seedFor(coveredIds[0]).toString(16)}（fnv=0x${fnv1a(coveredIds[0]).toString(16)}）`,
    );
    expect(coverage).toBeGreaterThanOrEqual(0.85);
  });
});
