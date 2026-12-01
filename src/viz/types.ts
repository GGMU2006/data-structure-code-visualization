/** 面板构建的公共上下文类型（避免 builders 与 dispatcher 循环依赖）。 */

import type { Obj, ObjId, Step } from '@shared/trace';
import type { PanelSpec, Scene } from '@shared/scene';
import type { FocusInfo } from './focus';

export interface PanelContext {
  step: Step;
  index: number;
  objects: ReadonlyMap<ObjId, Obj>;
  spec: PanelSpec;
  focus: FocusInfo;
}

export type PanelBuilder = (ctx: PanelContext) => Scene;
