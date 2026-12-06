import { describe, expect, it } from 'vitest';
import { describeModeChip, noToolchainMessage } from '@/editor/runMode';
import type { CppCapability } from '@/editor/cppCapability';

const animate: CppCapability = { mode: 'animate', features: [] };
const real: CppCapability = { mode: 'real', features: ['class'], reason: '需要真实编译器：class' };
const withLimits: CppCapability = { mode: 'animate', features: [], limitations: ['class 会被拒绝'] };

describe('S2-02 运行方式徽章', () => {
  it('动画子集：青色徽章，并带上保守分类说明', () => {
    expect(describeModeChip(animate, true, 'cpp')).toEqual({
      tone: 'cyan',
      label: '动画子集',
      title: '当前代码在动画子集内，运行时生成逐行轨迹。',
    });
    expect(describeModeChip(withLimits, true, 'cpp').title).toContain('class 会被拒绝');
  });

  it('真实编译且本机有 g++：琥珀色「真实 g++ · 无动画」', () => {
    const chip = describeModeChip(real, true, 'cpp');
    expect(chip.tone).toBe('amber');
    expect(chip.label).toBe('真实 g++ · 无动画');
    expect(chip.title).toBe('需要真实编译器：class');
  });

  it('需要真实编译但本机没有 g++：玫瑰色「需要 g++」', () => {
    const chip = describeModeChip(real, false, 'cpp');
    expect(chip.tone).toBe('rose');
    expect(chip.label).toBe('需要 g++');
    expect(chip.title).toContain('本机未检测到可用的 g++');
  });

  it('Python 不显示 C++ 分支文案', () => {
    expect(describeModeChip(real, false, 'python')).toEqual({
      tone: 'cyan',
      label: 'Python 跟踪',
      title: 'Python 代码逐行跟踪，不调用 g++。',
    });
  });

  it('缺 g++ 的提示语要求用户安装并改用「编译运行」', () => {
    expect(noToolchainMessage()).toBe('这段代码需要真实编译器；请安装 g++ 后用「编译运行」。');
    expect(noToolchainMessage('需要真实编译器：class')).toBe('需要真实编译器：class；请安装 g++ 后用「编译运行」。');
  });
});
