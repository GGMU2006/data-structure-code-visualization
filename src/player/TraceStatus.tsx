import type { Trace } from '@shared/trace';
import { describeTraceStatus } from './traceStatusText';

export function TraceStatus({
  trace,
  showFinal,
  onToggleFinal,
}: {
  trace: Trace;
  showFinal: boolean;
  onToggleFinal: () => void;
}) {
  const status = describeTraceStatus(trace.meta, trace.output?.length ?? 0, Boolean(trace.error));
  if (!status) return null;
  return (
    <div className={`trace-status${status.tone === 'partial' ? ' trace-status--partial' : ' trace-status--incomplete'}`}>
      <span className="trace-status__label">{status.label}</span>
      <span>{status.message}</span>
      <span className="trace-status__recorded mono">
        已录制 {trace.steps.length} 步
        {trace.steps.length > 0 ? ` · 最后录制步 #${trace.steps.length - 1}` : ''}
      </span>
      {trace.output !== undefined && (
        <button type="button" className="mini-btn" onClick={onToggleFinal}>
          {showFinal ? '返回逐步输出' : status.finalLabel}
        </button>
      )}
    </div>
  );
}
