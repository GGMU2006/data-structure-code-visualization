import { describe, expect, it } from 'vitest';
import { migrateProjectState, projectFromTemplate, useProject } from '@/state/project';
import { TEMPLATES } from '@/editor/templates';

const base = projectFromTemplate(TEMPLATES[0]);

describe('工程迁移（S2-07 旧工程）', () => {
  it('v1 扁平工程迁移为按语言工作区', () => {
    const migrated = migrateProjectState({ project: base, activeId: base.entryId }, 1);
    expect(migrated.project).toEqual(base);
    expect(migrated.workspaces[base.language]).toEqual({ project: base, activeId: base.entryId });
  });

  it('v1 缺 activeId 时回退入口文件', () => {
    const migrated = migrateProjectState({ project: base }, 1);
    expect(migrated.activeId).toBe(base.entryId);
  });

  it('v2 已有 workspaces 时原样保留', () => {
    const cpp = projectFromTemplate(TEMPLATES.find((item) => item.language === 'cpp') ?? TEMPLATES[0]);
    const workspaces = {
      [base.language]: { project: base, activeId: base.entryId },
      [cpp.language]: { project: cpp, activeId: cpp.entryId },
    };
    const migrated = migrateProjectState({ project: base, activeId: base.entryId, workspaces }, 2);
    expect(migrated.workspaces).toEqual(workspaces);
  });

  it('损坏/空数据回退默认工程且不抛异常', () => {
    const migrated = migrateProjectState(undefined, 2);
    expect(migrated.project.name).toBe(base.name);
    expect(migrated.workspaces[migrated.project.language]?.project).toEqual(migrated.project);
    const broken = migrateProjectState({ project: { name: '坏工程' } as never }, 2);
    expect(broken.project.name).toBe('坏工程');
    expect(broken.activeId).toBe('');
  });

  it('迁移结果可直接注入 store 使用', () => {
    const migrated = migrateProjectState({ project: { ...base, name: '旧工程 2025' }, activeId: base.entryId }, 1);
    useProject.setState(migrated);
    const state = useProject.getState();
    expect(state.project.name).toBe('旧工程 2025');
    expect(state.workspaces[base.language]?.project.name).toBe('旧工程 2025');
  });
});
