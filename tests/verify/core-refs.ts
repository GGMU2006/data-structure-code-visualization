/**
 * 独立参考实现（TypeScript）。
 *
 * 这里的每一个函数都按「算法定义」从零写起，不参考 content/ 下的 C 源码：
 * 排序用库排序、链表用数组、树用节点对象、哈希用桶数组……
 * 目标是给出一个与实现无关的语义答案，用来和 `runC` 的 stdout 交叉验证。
 */

import { randInt, type Rng } from './core-rng';

// ============================================================
// 通用
// ============================================================

export function ascending(values: readonly number[]): number[] {
  return [...values].sort((a, b) => a - b);
}

export function isNonDecreasing(values: readonly number[]): boolean {
  for (let i = 1; i < values.length; i += 1) {
    if (values[i] < values[i - 1]) return false;
  }
  return true;
}

/** 多重集相等（顺序无关）。 */
export function sameMultiset(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = ascending(a);
  const sb = ascending(b);
  return sa.every((value, index) => value === sb[index]);
}

export function sortedUnique(values: readonly number[]): number[] {
  return [...new Set(values)].sort((a, b) => a - b);
}

export function sum(values: readonly number[]): number {
  return values.reduce((acc, value) => acc + value, 0);
}

// ============================================================
// 线性表（数组即语义上的线性表）
// ============================================================

/** 1 基位序插入。 */
export function listInsertAt(values: readonly number[], pos1: number, value: number): number[] {
  const out = [...values];
  out.splice(pos1 - 1, 0, value);
  return out;
}

/** 1 基位序删除，返回被删值与剩余序列。 */
export function listDeleteAt(values: readonly number[], pos1: number): { value: number; rest: number[] } {
  const rest = [...values];
  const [value] = rest.splice(pos1 - 1, 1);
  return { value, rest };
}

export function listReverse(values: readonly number[]): number[] {
  return [...values].reverse();
}

/**
 * 约瑟夫环出列顺序：n 个人 1..n 围成一圈，从 1 开始报数，报到 m 的人出列，
 * 下一个人重新从 1 报数。
 */
export function josephusOrder(n: number, m: number): number[] {
  const ring: number[] = [];
  for (let i = 1; i <= n; i += 1) ring.push(i);
  const out: number[] = [];
  let cursor = 0;
  while (ring.length > 0) {
    cursor = (cursor + m - 1) % ring.length;
    out.push(ring[cursor]);
    ring.splice(cursor, 1);
  }
  return out;
}

// ============================================================
// 栈与队列
// ============================================================

const BRACKET_PAIRS: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

/** 括号串是否配对（栈匹配语义）。 */
export function bracketsBalanced(text: string): boolean {
  const stack: string[] = [];
  for (const ch of text) {
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
      continue;
    }
    const want = BRACKET_PAIRS[ch];
    if (!want) throw new Error(`非法括号字符 ${ch}`);
    if (stack.pop() !== want) return false;
  }
  return stack.length === 0;
}

/** 中缀 → 后缀（调度场算法，左结合，单字母操作数）。 */
export function infixToPostfix(expression: string): string {
  const precedence: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2 };
  const output: string[] = [];
  const operators: string[] = [];
  for (const ch of expression) {
    if (ch >= 'a' && ch <= 'z') {
      output.push(ch);
    } else if (ch === '(') {
      operators.push(ch);
    } else if (ch === ')') {
      while (operators.length > 0 && operators[operators.length - 1] !== '(') {
        output.push(operators.pop() as string);
      }
      if (operators.pop() !== '(') throw new Error('括号不配对');
    } else if (precedence[ch] !== undefined) {
      while (
        operators.length > 0 &&
        operators[operators.length - 1] !== '(' &&
        precedence[operators[operators.length - 1]] >= precedence[ch]
      ) {
        output.push(operators.pop() as string);
      }
      operators.push(ch);
    } else {
      throw new Error(`非法表达式字符 ${ch}`);
    }
  }
  while (operators.length > 0) output.push(operators.pop() as string);
  return output.join('');
}

