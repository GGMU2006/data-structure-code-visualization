import { describe, expect, it } from 'vitest';
import { parseC, runC } from '../../engine/cinterp';
import { validateTrace } from '../../shared/trace';

function run(source: string, stdin = '', limits = {}) {
  return runC({ files: [{ id: 'main.c', path: 'main.c', source }], stdin, limits });
}

function output(source: string, stdin = ''): string {
  return run(source, stdin)
    .steps.map((step) => step.out ?? '')
    .join('');
}

describe('cinterp 轨迹结构', () => {
  it('步号连续、文件 id 与行号合法', () => {
    const trace = run('int main() {\n  int x = 1;\n  x = x + 2;\n  printf("%d\\n", x);\n  return 0;\n}');
    expect(trace.error).toBeUndefined();
    expect(validateTrace(trace)).toEqual([]);
    trace.steps.forEach((step, index) => {
      expect(step.i).toBe(index);
      expect(step.file).toBe('main.c');
      expect(step.line).toBeGreaterThanOrEqual(1);
    });
  });

  it('首步全量包含全局对象', () => {
    const trace = run('int g[3] = {1, 2, 3};\nint main() {\n  int x = 1;\n  return x;\n}');
    expect(trace.error).toBeUndefined();
    const first = trace.steps[0];
    expect(first).toBeDefined();
    expect(first.dirty.some((obj) => obj.kind === 'array')).toBe(true);
  });

  it('函数调用栈深度与 innermost 顺序', () => {
    const source = 'int f(int n) { if (n <= 0) return 0; return f(n - 1) + 1; }\nint main() { return f(3); }';
    const trace = run(source);
    expect(trace.error).toBeUndefined();
    const deep = trace.steps.find((step) => step.frames.length >= 3);
    expect(deep).toBeDefined();
    const frames = deep?.frames ?? [];
    frames.forEach((frame, index) => {
      expect(frame.depth).toBe(index);
      expect(frame.fn).toBe(index === 0 ? 'main' : 'f');
    });
    expect(trace.stats?.maxDepth).toBeGreaterThanOrEqual(4);
  });

  it('call/return/alloc/free/io 步都会录制', () => {
    const source = 'int f(int x) { return x + 1; }\nint main() { int *p = (int *)malloc(4); *p = f(2); printf("%d\\n", *p); free(p); return 0; }';
    const trace = run(source);
    expect(trace.error).toBeUndefined();
    const kinds = new Set(trace.steps.map((step) => step.kind));
    expect(kinds.has('call')).toBe(true);
    expect(kinds.has('return')).toBe(true);
    expect(kinds.has('alloc')).toBe(true);
    expect(kinds.has('free')).toBe(true);
    expect(kinds.has('io')).toBe(true);
    const freeStep = trace.steps.find((step) => step.kind === 'free');
    expect(freeStep?.removed.length).toBeGreaterThan(0);
  });

  it('dirty 只包含 ver 变化的对象且字段完整', () => {
    const source = 'int main() { int a[2][3] = {{1,2,3},{4,5,6}}; a[0][1] = 9; printf("%d\\n", a[0][1]); return 0; }';
    const trace = run(source);
    expect(trace.error).toBeUndefined();
    const matrix = trace.steps.flatMap((step) => step.dirty).find((obj) => obj.kind === 'matrix');
    expect(matrix).toBeDefined();
    expect(matrix?.rows?.length).toBe(2);
    expect(matrix?.rows?.[0].length).toBe(3);
    const versions = new Map<number, number>();
    for (const step of trace.steps) {
      for (const obj of step.dirty) {
        expect(obj.alive).toBe(true);
        expect(obj.type.length).toBeGreaterThan(0);
        expect(obj.addr).toMatch(/^@0x[0-9A-F]+$/);
        expect(obj.ver).toBeGreaterThanOrEqual((versions.get(obj.id) ?? -1) + 1);
        versions.set(obj.id, obj.ver);
      }
    }
  });

  it('对象 id 递增且地址符号化', () => {
    const source = 'int main() { int a[3] = {1,2,3}; int b[2] = {4,5}; printf("%d\\n", a[0] + b[1]); return 0; }';
    const trace = run(source);
    const byId = new Map<number, string>();
    for (const step of trace.steps) {
      for (const obj of step.dirty) {
        if (!byId.has(obj.id)) byId.set(obj.id, obj.addr ?? '');
      }
    }
    const ids = [...byId.keys()].sort((a, b) => a - b);
    expect(ids.length).toBeGreaterThanOrEqual(2);
    ids.forEach((id, index) => {
      if (index > 0) expect(id).toBeGreaterThan(ids[index - 1]);
    });
  });

  it('帧变量 scope 区分 param/local/global', () => {
    const source = 'int g = 1;\nint add(int a) { int b = a + g; return b; }\nint main() { int x = add(2); return x; }';
    const trace = run(source);
    expect(trace.error).toBeUndefined();
    const mainFrame = trace.steps.find((step) => step.frames.length === 1)?.frames[0];
    const addStep = trace.steps.find((step) => step.frames.some((frame) => frame.fn === 'add'));
    if (!addStep) throw new Error('缺少 add 帧');
    const addFrame = trace.steps
      .flatMap((step) => step.frames)
      .find((frame) => frame.fn === 'add' && frame.vars.some((variable) => variable.name === 'b'));
    if (!addFrame) throw new Error('缺少 add 帧');
    expect(addFrame.vars.find((v) => v.name === 'a')?.scope).toBe('param');
    expect(addFrame.vars.find((v) => v.name === 'b')?.scope).toBe('local');
    expect(addFrame.vars.some((v) => v.scope === 'global')).toBe(false);
    expect(mainFrame?.vars.some((v) => v.name === 'g' && v.scope === 'global')).toBe(true);
  });

  it('取地址的局部变量生成 scalar 对象并让指针显示为 Ref', () => {
    const source = 'int main() { int x = 5; int *p = &x; printf("%d\\n", *p); return 0; }';
    const trace = run(source);
    expect(trace.error).toBeUndefined();
    const scalar = trace.steps.flatMap((step) => step.dirty).find((obj) => obj.kind === 'scalar');
    expect(scalar).toBeDefined();
    expect(scalar?.elems?.length).toBe(1);
    const pointerVar = trace.steps
      .flatMap((step) => step.frames)
      .flatMap((frame) => frame.vars)
      .find((variable) => variable.name === 'p');
    expect(pointerVar?.val.k).toBe('ref');
  });

  it('链表结点使用 node kind 且指针为 Ref', () => {
    const source =
      'struct Node { int val; struct Node *next; };\nint main() { struct Node *a = (struct Node *)malloc(sizeof(struct Node)); a->val = 1; a->next = 0; printf("%d\\n", a->val); free(a); return 0; }';
    const trace = run(source);
    expect(trace.error).toBeUndefined();
    const node = trace.steps.flatMap((step) => step.dirty).find((obj) => obj.kind === 'node');
    expect(node).toBeDefined();
    expect(node?.fields?.val).toBeDefined();
    const ref = trace.steps
      .flatMap((step) => step.frames)
      .flatMap((frame) => frame.vars)
      .find((variable) => variable.name === 'a' && variable.val.k === 'ref');
    expect(ref).toBeDefined();
  });

  it('char 零值在帧里显示为 \\0 而不是不可见字符', () => {
    const trace = run('int main() { char c = 0; return c; }');
    const variable = trace.steps.flatMap((step) => step.frames).flatMap((frame) => frame.vars).find((item) => item.name === 'c');
    expect(variable?.val.k).toBe('prim');
    expect(variable?.val.k === 'prim' ? variable.val.v : '').toBe("'\\0'");
  });

  it('字符串字面量生成 string 对象', () => {
    const trace = run('int main() { printf("%s\\n", "hello"); return 0; }');
    expect(trace.error).toBeUndefined();
    const str = trace.steps.flatMap((step) => step.dirty).find((obj) => obj.kind === 'string' && obj.elems?.length === 5);
    expect(str).toBeDefined();
    expect(str?.elems?.length).toBe(5);
  });
});

