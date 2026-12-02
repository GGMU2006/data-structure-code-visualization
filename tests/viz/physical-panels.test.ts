import { describe, expect, it } from 'vitest';
import { getAlgorithm } from '@content/catalog/registry';
import { runC } from '@engine/cinterp';
import { buildPanel } from '@/viz/buildPanel';
import { buildFocus } from '@/viz/focus';
import { buildStepChanges, EMPTY_CHANGES } from '@/viz/changes';
import { collectPanels, parseDirectives } from '@shared/directives';
import { createTraceView } from '@shared/trace';

function finalPanel(id: string, stdin: string, panelId: string) {
  const meta = getAlgorithm(id)!;
  const trace = runC({
    files: Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source })),
    entry: meta.entry,
    stdin,
    language: 'cpp',
  });
  const view = createTraceView(trace);
  const index = trace.steps.reduce((last, current, i) => (current.frames.length > 0 ? i : last), 0);
  const step = trace.steps[index];
  const panels = collectPanels(parseDirectives(meta.files[meta.entry] ?? ''));
  const spec = panels.find((panel) => panel.id === panelId)!;
  const objects = view.objectAt(index);
  return {
    trace,
    scene: buildPanel({
      step,
      index,
      objects,
      spec,
      focus: buildFocus(step),
      changes: buildStepChanges(step, view.objectAt(index - 1), objects),
    }),
  };
}

