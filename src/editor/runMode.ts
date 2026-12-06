/**
 * 运行方式的展示文案（S2-02）。
 *
 * 三种分支的徽章与提示统一在这里生成，编辑器与单测共用同一份文案：
 * - 动画子集（解释器生成轨迹）
 * - 真实 g++ · 无动画（需要真实编译器且本机可用）
 * - 需要 g++（需要真实编译器但本机没有）
 */
import type { CppCapability } from './cppCapability';

export interface ModeChip {
  tone: 'cyan' | 'amber' | 'rose';
  label: string;
  title: string;
}

export function describeModeChip(capability: CppCapability, cxxReady: boolean, language: string): ModeChip {
  if (language === 'python') {
    return { tone: 'cyan', label: 'Python 跟踪', title: 'Python 代码逐行跟踪，不调用 g++。' };
  }
  if (capability.mode === 'real') {
    if (cxxReady) {
      return { tone: 'amber', label: '真实 g++ · 无动画', title: capability.reason ?? '这段代码需要真实 g++ 编译。' };
    }
    return {
      tone: 'rose',
      label: '需要 g++',
      title: `${capability.reason ?? '这段代码需要真实编译器'}；本机未检测到可用的 g++。`,
    };
  }
  const limitations = capability.limitations ?? [];
  return {
    tone: 'cyan',
    label: '动画子集',
    title:
      limitations.length > 0
        ? `当前按保守静态分类走动画子集：${limitations.join('；')}`
        : '当前代码在动画子集内，运行时生成逐行轨迹。',
  };
}

/** 需要真实编译但本机没有 g++ 时的提示语。 */
export function noToolchainMessage(reason?: string): string {
  return `${reason ?? '这段代码需要真实编译器'}；请安装 g++ 后用「编译运行」。`;
}
