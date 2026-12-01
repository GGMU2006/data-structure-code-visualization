/** 面板的通用占位场景：保证空状态也有可见节点，便于用户理解与一致性测试。 */

import type { Scene } from '@shared/scene';

export function pendingScene(title: string, message: string, width = 320, height = 104): Scene {
  return {
    width,
    height,
    nodes: [
      {
        id: 'pending',
        shape: 'label',
        x: 12,
        y: 40,
        w: width - 24,
        h: 18,
        label: message,
        tone: 'slate',
      },
    ],
    edges: [],
    caption: title,
  };
}
