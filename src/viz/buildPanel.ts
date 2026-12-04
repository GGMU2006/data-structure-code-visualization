/** 面板类型 -> 场景构建器。 */

import type { Scene } from '@shared/scene';
import type { PanelContext } from './types';
import { buildArrayPanel } from './panels/array';
import { buildMatrixPanel } from './panels/matrix';
import { buildStringsPanel } from './panels/strings';
import { buildListPanel } from './panels/list';
import { buildTreePanel } from './panels/tree';
import { buildTreeArrayPanel } from './panels/treeArray';
import { buildGraphEdgesPanel, buildGraphMatrixPanel } from './panels/graph';
import { buildFairPanelPlaceholder as _unused } from './panels/placeholder';
import { buildHashChainingPanel, buildStackQueuePanel } from './panels/linear';
import { buildIntervalPanel } from './panels/intervals';
import { buildForestPanel } from './panels/forest';
import { buildFramesPanel, buildVarsPanel } from './panels/frames';
import { buildStairsPanel } from './panels/stairs';
import { buildHousesPanel } from './panels/houses';

export function buildPanel(ctx: PanelContext): Scene {
  switch (ctx.spec.kind) {
    case 'array':
      return buildArrayPanel(ctx);
    case 'matrix':
      return buildMatrixPanel(ctx);
    case 'strings':
      return buildStringsPanel(ctx);
    case 'list':
      return buildListPanel(ctx);
    case 'tree':
      return buildTreePanel(ctx);
    case 'treeArray':
      return buildTreeArrayPanel(ctx);
    case 'graphMatrix':
      return buildGraphMatrixPanel(ctx);
    case 'graphEdges':
      return buildGraphEdgesPanel(ctx);
    case 'stackQueue':
      return buildStackQueuePanel(ctx);
    case 'hashChaining':
      return buildHashChainingPanel(ctx);
    case 'interval':
      return buildIntervalPanel(ctx);
    case 'forest':
      return buildForestPanel(ctx);
    case 'frames':
      return buildFramesPanel(ctx);
    case 'stairs':
      return buildStairsPanel(ctx);
    case 'houses':
      return buildHousesPanel(ctx);
    case 'vars':
      return buildVarsPanel(ctx);
    default:
      return _unused(ctx.spec.label ?? String(ctx.spec.kind));
  }
}

export type { PanelContext } from './types';