describe('cinterp 指令注释', () => {
  it('note/focus/kind 填入 explain（含上一行注释）', () => {
    const source = [
      'int main() {',
      '  int a[3] = {3, 1, 2};',
      '  // @note 比较 a[0] 与 a[1]',
      '  // @kind compare',
      '  // @focus a[0], a[1]',
      '  if (a[0] > a[1]) {',
      '    // @note 交换两个元素',
      '    // @kind swap',
      '    int t = a[0];',
      '    a[0] = a[1];',
      '    a[1] = t;',
      '  }',
      '  printf("%d %d %d\\n", a[0], a[1], a[2]);',
      '  return 0;',
      '}',
    ].join('\n');
    const trace = run(source);
    expect(trace.error).toBeUndefined();
    const compare = trace.steps.find((step) => step.explain?.kind === 'compare');
    expect(compare?.explain?.note).toBe('比较 a[0] 与 a[1]');
    expect(compare?.explain?.focus).toEqual(['a[0]', 'a[1]']);
    const swap = trace.steps.find((step) => step.explain?.kind === 'swap');
    expect(swap?.explain?.note).toBe('交换两个元素');
    expect(trace.stats?.compares).toBeGreaterThan(0);
    expect(trace.stats?.swaps).toBeGreaterThan(0);
  });

  it('行内 @note 与 @panel 不会导致解析错误', () => {
    const source = [
      'int main() {',
      '  int a[2] = {1, 2};',
      '  if (a[0] < a[1]) { // @note 行内注释',
      '    // @panel a kind=array label=数组A',
      '    a[0] = a[0] + 1;',
      '  }',
      '  printf("%d\\n", a[0]);',
      '  return 0;',
      '}',
    ].join('\n');
    const trace = run(source);
    expect(trace.error?.message).toBeUndefined();
    expect(trace.steps.some((step) => step.explain?.note === '行内注释')).toBe(true);
    expect(trace.steps.every((step) => !('panels' in (step.explain ?? {})))).toBe(true);
  });
});

