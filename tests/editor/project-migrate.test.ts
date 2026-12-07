import { describe, expect, it } from 'vitest';
import { isValidProject, mergePersistedProject, migrateProjectState, pickActiveId, projectFromTemplate, useProject } from '@/state/project';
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

  it('v1 的 entryId 无效时回退第一个文件', () => {
    const project = { ...base, entryId: 'missing.c' };
    const migrated = migrateProjectState({ project }, 1);
    expect(migrated.project.entryId).toBe(base.files[0].id);
    expect(migrated.activeId).toBe(base.files[0].id);
  });

  it('v2 已有 workspaces 时保留并按 activeId 回退', () => {
    const cpp = projectFromTemplate(TEMPLATES.find((item) => item.language === 'cpp') ?? TEMPLATES[0]);
    const workspaces = {
      [base.language]: { project: base, activeId: base.entryId },
      [cpp.language]: { project: cpp, activeId: cpp.entryId },
    };
    const migrated = migrateProjectState({ project: base, activeId: base.entryId, workspaces }, 2);
    expect(migrated.workspaces).toEqual(workspaces);
  });

  it('v2 的 activeId/entryId 都无效时回退第一个文件', () => {
    const project = { ...base, entryId: 'missing.c' };
    const migrated = migrateProjectState({ project, activeId: 'also-missing.c' }, 2);
    expect(migrated.project.entryId).toBe(base.files[0].id);
    expect(migrated.activeId).toBe(base.files[0].id);
  });

  it('损坏工程（缺语言/空文件/坏文件字段）回退默认工程', () => {
    const fallback = projectFromTemplate(TEMPLATES[0]);
    for (const broken of [
      { project: { name: '坏工程' } },
      { project: { name: '空工程', language: 'c', entryId: 'main.c', files: [] } },
      { project: { name: '坏文件', language: 'c', entryId: 'main.c', files: [{ id: 'main.c' }] } },
    ]) {
      const migrated = migrateProjectState(broken, 2);
      expect(migrated.project.name).toBe(fallback.name);
      expect(migrated.project.files.length).toBeGreaterThan(0);
      expect(migrated.activeId).toBe(migrated.project.entryId);
      expect(migrated.workspaces[migrated.project.language]?.activeId).toBe(migrated.activeId);
    }
  });

  it('v2 workspaces 里的损坏项被丢弃，当前语言仍有工作区', () => {
    const migrated = migrateProjectState(
      { project: base, activeId: base.entryId, workspaces: { cpp: { project: { bad: true }, activeId: 'x' } } },
      2,
    );
    expect(migrated.workspaces[base.language]).toEqual({ project: migrated.project, activeId: migrated.activeId });
    expect(migrated.workspaces.cpp).toBeUndefined();
  });

  it('结构校验与 activeId 回退是纯函数，可直接复用', () => {
    expect(isValidProject(base)).toBe(true);
    expect(isValidProject({ language: 'c', files: [] })).toBe(false);
    expect(pickActiveId(base, 'missing')).toBe(base.entryId);
  });

  it('迁移结果可直接注入 store 使用', () => {
    const migrated = migrateProjectState({ project: { ...base, name: '旧工程 2025' }, activeId: base.entryId }, 1);
    useProject.setState(migrated);
    const state = useProject.getState();
    expect(state.project.name).toBe('旧工程 2025');
    expect(state.workspaces[base.language]?.project.name).toBe('旧工程 2025');
  });
});

describe('persist merge（同版本损坏数据）', () => {
  it('同版本存储损坏时 merge 也回退默认工程', () => {
    const current = useProject.getState();
    const merged = mergePersistedProject({ project: { name: '坏工程' }, activeId: 'x' }, current);
    expect(merged.project.files.length).toBeGreaterThan(0);
    expect(merged.project.name).toBe(projectFromTemplate(TEMPLATES[0]).name);
    expect(merged.activeId).toBe(merged.project.entryId);
    expect(typeof merged.setActive).toBe('function');
  });
});