/** 后缀表达式求值（整数除法向零截断，与 C 的 int 除法一致）。 */
export function evalPostfix(tokens: readonly string[]): number {
  const stack: number[] = [];
  for (const token of tokens) {
    if (/^[+-]?\d+$/u.test(token)) {
      stack.push(Number(token));
      continue;
    }
    const b = stack.pop();
    const a = stack.pop();
    if (a === undefined || b === undefined) throw new Error(`后缀表达式操作数不足：${token}`);
    if (token === '+') stack.push(a + b);
    else if (token === '-') stack.push(a - b);
    else if (token === '*') stack.push(a * b);
    else if (token === '/') stack.push(Math.trunc(a / b));
    else throw new Error(`未知运算符 ${token}`);
  }
  return stack[stack.length - 1];
}

/** 双端队列语义：偶数下标从队头插入、奇数下标从队尾插入；先出队头 2 个，再出队尾 2 个。 */
export function dequeSemantics(values: readonly number[]): { popped: number[]; rest: number[] } {
  const deque: number[] = [];
  values.forEach((value, index) => {
    if (index % 2 === 0) deque.unshift(value);
    else deque.push(value);
  });
  const popped: number[] = [];
  for (let i = 0; i < 2 && deque.length > 0; i += 1) popped.push(deque.shift() as number);
  for (let i = 0; i < 2 && deque.length > 0; i += 1) popped.push(deque.pop() as number);
  return { popped, rest: deque };
}

/** 每个元素右边第一个严格更大的元素，没有则 -1。 */
export function nextGreaterToRight(values: readonly number[]): number[] {
  return values.map((value, index) => {
    for (let j = index + 1; j < values.length; j += 1) {
      if (values[j] > value) return values[j];
    }
    return -1;
  });
}

// ============================================================
// 数组与串
// ============================================================

/** 行优先二维数组地址：线性下标 k = i * n + j，字节地址 = base + k * size。 */
export function rowMajorAddress(
  rows: number,
  cols: number,
  base: number,
  size: number,
  i: number,
  j: number,
): { k: number; loc: number } {
  if (i < 0 || i >= rows || j < 0 || j >= cols) throw new Error('下标越界');
  const k = i * cols + j;
  return { k, loc: base + k * size };
}

/** 下三角（含对角线）行优先压缩。 */
export function lowerTriangleRowMajor(matrix: readonly (readonly number[])[], n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) out.push(matrix[i][j]);
  }
  return out;
}

/** 下三角压缩后 (i, j)（i >= j）的一维下标。 */
export function lowerTriangleIndex(i: number, j: number): number {
  if (i < j) throw new Error('只能对下三角元素取值');
  return (i * (i + 1)) / 2 + j;
}

/** 三对角矩阵（|i-j| <= 1）行优先压缩。 */
export function tridiagonalRowMajor(matrix: readonly (readonly number[])[], n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      if (Math.abs(i - j) <= 1) out.push(matrix[i][j]);
    }
  }
  return out;
}

/**
 * KMP 的 next 数组，按定义直接算：
 * next[0] = -1；next[j]（j >= 1）= T[0..j-1] 的最长「相等真前后缀」长度。
 * 这里用朴素枚举而不是 KMP 自己的递推，保证与实现无关。
 */
export function kmpNextByDefinition(pattern: string): number[] {
  const m = pattern.length;
  const next: number[] = [-1];
  for (let j = 1; j < m; j += 1) {
    let best = 0;
    for (let len = 1; len < j; len += 1) {
      if (pattern.slice(0, len) === pattern.slice(j - len, j)) best = len;
    }
    next.push(best);
  }
  return next;
}

/** 首次出现位置（-1 表示没有）。 */
export function firstOccurrence(haystack: string, needle: string): number {
  return haystack.indexOf(needle);
}

/** 全部出现位置（允许重叠）。 */
export function allOccurrences(haystack: string, needle: string): number[] {
  const out: number[] = [];
  if (needle.length === 0) return out;
  for (let i = 0; i + needle.length <= haystack.length; i += 1) {
    if (haystack.slice(i, i + needle.length) === needle) out.push(i);
  }
  return out;
}

// ============================================================
// 二叉树
// ============================================================

export interface TreeNode {
  value: number;
  left: TreeNode | null;
  right: TreeNode | null;
}

export function treeNode(value: number): TreeNode {
  return { value, left: null, right: null };
}

