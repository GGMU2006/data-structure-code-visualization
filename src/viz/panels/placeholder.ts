/** 未知面板类型的占位场景。 */

import type { Scene } from '@shared/scene';

export function buildFairPanelPlaceholder(label: string): Scene {
  return {
    width: 320,
    height: 120,
    nodes: [
      {
        id: 'placeholder',
        shape: 'label',
        x: 10,
        y: 40,
        w: 300,
        h: 20,
        label: `${label}：暂不支持的面板类型`,
        tone: 'slate',
      },
    ],
    edges: [],
    caption: label,
  };
}