describe('cinterp 多文件与预处理', () => {
  it('本地 #include 在 files 中匹配并保留 file/line 映射', () => {
    const mainSource = [
      '#include <stdio.h>',
      '#include "node.h"',
      'int main() {',
      '  Node *head = 0;',
      '  head = push(head, 7);',
      '  printf("%d\\n", head->val);',
      '  return 0;',
      '}',
    ].join('\n');
    const headerSource = [
      '#ifndef NODE_H',
      '#define NODE_H',
      'struct Node { int val; struct Node *next; };',
      'typedef struct Node Node;',
      'Node *push(Node *head, int value) {',
      '  Node *p = (Node *)malloc(sizeof(Node));',
      '  p->val = value;',
      '  p->next = head;',
      '  return p;',
      '}',
      '#endif',
    ].join('\n');
    const trace = runC({
      files: [
        { id: 'main.c', path: 'src/main.c', source: mainSource },
        { id: 'node.h', path: 'src/node.h', source: headerSource },
      ],
    });
    expect(trace.error).toBeUndefined();
    expect(trace.meta.files.map((file) => file.id)).toEqual(['main.c', 'node.h']);
    expect(trace.steps.some((step) => step.file === 'node.h')).toBe(true);
    const headerStep = trace.steps.find((step) => step.file === 'node.h');
    expect(headerStep?.line).toBeGreaterThanOrEqual(1);
    expect(trace.steps.map((step) => step.out ?? '').join('')).toBe('7\n');
    expect(validateTrace(trace)).toEqual([]);
  });

  it('对象宏与函数宏', () => {
    const source = [
      '#define N 4',
      '#define SQ(x) ((x) * (x))',
      '#define MAX(a, b) ((a) > (b) ? (a) : (b))',
      'int main() {',
      '  printf("%d %d %d\\n", N, SQ(3), MAX(2, 5));',
      '  return 0;',
      '}',
    ].join('\n');
    expect(output(source)).toBe('4 9 5\n');
  });

  it('#ifndef/#ifdef 条件编译', () => {
    const source = [
      '#define USE_A',
      '#ifdef USE_A',
      'int value = 1;',
      '#else',
      'int value = 2;',
      '#endif',
      '#ifndef USE_B',
      'int extra = 3;',
      '#endif',
      'int main() { printf("%d %d\\n", value, extra); return 0; }',
    ].join('\n');
    expect(output(source)).toBe('1 3\n');
  });
});