describe('物理分镜的规模与语义', () => {
  it('爬楼梯 n=10/15 答案台阶全部可见', () => {
    for (const n of [10, 15]) {
      const { scene } = finalPanel('dp/climb-stairs', String(n), 'dp');
      const stairs = scene.nodes.filter((node) => node.id.startsWith('stair-') && node.id !== 'stair-ground');
      expect(stairs, `n=${n}`).toHaveLength(n + 1);
      expect(scene.nodes.some((node) => node.id === `stair-${n}`), `n=${n} 答案台阶`).toBe(true);
      for (const stair of stairs) {
        expect(stair.y, `n=${n} y`).toBeGreaterThanOrEqual(0);
        expect(stair.x, `n=${n} x`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('房屋候选帧区分比较与写入', () => {
    const meta = getAlgorithm('dp/house-robber')!;
    const trace = runC({
      files: Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source })),
      entry: meta.entry,
      stdin: '5\n2 7 9 3 1',
      language: 'cpp',
    });
    const view = createTraceView(trace);
    const panels = collectPanels(parseDirectives(meta.files[meta.entry] ?? ''));
    const spec = panels.find((panel) => panel.id === 'a')!;
    function sceneAtLine(line: number) {
      const index = trace.steps.findIndex((step) => step.line === line && step.frames.length > 0);
      expect(index, `line ${line}`).toBeGreaterThanOrEqual(0);
      const step = trace.steps[index];
      const objects = view.objectAt(index);
      return buildPanel({ step, index, objects, spec, focus: buildFocus(step), changes: buildStepChanges(step, view.objectAt(index - 1), objects) });
    }
    const compare = sceneAtLine(32);
    const compareWin = compare.nodes.find((node) => node.id === 'candidate-win')!;
    expect(compareWin.label).toContain('当前 dp=');
    expect(compareWin.sub).toBe('尚未提交');

    // 行 35 是写入语句执行前的快照：此时 dp 仍是 2，不能标已提交。
    const beforeWrite = sceneAtLine(35);
    const beforeWin = beforeWrite.nodes.find((node) => node.id === 'candidate-win')!;
    expect(beforeWin.label).toContain('当前 dp=2');
    expect(beforeWin.sub).toBe('尚未提交');

    // 下一条真实写事件（循环回到行 26）之后 dp 才是 7。
    const indexAfterWrite = trace.steps.findIndex(
      (step) =>
        step.line === 26 &&
        step.touches?.some((touch) => touch.objId === 2 && touch.kind === 'write' && touch.at.includes(2)),
    );
    expect(indexAfterWrite).toBeGreaterThan(0);
    const afterStep = trace.steps[indexAfterWrite];
    const afterObjects = view.objectAt(indexAfterWrite);
    const after = buildPanel({
      step: afterStep,
      index: indexAfterWrite,
      objects: afterObjects,
      spec,
      focus: buildFocus(afterStep),
      changes: buildStepChanges(afterStep, view.objectAt(indexAfterWrite - 1), afterObjects),
    });
    const afterWin = after.nodes.find((node) => node.id === 'candidate-win')!;
    expect(afterWin.label).toContain('dp=7');
    expect(afterWin.sub).toBe('本次已写入 max');
  });

  it('房屋偷胜/不偷胜/相等都按真实事件标注', () => {
    const meta = getAlgorithm('dp/house-robber')!;
    const panels = collectPanels(parseDirectives(meta.files[meta.entry] ?? ''));
    const spec = panels.find((panel) => panel.id === 'a')!;
    function sceneFor(stdin: string, line: number, writeAt?: number) {
      const trace = runC({
        files: Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source })),
        entry: meta.entry,
        stdin,
        language: 'cpp',
      });
      const view = createTraceView(trace);
      const index = trace.steps.findIndex(
        (step) =>
          step.line === line &&
          step.frames.length > 0 &&
          (writeAt === undefined || step.touches?.some((touch) => touch.objId === 2 && touch.kind === 'write' && touch.at.includes(writeAt))),
      );
      const step = trace.steps[index];
      const objects = view.objectAt(index);
      return buildPanel({ step, index, objects, spec, focus: buildFocus(step), changes: buildStepChanges(step, view.objectAt(index - 1), objects) });
    }
    const steal = sceneFor('5\n2 7 9 3 1', 26, 2);
    const stealWin = steal.nodes.find((node) => node.id === 'candidate-win')!;
    expect(stealWin.label).toContain('dp=');
    expect(stealWin.sub).toBe('本次已写入 max');

    for (const [stdin, skipValue, takeValue] of [
      ['5\n5 -10 1 1 1', '5', '-10'],
      ['5\n2 2 1 1 1', '2', '2'],
    ] as const) {
      const compare = sceneFor(stdin, 32);
      const win = compare.nodes.find((node) => node.id === 'candidate-win')!;
      expect(win.sub).toBe('尚未提交');
      expect(win.label).toContain('当前 dp=');
      const skip = compare.nodes.find((node) => node.id === 'candidate-skip')!;
      const take = compare.nodes.find((node) => node.id === 'candidate-take')!;
      expect(skip.label).toBe(`不偷 ${skipValue}`);
      expect(take.label).toBe(`偷 ${takeValue}`);
      expect(win.label).toBe(`当前 dp=${skipValue}`);
    }
  });

  it('打家劫舍 n=13 不会静默只画 12 间，并显示候选', () => {
    const meta = getAlgorithm('dp/house-robber')!;
    const trace = runC({
      files: Object.entries(meta.files).map(([path, source]) => ({ id: path, path, source })),
      entry: meta.entry,
      stdin: `13\n${Array(13).fill('1').join(' ')}`,
      language: 'cpp',
    });
    const view = createTraceView(trace);
    const panels = collectPanels(parseDirectives(meta.files[meta.entry] ?? ''));
    const spec = panels.find((panel) => panel.id === 'a')!;
    let scene = buildPanel({ step: trace.steps[0], index: 0, objects: new Map(), spec, focus: buildFocus(trace.steps[0]), changes: EMPTY_CHANGES });
    for (let index = trace.steps.length - 1; index >= 0; index -= 1) {
      const step = trace.steps[index];
      if (step.frames.length === 0) continue;
      const objects = view.objectAt(index);
      const candidate = buildPanel({ step, index, objects, spec, focus: buildFocus(step), changes: buildStepChanges(step, view.objectAt(index - 1), objects) });
      if (candidate.nodes.some((node) => node.id === 'candidate-take')) {
        scene = candidate;
        break;
      }
    }
    const houses = scene.nodes.filter((node) => node.id.startsWith('house-') && node.id !== 'house-street');
    expect(houses).toHaveLength(13);
    expect(scene.nodes.some((node) => node.id === 'candidate-take')).toBe(true);
    expect(scene.nodes.some((node) => node.id === 'candidate-skip')).toBe(true);
    expect(scene.caption).toContain('dp[i] = max(dp[i-1], dp[i-2]+a[i-1])');
  });
});