/** 按「先序 + -1 表示空子树」的 token 序列建树。 */
export function buildPreorderTree(tokens: readonly number[]): TreeNode | null {
  let cursor = 0;
  function build(): TreeNode | null {
    if (cursor >= tokens.length) throw new Error('先序序列长度不足');
    const value = tokens[cursor];
    cursor += 1;
    if (value === -1) return null;
    const node = treeNode(value);
    node.left = build();
    node.right = build();
    return node;
  }
  return build();
}

export function preorderValues(root: TreeNode | null): number[] {
  const out: number[] = [];
  const walk = (node: TreeNode | null): void => {
    if (!node) return;
    out.push(node.value);
    walk(node.left);
    walk(node.right);
  };
  walk(root);
  return out;
}

export function inorderValues(root: TreeNode | null): number[] {
  const out: number[] = [];
  const walk = (node: TreeNode | null): void => {
    if (!node) return;
    walk(node.left);
    out.push(node.value);
    walk(node.right);
  };
  walk(root);
  return out;
}

export function postorderValues(root: TreeNode | null): number[] {
  const out: number[] = [];
  const walk = (node: TreeNode | null): void => {
    if (!node) return;
    walk(node.left);
    walk(node.right);
    out.push(node.value);
  };
  walk(root);
  return out;
}

export function levelOrderValues(root: TreeNode | null): number[] {
  const out: number[] = [];
  if (!root) return out;
  const queue: TreeNode[] = [root];
  let head = 0;
  while (head < queue.length) {
    const node = queue[head];
    head += 1;
    out.push(node.value);
    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
  }
  return out;
}

/** 先序 + -1 空标记的序列化（用于生成输入）。 */
export function encodePreorderWithNulls(root: TreeNode | null): number[] {
  const out: number[] = [];
  const walk = (node: TreeNode | null): void => {
    if (!node) {
      out.push(-1);
      return;
    }
    out.push(node.value);
    walk(node.left);
    walk(node.right);
  };
  walk(root);
  return out;
}

/** 随机形状的二叉树，label 按先序顺序分配。 */
export function randomBinaryTree(rng: Rng, size: number, labels: readonly number[]): TreeNode | null {
  let cursor = 0;
  const build = (remaining: number): TreeNode | null => {
    if (remaining <= 0) return null;
    const leftSize = randInt(rng, 0, remaining - 1);
    const rightSize = remaining - 1 - leftSize;
    const node = treeNode(labels[cursor]);
    cursor += 1;
    node.left = build(leftSize);
    node.right = build(rightSize);
    return node;
  };
  return build(size);
}

// ============================================================
// 二叉排序树
// ============================================================

export function bstInsert(root: TreeNode | null, value: number): TreeNode {
  if (!root) return treeNode(value);
  if (value < root.value) root.left = bstInsert(root.left, value);
  else if (value > root.value) root.right = bstInsert(root.right, value);
  return root;
}

export function bstFrom(values: readonly number[]): TreeNode | null {
  let root: TreeNode | null = null;
  for (const value of values) root = bstInsert(root, value);
  return root;
}

/** 查找路径与命中情况。 */
export function bstSearchPath(root: TreeNode | null, key: number): { path: number[]; found: boolean } {
  const path: number[] = [];
  let node: TreeNode | null = root;
  while (node) {
    path.push(node.value);
    if (key === node.value) return { path, found: true };
    node = key < node.value ? node.left : node.right;
  }
  return { path, found: false };
}

/** AVL 平衡性检查：返回高度，若失衡抛错。 */
export function assertBalanced(root: TreeNode | null): number {
  if (!root) return 0;
  const leftHeight = assertBalanced(root.left);
  const rightHeight = assertBalanced(root.right);
  if (Math.abs(leftHeight - rightHeight) > 1) throw new Error('AVL 失衡');
  return Math.max(leftHeight, rightHeight) + 1;
}

// ============================================================
// 哈夫曼树
// ============================================================

export interface HuffmanReference {
  /** 最优带权路径长度 = 全部合并代价之和。 */
  wpl: number;
  /** 各权值的编码长度（权值必须互不相同才有意义）。 */
  depthByWeight: Map<number, number>;
  /** 每一步选最小两棵时若存在并列选择，则长度分布不唯一。 */
  tieFree: boolean;
}

