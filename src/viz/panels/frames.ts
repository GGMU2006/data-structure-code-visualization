/** 调用栈与监视变量面板。 */

import { type Scene, type SceneNode } from '@shared/scene';
import { formatValue } from '../data';
import type { PanelContext } from '../types';

export function buildFramesPanel(ctx: PanelContext): Scene {
  const { step, spec } = ctx;
  const label = spec.label ?? '调用栈';
  const width = 320;
  const gap = 10;
  let y = 14;
  const nodes: SceneNode[] = [];

  step.frames.forEach((frame, index) => {
    const isActive = index === step.frames.length - 1;
    const lines = frame.vars.slice(0, 8).map((variable) => `${variable.name} = ${formatValue(variable.val)}`);
    const height = 30 + Math.max(1, lines.length) * 13;
    nodes.push({
      id: `frame-${frame.depth}`,
      shape: 'frame',
      x: 14,
      y,
      w: width - 14,
      h: height,
      label: `${frame.fn}()`,
      sub: `行 ${frame.line}`,
      lines,
      state: isActive ? 'active' : undefined,
      tone: isActive ? 'accent' : 'default',
    });
    y += height + gap;
  });

  return {
    width,
    height: Math.max(120, y + 8),
    nodes,
    edges: [],
    caption: `${label} · 深度 ${step.frames.length}`,
  };
}

export function buildVarsPanel(ctx: PanelContext): Scene {
  const { step, spec } = ctx;
  const label = spec.label ?? '变量';
  const frame = step.frames[step.frames.length - 1];
  const names = spec.options.names ? spec.options.names.split(',') : undefined;
  const vars = frame?.vars.filter((variable) => !names || names.includes(variable.name)) ?? [];

  if (vars.length === 0) {
    return {
      width: 320,
      height: 96,
      nodes: [
        {
          id: 'vars-empty',
          shape: 'label',
          x: 0,
          y: 30,
          w: 320,
          h: 20,
          label: '当前作用域没有可显示的变量',
          tone: 'slate',
        },
      ],
      edges: [],
      caption: label,
    };
  }

  const rowH = 26;
  const height = 20 + vars.length * rowH;
  const nodes: SceneNode[] = vars.map((variable, index) => ({
    id: `var-${variable.name}`,
    shape: 'chip',
    x: 14,
    y: 14 + index * rowH,
    w: 292,
    h: 20,
    label: `${variable.name} = ${formatValue(variable.val)}`,
    sub: variable.scope,
    state: ctx.focus.vars.has(variable.name) ? 'focus' : undefined,
    tone: ctx.focus.vars.has(variable.name) ? 'accent' : 'default',
  }));

  return { width: 320, height: Math.max(96, height), nodes, edges: [], caption: `${label} · ${vars.length} 项` };
}
