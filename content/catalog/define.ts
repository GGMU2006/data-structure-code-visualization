import type { AlgorithmMeta, CategoryId } from './types';

const ID_RE = /^[a-z-]+\/[a-z0-9-]+$/;

/** 校验并返回算法元数据（内容作者使用，错误尽早暴露） */
export function defineAlgorithm(meta: AlgorithmMeta): AlgorithmMeta {
  if (!ID_RE.test(meta.id)) {
    throw new Error(`算法 id 必须形如 "分类/短名"：${meta.id}`);
  }
  const prefix = meta.id.split('/')[0];
  if (prefix !== meta.category) {
    throw new Error(`算法 ${meta.id} 的 id 前缀必须等于 category（${meta.category}）`);
  }
  if (!meta.files[meta.entry]) {
    throw new Error(`算法 ${meta.id} 缺少入口文件 ${meta.entry}`);
  }
  if (meta.status === 'ready') {
    if (!meta.expectedOutput) throw new Error(`算法 ${meta.id} 缺少 expectedOutput`);
    if (!meta.complexity.time) throw new Error(`算法 ${meta.id} 缺少时间复杂度`);
  }
  return meta;
}

export type { CategoryId };
