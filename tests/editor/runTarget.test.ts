import { beforeEach, describe, expect, it } from 'vitest';
import { collectPanels, parseDirectives } from '@shared/directives';
import { runC } from '@engine/cinterp';
import { TEMPLATES } from '@/editor/templates';
import { projectFromTemplate, useProject } from '@/state/project';
import { pickRunFile } from '@/editor/runTarget';

const base = projectFromTemplate(TEMPLATES[0]);

describe('运行当前文件', () => {
  beforeEach(() => {
    useProject.setState({
      project: structuredClone(base),
      activeId: base.entryId,
      workspaces: { c: { project: structuredClone(base), activeId: base.entryId } },
    });
  });

  it('新建 file2.c 后运行目标是 file2.c，而不是示例文件', () => {
    useProject.getState().addFile();
    const state = useProject.getState();
    const target = pickRunFile(state.project, state.activeId);
    expect(target.file?.path).toBe('file2.c');
    expect(target.isCurrent).toBe(true);
  });

  it('运行 file2.c 时使用它自己的 @panel 与动画轨迹', () => {
    const store = useProject.getState();
    store.addFile();
    const added = useProject.getState().project.files.find((file) => file.id === useProject.getState().activeId);
    expect(added).toBeDefined();
    const source = [
      '// @panel nums kind=array label=file2 数组',
      'int nums[3];',
      'int main() {',
      '    nums[0] = 7;',
      '    nums[1] = 8;',
      '    return 0;',
      '}',
    ].join('\n');
    useProject.getState().updateSource(added!.id, source);
    const state = useProject.getState();
    const target = pickRunFile(state.project, state.activeId);
    expect(target.file?.id).toBe(added!.id);
    const trace = runC({ files: state.project.files.map((file) => ({ id: file.id, path: file.path, source: file.source })), entry: target.file!.id });
    expect(trace.error).toBeUndefined();
    const panels = collectPanels(parseDirectives(target.file!.source));
    expect(panels[0]?.label).toBe('file2 数组');
    expect(trace.steps.some((step) => step.dirty.some((obj) => obj.kind === 'array'))).toBe(true);
  });

  it('当前文件没有 main 时回退到入口文件并说明原因', () => {
    useProject.getState().addFile();
    const second = useProject.getState().activeId;
    useProject.getState().updateSource(second, 'int helper() { return 1; }');
    useProject.getState().setEntry(base.entryId);
    useProject.getState().setActive(second);
    const state = useProject.getState();
    const target = pickRunFile(state.project, second);
    expect(target.file?.id).toBe(state.project.entryId);
    expect(target.isCurrent).toBe(false);
    expect(target.fallbackReason).toContain('main');
  });
});