interface HuffmanNode {
  weight: number;
  leafIndex: number;
  left: HuffmanNode | null;
  right: HuffmanNode | null;
}

/**
 * 标准哈夫曼：反复取权值最小的两棵树合并。
 * 无论并列时怎么选，合并代价总和（WPL）都是唯一的；只有码长分布可能不唯一，
 * 因此额外返回 tieFree 表示「每一步的两个最小者都被唯一确定」。
 */
export function huffmanReference(weights: readonly number[]): HuffmanReference {
  let active: HuffmanNode[] = weights.map((weight, index) => ({
    weight,
    leafIndex: index,
    left: null,
    right: null,
  }));
  let wpl = 0;
  let tieFree = true;
  while (active.length > 1) {
    active = [...active].sort((a, b) => a.weight - b.weight);
    if (active.length >= 3 && active[1].weight === active[2].weight) tieFree = false;
    const first = active[0];
    const second = active[1];
    const parent: HuffmanNode = {
      weight: first.weight + second.weight,
      leafIndex: -1,
      left: first,
      right: second,
    };
    wpl += parent.weight;
    active = [parent, ...active.slice(2)];
  }
  const depthByWeight = new Map<number, number>();
  const walk = (node: HuffmanNode | null, depth: number): void => {
    if (!node) return;
    if (!node.left && !node.right) {
      depthByWeight.set(weights[node.leafIndex], depth);
      return;
    }
    walk(node.left, depth + 1);
    walk(node.right, depth + 1);
  };
  walk(active[0] ?? null, 0);
  return { wpl, depthByWeight, tieFree };
}

// ============================================================
// 查找
// ============================================================

/** 折半查找：返回命中下标与比较次数。 */
export function binarySearchTrace(sortedValues: readonly number[], key: number): { index: number; cmp: number } {
  let low = 0;
  let high = sortedValues.length - 1;
  let mid = -1;
  let cmp = 0;
  while (low <= high) {
    mid = Math.floor((low + high) / 2);
    cmp += 1;
    if (sortedValues[mid] === key) break;
    if (sortedValues[mid] < key) low = mid + 1;
    else high = mid - 1;
  }
  const index = mid >= 0 && sortedValues[mid] === key ? mid : -1;
  return { index, cmp };
}

/** 带哨兵的顺序查找：从表尾往前扫，返回位序与比较次数（0 表示未找到）。 */
export function sentinelSearch(values: readonly number[], key: number): { pos: number; cmp: number } {
  const n = values.length;
  for (let i = n; i >= 1; i -= 1) {
    if (values[i - 1] === key) return { pos: i, cmp: n - i + 1 };
  }
  return { pos: 0, cmp: n + 1 };
}

/** 拉链法哈希桶：头插法，因此桶内顺序是插入顺序的逆序。 */
export function chainingBuckets(keys: readonly number[], p: number): number[][] {
  const buckets: number[][] = Array.from({ length: p }, () => []);
  for (const key of keys) buckets[key % p].push(key);
  return buckets.map((bucket) => [...bucket].reverse());
}

export function chainSearch(bucket: readonly number[], key: number): { found: boolean; cmp: number } {
  let cmp = 0;
  for (const value of bucket) {
    cmp += 1;
    if (value === key) return { found: true, cmp };
  }
  return { found: false, cmp };
}

/** 开放定址（线性探测）建表，0 表示空槽。 */
export function openAddressTable(keys: readonly number[], size: number): number[] {
  const table = new Array<number>(size).fill(0);
  for (const key of keys) {
    let slot = key % size;
    while (table[slot] !== 0) slot = (slot + 1) % size;
    table[slot] = key;
  }
  return table;
}

/** 开放定址查找：沿插入时相同的探测路径，返回命中槽位与探测次数。 */
export function openAddressSearch(
  table: readonly number[],
  size: number,
  key: number,
): { found: boolean; pos: number; probe: number } {
  let slot = key % size;
  let probe = 0;
  let pos = -1;
  while (probe < size) {
    probe += 1;
    if (table[slot] === key) {
      pos = slot;
      break;
    }
    if (table[slot] === 0) break;
    slot = (slot + 1) % size;
  }
  return { found: pos >= 0, pos, probe };
}
