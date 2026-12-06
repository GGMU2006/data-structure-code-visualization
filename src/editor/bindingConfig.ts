export interface EditorBindingConfig {
  kind: 'graph' | 'tree';
  variable: string;
  /**
   * 变量绑定身份（FrameVar.bindingId）。
   * 旧配置没有该字段：读回时按变量名解析；新配置优先按身份解析，失效时才降级。
   */
  variableBindingId?: string;
  n?: number;
  directed?: boolean;
  leftField?: string;
  rightField?: string;
  start?: number;
}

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
