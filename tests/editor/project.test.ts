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

  it('stdin 归属工程：修改后可读回，切换语言各自保留', () => {
    expect(useProject.getState().project.stdin).toBe('');
    useProject.getState().updateStdin('4 3\n0 1 1\n1 2 1\n0 2 1');
    expect(useProject.getState().project.stdin).toBe('4 3\n0 1 1\n1 2 1\n0 2 1');

    useProject.getState().switchLanguage('cpp');
    expect(useProject.getState().project.stdin).toBe('');
    useProject.getState().updateStdin('CPP 输入');
    useProject.getState().switchLanguage('c');
    // 回到 C 语言工程时，之前 C 工程的输入还在
    expect(useProject.getState().project.stdin).toBe('4 3\n0 1 1\n1 2 1\n0 2 1');
    useProject.getState().switchLanguage('cpp');
    expect(useProject.getState().project.stdin).toBe('CPP 输入');
  });

  it('模板自带 stdin 随工程载入，import/恢复不会串工程输入', () => {
    const withStdin = TEMPLATES.find((template) => Boolean(template.stdin));
    expect(withStdin?.stdin).toBeTruthy();
    const loaded = projectFromTemplate(withStdin!);
    expect(loaded.stdin).toBe(withStdin!.stdin);
    useProject.getState().loadProject(loaded);
    expect(useProject.getState().project.stdin).toBe(withStdin!.stdin);
    // 换回 base 工程时 stdin 跟随被载入的工程，而不是全局残留
    useProject.getState().loadProject(structuredClone(base));
    expect(useProject.getState().project.stdin).toBe('');
  });
});
