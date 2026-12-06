/**
 * 运行结果的归属与过期原因（S2-02）。
 *
 * 目标：结果面板必须能说清“这份输出/轨迹属于哪一次运行、用的哪份输入、哪种运行方式”；
 * 运行后改了源码/输入/结构配置，要能分别指出是哪一项让结果过期。
 */

export type RunMode = 'animate' | 'real';

export interface RunResultMeta {
  /** 本次运行 id：动画为 edit-…；真实编译为 compile-… */
  runId: string;
  mode: RunMode;
  /** 本次运行实际使用的 stdin 字符数 */
  inputLength: number;
  /** 动画轨迹步数；真实编译没有 */
  steps?: number;
}

export interface StaleFlags {
  source: boolean;
  input: boolean;
  config: boolean;
}

/** 结果归属文案，例如「动画 edit-ab12 · 输入 12 字符 · 34 步」/「真实 g++ compile-cd34 · 无输入 · 无动画」。 */
export function describeRunResult(meta: RunResultMeta): string {
  const mode = meta.mode === 'real' ? '真实 g++' : '动画';
  const input = meta.inputLength > 0 ? `输入 ${meta.inputLength} 字符` : '无输入';
  const steps = meta.mode === 'real' ? '无动画' : `${meta.steps ?? 0} 步`;
  return `${mode} ${meta.runId} · ${input} · ${steps}`;
}

/**
 * 结果过期的原因文案：把“代码/输入/结构配置”按固定顺序拼起来，例如「代码、输入与结构配置已修改」。
 * 没有任何一项变化时返回 null。
 */
export function describeStaleReason(flags: StaleFlags): string | null {
  const parts: string[] = [];
  if (flags.source) parts.push('代码');
  if (flags.input) parts.push('输入');
  if (flags.config) parts.push('结构配置');
  if (parts.length === 0) return null;
  if (parts.length === 1) return `${parts[0]}已修改`;
  return `${parts.slice(0, -1).join('、')}与${parts[parts.length - 1]}已修改`;
}
