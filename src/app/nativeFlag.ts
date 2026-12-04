/**
 * 1.4 稳定版不承诺原生执行；只允许开发模式或显式研究开关打开。
 * 正式包里按钮默认隐藏，主进程也会拒绝未授权的 native 请求。
 */
export function nativeExecutionEnabled(): boolean {
  return import.meta.env.DEV || import.meta.env.VITE_ENABLE_NATIVE === '1';
}
