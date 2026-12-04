export interface EditorBindingConfig {
  kind: 'graph' | 'tree';
  variable: string;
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
    return parsed;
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
