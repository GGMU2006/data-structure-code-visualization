/** 编辑器工程状态：多文件、入口文件、语言；每种语言独立保存工作区，自动持久化。 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { TEMPLATES, type Template } from '@/editor/templates';

export interface ProjectFile {
  id: string;
  path: string;
  source: string;
}

export type ProjectLanguage = 'c' | 'cpp' | 'python';

export interface Project {
  name: string;
  language: ProjectLanguage;
  entryId: string;
  files: ProjectFile[];
  /**
   * 本次运行的 stdin。归属工程（随工程保存/切换/重启恢复），
   * 不再放在窗口级 sessionStorage 里。
   */
  stdin?: string;
}

export interface Workspace {
  project: Project;
  activeId: string;
}

export interface PersistedProjectState {
  project?: Project;
  activeId?: string;
  workspaces?: Partial<Record<ProjectLanguage, Workspace>>;
}

/**
 * 旧工程迁移：v1 是扁平 { project, activeId }，v2 起按语言存 workspaces。
 * 迁移损坏/缺字段时回退默认工程，保证旧数据不会把编辑器卡死。
 */
export function migrateProjectState(
  persisted: unknown,
  version: number,
): Pick<ProjectState, 'project' | 'activeId' | 'workspaces'> {
  const old = persisted as PersistedProjectState | undefined;
  if (version < 2 && old?.project) {
    const workspace = { project: old.project, activeId: old.activeId ?? old.project.entryId };
    return {
      project: old.project,
      activeId: workspace.activeId,
      workspaces: { [old.project.language]: workspace },
    };
  }
  const project = old?.project ?? initialProject();
  const activeId = old?.activeId ?? project.entryId ?? project.files?.[0]?.id ?? '';
  return {
    project,
    activeId,
    workspaces: old?.workspaces ?? { [project.language]: { project, activeId } },
  };
}

export function projectFromTemplate(template: Template): Project {
  return {
    name: template.name,
    language: template.language,
    entryId: template.entryId,
    files: template.files.map((file) => ({ ...file })),
    stdin: template.stdin ?? '',
  };
}

function templateFor(language: ProjectLanguage): Template {
  return TEMPLATES.find((template) => template.language === language) ?? TEMPLATES[0];
}

function initialProject(): Project {
  return projectFromTemplate(TEMPLATES[0]);
}

function extensionFor(language: ProjectLanguage): string {
  if (language === 'python') return 'py';
  if (language === 'cpp') return 'cpp';
  return 'c';
}

function starterSource(language: ProjectLanguage): string {
  if (language === 'python') {
    return 'def main():\n    print("hello, codeverse")\n\n\nif __name__ == "__main__":\n    main()\n';
  }
  const header = language === 'cpp' ? '#include <cstdio>\n\n' : '#include <stdio.h>\n\n';
  return `${header}int main() {\n    printf("hello, codeverse\\n");\n    return 0;\n}\n`;
}

interface ProjectState {
  project: Project;
  activeId: string;
  /** 每种语言各自保存工程，切换语言不会丢文件 */
  workspaces: Partial<Record<ProjectLanguage, Workspace>>;
  setActive(id: string): void;
  updateSource(id: string, source: string): void;
  /** 修改当前工程的 stdin（归属工程，切换语言/重启后随工程恢复） */
  updateStdin(value: string): void;
  addFile(): void;
  removeFile(id: string): void;
  renameFile(id: string, path: string): string | null;
  setEntry(id: string): void;
  switchLanguage(language: ProjectLanguage): void;
  loadProject(project: Project): void;
  resetProject(): void;
}

const FIRST = TEMPLATES[0];

export const useProject = create<ProjectState>()(
  persist(
    (set, get) => ({
      project: initialProject(),
      activeId: FIRST.entryId,
      workspaces: { c: { project: initialProject(), activeId: FIRST.entryId } },

      setActive: (id) => set({ activeId: id }),

      updateSource: (id, source) =>
        set((state) => ({
          project: {
            ...state.project,
            files: state.project.files.map((file) => (file.id === id ? { ...file, source } : file)),
          },
        })),

      updateStdin: (value) => set((state) => ({ project: { ...state.project, stdin: value } })),

      addFile: () => {
        const { project } = get();
        const extension = extensionFor(project.language);
        let index = project.files.length + 1;
        while (
          project.files.some(
            (file) => file.path === `file${index}.${extension}` || file.id === `file${index}.${extension}`,
          )
        ) {
          index += 1;
        }
        const path = `file${index}.${extension}`;
        const file: ProjectFile = { id: path, path, source: starterSource(project.language) };
        set({
          // 新建文件默认作为入口，保证「运行/调试」跑的是当前文件
          project: { ...project, files: [...project.files, file], entryId: file.id },
          activeId: file.id,
        });
      },

      removeFile: (id) => {
        const { project, activeId } = get();
        if (project.files.length <= 1) return;
        const files = project.files.filter((file) => file.id !== id);
        const entryId = project.entryId === id ? files[0].id : project.entryId;
        set({
          project: { ...project, files, entryId },
          activeId: activeId === id ? files[0].id : activeId,
        });
      },

      renameFile: (id, rawPath) => {
        const { project } = get();
        let path = rawPath.trim();
        if (!path) return '文件名不能为空';
        if (/[\\/:*?"<>|]/.test(path)) return '文件名不能包含 \\ / : * ? " < > |';
        if (!path.includes('.')) path = `${path}.${extensionFor(project.language)}`;
        if (project.files.some((file) => file.id !== id && (file.path === path || file.id === path))) {
          return '已存在同名文件';
        }
        set({
          project: {
            ...project,
            files: project.files.map((file) => (file.id === id ? { ...file, path } : file)),
          },
        });
        return null;
      },

      setEntry: (id) => set((state) => ({ project: { ...state.project, entryId: id } })),

      switchLanguage: (language) => {
        const { project, activeId, workspaces } = get();
        if (project.language === language) return;
        const nextWorkspaces: Partial<Record<ProjectLanguage, Workspace>> = {
          ...workspaces,
          [project.language]: { project, activeId },
        };
        const existing = nextWorkspaces[language];
        if (existing) {
          set({ project: existing.project, activeId: existing.activeId, workspaces: nextWorkspaces });
          return;
        }
        const template = templateFor(language);
        const created = projectFromTemplate(template);
        nextWorkspaces[language] = { project: created, activeId: created.entryId };
        set({ project: created, activeId: created.entryId, workspaces: nextWorkspaces });
      },

      loadProject: (project) => {
        const { project: current, activeId, workspaces } = get();
        const nextWorkspaces: Partial<Record<ProjectLanguage, Workspace>> = {
          ...workspaces,
          [current.language]: { project: current, activeId },
          [project.language]: { project, activeId: project.entryId },
        };
        set({ project, activeId: project.entryId, workspaces: nextWorkspaces });
      },

      resetProject: () => {
        const project = initialProject();
        set({ project, activeId: project.entryId, workspaces: { c: { project, activeId: project.entryId } } });
      },
    }),
    {
      name: 'codeverse:project',
      version: 2,
      migrate: migrateProjectState,
      partialize: (state) => ({
        project: state.project,
        activeId: state.activeId,
        workspaces: state.workspaces,
      }),
    },
  ),
);
