/**
 * 轨迹状态条文案（S2-04）。
 *
 * 三种“结果不完整”的情况必须分别说清：
 * - 轨迹截断：动画只录制了部分步骤，但完整执行可能已经结束；
 * - 输出截断：stdout 超过输出字节预算（录制可能完整）；
 * - 执行未完成：没走到结束（超时/错误）。
 * 输出被截断时不能写“查看完整输出”——完整 stdout 已经不存在，只能看保留部分。
 */
import type { TraceMeta } from '@shared/trace';

export interface TraceStatusText {
  label: string;
  message: string;
  /** 输出/轨迹按钮文案；`showFinalButton` 为 false 时不显示按钮 */
  finalLabel: string;
  tone: 'partial' | 'incomplete';
}

const reasonOf = (meta: TraceMeta): string => {
  const key = meta.limitsHit ?? (meta.outputTruncated ? 'output' : 'budget');
  return key === 'traceSteps'
    ? '步骤录制预算'
    : key === 'traceBytes'
      ? '轨迹字节预算'
      : key === 'time'
        ? '运行时间预算'
        : key === 'output'
          ? '输出字节预算'
          : key === 'depth'
            ? '调用深度预算'
            : '执行预算';
};

export function describeTraceStatus(meta: TraceMeta, outputBytes: number, runError = false): TraceStatusText | null {
  const truncated = meta.truncated === true;
  const completed = meta.completed === true;
  const outputTruncated = meta.outputTruncated === true;
  if (!truncated && !outputTruncated && completed) return null;

  const tone: TraceStatusText['tone'] = completed ? 'partial' : 'incomplete';

  if (outputTruncated && !truncated) {
    return {
      label: '输出截断',
      message: `stdout 超过输出字节预算，只保留了前 ${outputBytes} 字节（完整执行${completed ? '已结束' : '未结束'}）。`,
      finalLabel: '查看保留输出',
      tone,
    };
  }

  const reason = runError ? '运行错误' : reasonOf(meta);
  const base = truncated
    ? `动画只录制了部分步骤（${reason}），${completed ? '完整执行已结束' : '执行未结束'}`
    : `程序执行没有走到结束（${reason}）`;
  return {
    label: truncated ? '轨迹截断' : '执行未完成',
    message: outputTruncated ? `${base}；stdout 也已截断。` : `${base}。`,
    // 只有“轨迹截断但 stdout 完整”才是完整输出；stdout 截断或执行未完成时，
    // trace.output 只是停止前的部分输出，按钮不能写“查看完整输出”。
    finalLabel: outputTruncated || !completed ? '查看保留输出' : '查看完整输出',
    tone,
  };
}