describe('cinterp 语言识别与 API', () => {
  it('纯 C 程序识别为 c', () => {
    const trace = run('int main() { int x = 1; return x; }');
    expect(trace.meta.language).toBe('c');
  });

  it('new/delete 识别为 cpp', () => {
    const trace = run('int main() { int *p = new int(1); delete p; return 0; }');
    expect(trace.meta.language).toBe('cpp');
  });

  it('// 注释不改变 C 语言标记', () => {
    const trace = run('// comment\nint main() { return 0; }');
    expect(trace.meta.language).toBe('c');
  });

  it('parseC 成功与失败', () => {
    const ok = parseC('int main() { return 0; }', 'a.c');
    expect('program' in ok).toBe(true);
    const bad = parseC('int main( {', 'a.c');
    expect('error' in bad).toBe(true);
    if ('error' in bad) {
      expect(bad.error.message.length).toBeGreaterThan(0);
      expect(bad.error.file).toBe('a.c');
    }
  });

  it('runC 对空 files 不抛异常', () => {
    const trace = runC({ files: [] });
    expect(trace.error).toBeDefined();
    expect(trace.steps.length).toBeGreaterThan(0);
  });

  it('runC 对错误 entry 不抛异常', () => {
    const trace = runC({
      files: [{ id: 'main.c', path: 'main.c', source: 'int main() { return 0; }' }],
      entry: 'missing.c',
    });
    expect(trace.error?.message).toContain('入口文件');
  });

  it('scanf 从 stdin 读取并返回成功项数', () => {
    const source = 'int main() { int a, b, c; int n = scanf("%d,%d %d", &a, &b, &c); printf("%d %d %d %d\\n", n, a, b, c); return 0; }';
    expect(output(source, '3,4 5')).toBe('3 3 4 5\n');
  });

  it('scanf 输入耗尽返回 -1', () => {
    const source = 'int main() { int n = 7; int r = scanf("%d", &n); printf("%d %d\\n", r, n); return 0; }';
    expect(output(source, '')).toBe('-1 7\n');
  });

  it('printf %p 输出符号化地址', () => {
    const source = 'int main() { int x = 1; int *p = &x; printf("%p\\n", p); return 0; }';
    const text = output(source).trim();
    expect(text).toMatch(/^@0x[0-9A-F]+$/);
  });

  it('输出字节预算截断', () => {
    const source = 'int main() { for (int i = 0; i < 100; i++) printf("0123456789"); return 0; }';
    const trace = run(source, '', { maxOutputBytes: 50 });
    expect(trace.meta.truncated).toBe(true);
    expect(trace.meta.limitsHit).toBe('output');
    expect(trace.steps.map((step) => step.out ?? '').join('').length).toBe(50);
  });

  it('UTF-8 输出字节数按真实字节统计', () => {
    const trace = run('int main() { printf("中文测试"); return 0; }');
    expect(trace.stats?.outputBytes).toBe(12);
    expect(trace.steps.map((step) => step.out ?? '').join('')).toBe('中文测试');
  });

  it('同一程序重复执行得到完全一致的轨迹', () => {
    const source = 'int main() { int a[3] = {3, 1, 2}; for (int i = 0; i < 3; i++) printf("%d ", a[i]); printf("\\n"); return 0; }';
    const first = run(source);
    const second = run(source);
    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
  });

  it('free(NULL) 是安全空操作', () => {
    const source = 'int main() { free(0); free(0); printf("ok\\n"); return 0; }';
    expect(output(source)).toBe('ok\n');
  });
});
