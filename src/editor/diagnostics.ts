/** Monaco 诊断标记（渲染层使用）。 */

export interface EditorMarker {
  severity: 'error' | 'warning';
  line: number;
  column?: number;
  endColumn?: number;
  message: string;
}
