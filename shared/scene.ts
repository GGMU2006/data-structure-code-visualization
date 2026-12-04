/**
 * 场景（Scene）模型 —— 所有可视化面板最终都归一成「节点 + 边 + 标签」的 SVG 场景。
 * 布局函数只负责算坐标，渲染组件只负责画，二者解耦，方便无头测试。
 */

export type PanelKind =
  | 'array'
  | 'matrix'
  | 'strings'
  | 'list'
  | 'tree'
  | 'treeArray'
  | 'graphMatrix'
  | 'graphEdges'
  | 'stackQueue'
  | 'hashChaining'
  | 'interval'
  | 'forest'
  | 'frames'
  | 'stairs'
  | 'houses'
  | 'vars';

export interface PanelSpec {
  id: string;
  kind: PanelKind;
  label?: string;
  /** 稳定变量绑定 id；不参与旧 URL/名称键 */
  bindingId?: string;
  /** 原变量名；面板 id 可能带同名后缀 */
  variableName?: string;
  /** 同名绑定面板的直接对象 id，避免渲染层按名字回退 */
  objectId?: number;
  /** 声明面板时附带的选项：field=next、left=lchild、deps=up,left、directed、weight=w 等 */
  options: Record<string, string>;
}

export type SceneState =
  | 'idle'
  | 'active'
  | 'visited'
  | 'done'
  | 'compare'
  | 'focus'
  | 'new'
  | 'changed'
  | 'dead'
  | 'selected';

export type NodeShape = 'cell' | 'node' | 'frame' | 'label' | 'bar' | 'chip';

export interface SceneNode {
  id: string;
  shape: NodeShape;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 主文本（单元格值 / 节点值 / 帧名） */
  label: string;
  /** 次级文本（下标 / 类型 / 变量名） */
  sub?: string;
  /** 多行文本（调用栈帧的变量列表等） */
  lines?: string[];
  state?: SceneState;
  /** 配色分组 */
  tone?: 'default' | 'accent' | 'violet' | 'amber' | 'green' | 'rose' | 'slate';
}

export type EdgeShape = 'pointer' | 'edge' | 'thread' | 'dash' | 'arrow';

export interface SceneEdge {
  id: string;
  shape: EdgeShape;
  from: string;
  to: string;
  label?: string;
  state?: SceneState;
  /** 若给定，则走折线路径（相对坐标） */
  via?: Array<[number, number]>;
}

export interface Scene {
  width: number;
  height: number;
  nodes: SceneNode[];
  edges: SceneEdge[];
  /** 面板标题外附加的提示，如「堆顶」「当前栈顶」 */
  caption?: string;
}

export function emptyScene(width = 320, height = 160): Scene {
  return {
    width,
    height,
    nodes: [
      {
        id: 'empty-placeholder',
        shape: 'label',
        x: 12,
        y: Math.max(20, height / 2 - 8),
        w: width - 24,
        h: 16,
        label: '· 暂无数据 ·',
        tone: 'slate',
      },
    ],
    edges: [],
  };
}
