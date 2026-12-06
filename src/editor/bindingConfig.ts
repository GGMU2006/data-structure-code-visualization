export type GraphRepresentation = 'matrix' | 'adjList' | 'edgeList';

export interface EditorBindingConfig {
  kind: 'graph' | 'tree';
  variable: string;
  /**
   * 变量绑定身份（FrameVar.bindingId）。
   * 旧配置没有该字段：读回时按变量名解析；新配置优先按身份解析，失效时才降级。
   */
  variableBindingId?: string;
  /** 图的表示法：邻接矩阵 / 邻接表 / 边表（S2-03） */
  representation?: GraphRepresentation;
  n?: number;
  directed?: boolean;
  /** 边表字段名（representation==='edgeList' 时使用） */
  uField?: string;
  vField?: string;
  /** 权重字段名；不填表示无权图 */
  wField?: string;
  zeroIsEdge?: boolean;
  noEdge?: number;
  selfLoops?: boolean;
  leftField?: string;
  rightField?: string;
  start?: number;
}

const REPRESENTATIONS: GraphRepresentation[] = ['matrix', 'adjList', 'edgeList'];

const textField = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

const keyOf = (project: string, file: string) => `codeverse:binding:${project}:${file}`;

export function loadEditorBinding(project: string, file: string): EditorBindingConfig | null {
  try {
    const raw = localStorage.getItem(keyOf(project, file));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as EditorBindingConfig;
    if (!parsed || (parsed.kind !== 'graph' && parsed.kind !== 'tree') || !parsed.variable) return null;
    return {
      ...parsed,
      // 旧配置/手写配置可能给出非字符串身份，读回时直接丢弃，走按名解析。
      variableBindingId: typeof parsed.variableBindingId === 'string' && parsed.variableBindingId ? parsed.variableBindingId : undefined,
      // 表示法/字段名同样是手写可改的：只接受白名单值，其余丢弃（回退到矩阵默认）。
      representation: REPRESENTATIONS.includes(parsed.representation as GraphRepresentation)
        ? (parsed.representation as GraphRepresentation)
        : undefined,
      uField: textField(parsed.uField),
      vField: textField(parsed.vField),
      wField: textField(parsed.wField),
      leftField: textField(parsed.leftField),
      rightField: textField(parsed.rightField),
    };
  } catch {
    return null;
  }
}

export function saveEditorBinding(project: string, file: string, config: EditorBindingConfig): void {
  try {
    localStorage.setItem(keyOf(project, file), JSON.stringify(config));
  } catch {
    // 隐私模式下保存失败不影响本次运行。
  }
}
