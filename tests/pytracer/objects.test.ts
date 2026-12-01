import { beforeAll, describe, expect, it } from 'vitest';
import type { Obj, Prim } from '@shared/trace';
import { createTraceView, validateTrace } from '@shared/trace';
import { runPython } from '@engine/pytracer';
import {
  allObjects,
  ensurePythonRuntime,
  finalObjects,
  findVar,
  moduleVars,
  objectOfVar,
  outputOf,
  pyFile,
} from './helpers';

beforeAll(() => {
  ensurePythonRuntime();
}, 600_000);

function cell(obj: Obj | undefined, row: number, col: number): string | undefined {
  const val = obj?.rows?.[row]?.[col];
  return val?.k === 'prim' ? val.v : undefined;
}

describe('Python 值映射与对象增量', () => {
  it('标量映射为 Prim：int/float/bool/str/None/tuple', async () => {
    const trace = await runPython({
      files: [
        pyFile(`number = 42
ratio = 0.5
flag = True
name = "py"
nothing = None
point = (1, 2)
print(number, ratio, flag, name, nothing, point)
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(validateTrace(trace)).toEqual([]);

    expect(findVar(trace, 'number')).toEqual({ k: 'prim', t: 'int', v: '42' });
    expect(findVar(trace, 'ratio')).toEqual({ k: 'prim', t: 'float', v: '0.5' });
    expect(findVar(trace, 'flag')).toEqual({ k: 'prim', t: 'bool', v: 'True' });
    expect(findVar(trace, 'name')).toEqual({ k: 'prim', t: 'str', v: "'py'" });
    expect(findVar(trace, 'nothing')).toEqual({ k: 'prim', t: 'NoneType', v: 'None' });
    const point = objectOfVar(trace, 'point');
    expect(point?.kind).toBe('array');
    expect(point?.type).toBe('tuple[int]');
    expect(point?.elems?.map((item) => (item.k === 'prim' ? item.v : undefined))).toEqual(['1', '2']);
  });

  it('别名：b = a 后指向同一个 ObjId，append 对两者可见', async () => {
    const trace = await runPython({
      files: [
        pyFile(`a = [1]
b = a
b.append(2)
print(a)
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('[1, 2]\n');
    expect(validateTrace(trace)).toEqual([]);

    const shared = trace.steps.find((step) => {
      const vars = moduleVars(step);
      return vars.a?.k === 'ref' && vars.b?.k === 'ref' && vars.a.id === vars.b.id;
    });
    expect(shared).toBeTruthy();

    const finalVars = moduleVars(trace.steps[trace.steps.length - 1]);
    expect(finalVars.a).toEqual(finalVars.b);
    const obj = objectOfVar(trace, 'a');
    expect(obj?.kind).toBe('array');
    expect(obj?.type).toBe('list[int]');
    expect(obj?.elems?.map((item) => item.k === 'prim' && item.v)).toEqual(['1', '2']);
    expect(obj?.addr).toMatch(/^@0x[0-9A-F]{2,}$/);

    // 内容每变化一次 ver +1（新建时 0）
    const versions = trace.steps
      .flatMap((step) => step.dirty)
      .filter((item) => item.id === obj?.id)
      .map((item) => item.ver);
    expect(versions.length).toBeGreaterThanOrEqual(2);
    expect(versions[versions.length - 1]).toBeGreaterThan(versions[0]);
  });

  it('LCS 二维 DP 表映射为 matrix', async () => {
    const trace = await runPython({
      files: [
        pyFile(`a = "abcde"
b = "ace"
n, m = len(a), len(b)
dp = [[0] * (m + 1) for _ in range(n + 1)]
for i in range(1, n + 1):
    for j in range(1, m + 1):
        if a[i - 1] == b[j - 1]:
            dp[i][j] = dp[i - 1][j - 1] + 1
        else:
            dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
print(dp[n][m])
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('3\n');
    expect(validateTrace(trace)).toEqual([]);

    const matrices = [...finalObjects(trace).values()].filter((obj) => obj.kind === 'matrix');
    expect(matrices.length).toBeGreaterThanOrEqual(1);
    const dp = matrices.find((obj) => obj.rows?.length === 6);
    expect(dp).toBeTruthy();
    expect(dp?.type).toContain('list[list[int]]');
    expect(dp?.rows?.map((row) => row.length)).toEqual([4, 4, 4, 4, 4, 4]);
    expect(cell(dp, 5, 3)).toBe('3');

    // 轨迹中最早的 null 表也被追踪（首步 dirty 只有全零表）
    const firstMatrix = trace.steps
      .flatMap((step) => step.dirty)
      .find((obj) => obj.kind === 'matrix' && obj.rows?.length === 6);
    expect(firstMatrix).toBeTruthy();
    expect(cell(firstMatrix, 0, 0)).toBe('0');
  });

  it('LIS 一维 DP 数组：最后的 dp 内容正确', async () => {
    const trace = await runPython({
      files: [
        pyFile(`nums = [10, 9, 2, 5, 3, 7, 101, 18]
n = len(nums)
dp = [1] * n
for i in range(n):
    for j in range(i):
        if nums[j] < nums[i]:
            dp[i] = max(dp[i], dp[j] + 1)
print(max(dp))
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('4\n');
    expect(validateTrace(trace)).toEqual([]);

    const dp = objectOfVar(trace, 'dp');
    expect(dp?.kind).toBe('array');
    expect(dp?.type).toBe('list[int]');
    expect(dp?.elems?.map((item) => item.k === 'prim' && item.v)).toEqual([
      '1',
      '1',
      '1',
      '2',
      '2',
      '3',
      '4',
      '4',
    ]);
  });

  it('自定义对象 + 链表映射为 pyobj 与引用链', async () => {
    const trace = await runPython({
      files: [
        pyFile(`class Node:
    def __init__(self, val):
        self.val = val
        self.next = None


head = Node(1)
head.next = Node(2)
head.next.next = Node(3)
cur = head
total = 0
while cur:
    total += cur.val
    cur = cur.next
print(total)
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('6\n');
    expect(validateTrace(trace)).toEqual([]);

    const objects = finalObjects(trace);
    const nodes = [...objects.values()].filter((obj) => obj.kind === 'pyobj' && obj.type === 'Node');
    expect(nodes.length).toBe(3);
    expect(nodes.map((node) => (node.fields?.val as Prim | undefined)?.v).sort()).toEqual([
      '1',
      '2',
      '3',
    ]);

    const first = nodes.find((node) => (node.fields?.val as Prim | undefined)?.v === '1');
    const secondId = first?.fields?.next;
    expect(secondId?.k).toBe('ref');
    const second = secondId?.k === 'ref' ? objects.get(secondId.id) : undefined;
    expect((second?.fields?.val as Prim | undefined)?.v).toBe('2');
    const third = second?.fields?.next;
    expect(third?.k).toBe('ref');
    expect(third?.k === 'ref' ? (objects.get(third.id)?.fields?.next as Prim | undefined)?.v : '').toBe(
      'None',
    );
  });

  it('dict 映射为 struct，键统一为字符串', async () => {
    const trace = await runPython({
      files: [
        pyFile(`counts = {}
for ch in "hello":
    counts[ch] = counts.get(ch, 0) + 1
print(counts["l"])
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('2\n');
    expect(validateTrace(trace)).toEqual([]);

    const struct = [...finalObjects(trace).values()].find((obj) => obj.kind === 'struct');
    expect(struct).toBeTruthy();
    expect(struct?.type).toContain('dict');
    const fields = struct?.fields ?? {};
    expect(Object.keys(fields).sort()).toEqual(['e', 'h', 'l', 'o']);
    expect((fields.l as Prim).v).toBe('2');
    expect((fields.h as Prim).v).toBe('1');
  });

  it('对象不可达后进入 removed，且轨迹仍合法', async () => {
    const trace = await runPython({
      files: [
        pyFile(`def build():
    temp = [1, 2, 3]
    return temp


x = build()
x = None
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(validateTrace(trace)).toEqual([]);
    expect(trace.steps.some((step) => step.removed.length > 0)).toBe(true);

    // removed 的 id 必须在之前的步骤里出现过（validateTrace 的核心约束）
    const view = createTraceView(trace);
    const beforeLast = view.objectAt(trace.steps.length - 2);
    const removedIds = new Set(trace.steps.flatMap((step) => step.removed));
    expect(removedIds.size).toBeGreaterThan(0);
    for (const id of removedIds) expect(beforeLast.has(id) || trace.steps.some((step) => step.dirty.some((o) => o.id === id))).toBe(true);
  });

  it('同类对象的 ObjId 稳定：每步 dirty 里的对象都带合法 id/ver', async () => {
    const trace = await runPython({
      files: [
        pyFile(`values = []
for i in range(3):
    values.append(i * i)
print(values)
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('[0, 1, 4]\n');
    const objects = allObjects(trace);
    const values = findVar(trace, 'values');
    expect(values?.k).toBe('ref');
    if (values?.k === 'ref') expect(objects.has(values.id)).toBe(true);
    for (const step of trace.steps) {
      for (const obj of step.dirty) {
        expect(Number.isFinite(obj.id)).toBe(true);
        expect(obj.ver).toBeGreaterThanOrEqual(0);
        expect(obj.alive).toBe(true);
      }
    }
    expect(validateTrace(trace)).toEqual([]);
  });

  it('循环引用按 id 去重：数组里放自己得到 ref', async () => {
    const trace = await runPython({
      files: [
        pyFile(`a = [1]
a.append(a)
print(a[1] is a)
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('True\n');
    expect(validateTrace(trace)).toEqual([]);

    const obj = objectOfVar(trace, 'a');
    expect(obj?.kind).toBe('array');
    expect(obj?.elems?.length).toBe(2);
    const selfRef = obj?.elems?.[1];
    expect(selfRef?.k).toBe('ref');
    if (selfRef?.k === 'ref' && obj) expect(selfRef.id).toBe(obj.id);
  });

  it('单容器元素上限 200：超长列表被截断且 cap 一致', async () => {
    const trace = await runPython({
      files: [
        pyFile(`xs = list(range(300))
print(len(xs))
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('300\n');
    const xs = objectOfVar(trace, 'xs');
    expect(xs?.kind).toBe('array');
    expect(xs?.elems?.length).toBe(200);
    expect(xs?.cap).toBe(200);
    expect(validateTrace(trace)).toEqual([]);
  });

  it('嵌套深度上限 6：更深的容器退化为 Prim 标记', async () => {
    const trace = await runPython({
      files: [
        pyFile(`x = {"a": {"a": {"a": {"a": {"a": {"a": {"a": {"a": 1}}}}}}}}
print(x["a"]["a"]["a"]["a"]["a"]["a"]["a"]["a"])
`),
      ],
    });

    expect(trace.error).toBeUndefined();
    expect(outputOf(trace)).toBe('1\n');
    const values = [...finalObjects(trace).values()].flatMap((obj) => [
      ...(obj.elems ?? []),
      ...Object.values(obj.fields ?? {}),
    ]);
    const marker = values.find(
      (val) => val.k === 'prim' && val.t === 'dict' && val.v.includes('深度超限'),
    );
    expect(marker).toBeTruthy();
    expect(validateTrace(trace)).toEqual([]);
  });
});
