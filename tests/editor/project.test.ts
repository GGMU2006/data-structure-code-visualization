import { beforeEach, describe, expect, it } from 'vitest';
import { TEMPLATES } from '@/editor/templates';
import { projectFromTemplate, useProject } from '@/state/project';

const base = projectFromTemplate(TEMPLATES[0]);

function reset() {
  useProject.setState({
    project: structuredClone(base),
    activeId: base.entryId,
    workspaces: { c: { project: structuredClone(base), activeId: base.entryId } },
  });
}

describe('编辑器工程状态', () => {
  beforeEach(reset);

  it('C++ 模式新建文件使用 .cpp 扩展名并自动成为入口', () => {
    useProject.getState().switchLanguage('cpp');
    useProject.getState().addFile();
    const state = useProject.getState();
    const added = state.project.files.find((file) => file.id === state.activeId);
    expect(added?.path.endsWith('.cpp')).toBe(true);
    expect(state.project.entryId).toBe(added?.id);
    expect(added?.source).toContain('main');
  });

  it('切换语言不会丢失已创建的文件', () => {
    const store = useProject.getState();
    store.updateSource(store.activeId, '// 用户修改\nint main() { return 0; }');
    store.addFile();
    const cFileCount = useProject.getState().project.files.length;

    useProject.getState().switchLanguage('cpp');
    expect(useProject.getState().project.language).toBe('cpp');

    useProject.getState().switchLanguage('c');
    const back = useProject.getState();
    expect(back.project.language).toBe('c');
    expect(back.project.files).toHaveLength(cFileCount);
    expect(back.project.files.find((file) => file.id === base.entryId)?.source).toContain('用户修改');
    expect(back.project.files.some((file) => file.path === 'file2.c')).toBe(true);
  });

  it('重命名会改路径、拒绝重名，并在缺扩展名时补全', () => {
    const store = useProject.getState();
    const id = store.activeId;
    expect(useProject.getState().renameFile(id, 'utils')).toBeNull();
    expect(useProject.getState().project.files.find((file) => file.id === id)?.path).toBe('utils.c');

    useProject.getState().addFile();
    const second = useProject.getState().activeId;
    const duplicate = useProject.getState().renameFile(second, 'utils.c');
    expect(duplicate).toContain('同名');
  });

  it('删除入口文件时会自动选择新的入口', () => {
    useProject.getState().addFile();
    const entry = useProject.getState().project.entryId;
    useProject.getState().removeFile(entry);
    const state = useProject.getState();
    expect(state.project.files.some((file) => file.id === entry)).toBe(false);
    expect(state.project.files.some((file) => file.id === state.project.entryId)).toBe(true);
  });
});
