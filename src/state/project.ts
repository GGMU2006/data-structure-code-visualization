/** 编辑器工程状态：多文件、入口文件、语言；自动保存到本地存储。 */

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
}

export function projectFromTemplate(template: Template): Project {
  return {
    name: template.name,
    language: template.language,
    entryId: template.entryId,
    files: template.files.map((file) => ({ ...file })),
  };
}

function initialProject(): Project {
  return projectFromTemplate(TEMPLATES[0]);
}

interface ProjectState {
  project: Project;
  activeId: string;
  setActive(id: string): void;
  updateSource(id: string, source: string): void;
  addFile(): void;
  removeFile(id: string): void;
  setEntry(id: string): void;
  loadProject(project: Project): void;
  resetProject(): void;
}

export const useProject = create<ProjectState>()(
  persist(
    (set, get) => ({
      project: initialProject(),
      activeId: TEMPLATES[0].entryId,
      setActive: (id) => set({ activeId: id }),
      updateSource: (id, source) =>
        set((state) => ({
          project: {
            ...state.project,
            files: state.project.files.map((file) => (file.id === id ? { ...file, source } : file)),
          },
        })),
      addFile: () => {
        const { project } = get();
        const extension = project.language === 'python' ? 'py' : 'c';
        let index = project.files.length + 1;
        while (project.files.some((file) => file.path === `file${index}.${extension}`)) index += 1;
        const file = { id: `file${index}.${extension}`, path: `file${index}.${extension}`, source: '' };
        set({
          project: { ...project, files: [...project.files, file] },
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
      setEntry: (id) => set((state) => ({ project: { ...state.project, entryId: id } })),
      loadProject: (project) => set({ project, activeId: project.entryId }),
      resetProject: () => {
        const project = initialProject();
        set({ project, activeId: project.entryId });
      },
    }),
    {
      name: 'codeverse:project',
      version: 1,
      partialize: (state) => ({ project: state.project, activeId: state.activeId }),
    },
  ),
);
