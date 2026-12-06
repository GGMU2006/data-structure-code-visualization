/**
 * 运行输入（stdin）的归属与新鲜度判断。
 *
 * S2-01/S2-02：动画必须属于“本次运行的输入”，不能拿输入框里的当前文字推断历史结果；
 * 运行后再改输入，要明确提示“输入已修改 · 请重新运行”。
 */

/** 图绑定用的 n：取输入的第一段数字；非数字返回 undefined（不再默认成 0）。 */
export function firstInputNumber(text: string | null | undefined): number | undefined {
  if (!text) return undefined;
  const token = text.trim().split(/\s+/)[0];
  if (!token) return undefined;
  const parsed = Number(token);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/**
 * 当前输入是否已经不是本次运行用的输入。
 * lastRunInput 为 null 表示还没有成功运行过（不提示过期）。
 */
export function inputChangedSinceRun(current: string, lastRunInput: string | null): boolean {
  if (lastRunInput === null) return false;
  return current !== lastRunInput;
}
