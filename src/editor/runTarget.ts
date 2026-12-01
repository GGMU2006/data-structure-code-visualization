/** 选择“运行/调试”实际执行的文件：优先当前文件（Python 或含 main 的 C/C++），否则回退入口。 */

import type { Project } from '@/state/project';

export interface RunTarget {
  file: Project['files'][number] | undefined;
  isCurrent: boolean;
  /** 当前文件为什么没有作为运行目标 */
  fallbackReason?: string;
}

export function pickRunFile(project: Project, activeId: string): RunTarget {
  const active = project.files.find((file) => file.id === activeId) ?? project.files[0];
  const entry = project.files.find((file) => file.id === project.entryId) ?? project.files[0];
  if (!active) return { file: entry, isCurrent: false };
  if (project.language === 'python') return { file: active, isCurrent: true };
  const hasMain = /\bmain\s*\(/.test(active.source);
  if (hasMain) return { file: active, isCurrent: true };
  return {
    file: entry,
    isCurrent: active.id === entry?.id,
    fallbackReason: '当前文件没有 main 函数，已回退到入口文件',
  };
}
