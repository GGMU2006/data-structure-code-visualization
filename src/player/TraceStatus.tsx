import type { Trace } from '@shared/trace';

export function TraceStatus({
  trace,
  showFinal,
  onToggleFinal,
}: {
  trace: Trace;
  showFinal: boolean;
  onToggleFinal: () => void;
}) {
  const truncated = trace.meta.truncated === true;
  const completed = trace.meta.completed === true;
  if (!truncated && completed) return null;

  const reasonKey = trace.meta.limitsHit ?? (trace.meta.outputTruncated ? 'output' : 'budget');
  const reason =
    reasonKey === 'traceSteps' ? '步骤录制预算' :
    reasonKey === 'traceBytes' ? '轨迹字节预算' :
    reasonKey === 'time' ? '运行时间预算' :
    reasonKey === 'output' ? '输出字节预算' :
    reasonKey === 'depth' ? '调用深度预算' : '执行预算';
  return (
    <div className={`trace-status${completed ? ' trace-status--partial' : ' trace-status--incomplete'}`}>
      <span className="trace-status__label">{truncated ? '轨迹截断' : '执行未完成'}</span>
      <span>
        {truncated
          ? `动画只录制了部分步骤（${reason}），${completed ? '完整执行已结束' : '执行未结束'}。`
          : `程序执行没有走到结束（${reason}）。`}
      </span>
      <span className="trace-status__recorded mono">
        已录制 {trace.steps.length} 步
        {trace.steps.length > 0 ? ` · 最后录制步 #${trace.steps.length - 1}` : ''}
      </span>
      {trace.output !== undefined && (
        <button type="button" className="mini-btn" onClick={onToggleFinal}>
          {showFinal ? '返回逐步输出' : '查看完整输出'}
        </button>
      )}
    </div>
  );
}
