import type { PlayerController } from './usePlayer';

const SPEEDS = [0.5, 1, 1.5, 2, 4];

function Icon({ name }: { name: 'reset' | 'prev' | 'play' | 'pause' | 'next' }) {
  switch (name) {
    case 'reset':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
          <path d="M4 3v10M13 3L6 8l7 5V3z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      );
    case 'prev':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
          <path d="M11 3L5 8l6 5V3z" fill="currentColor" />
        </svg>
      );
    case 'next':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
          <path d="M5 3l6 5-6 5V3z" fill="currentColor" />
        </svg>
      );
    case 'play':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
          <path d="M4 2.5l9 5.5-9 5.5v-11z" fill="currentColor" />
        </svg>
      );
    case 'pause':
      return (
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
          <path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" fill="currentColor" />
        </svg>
      );
    default:
      return null;
  }
}

export function PlayerBar({
  player,
  keyframes,
  onJumpKeyframe,
  onSeekRaw,
}: {
  player: PlayerController;
  keyframes: Array<{ rawIndex: number; note: string; line?: number }>;
  onJumpKeyframe?: (direction: 1 | -1) => void;
  onSeekRaw?: (rawIndex: number) => void;
}) {
  const step = player.step;
  const total = player.totalVisible;
  const visible = player.visibleSteps;

  // 关键帧的原始下标可能被“跳过无变化”过滤掉，映射到第一个可见步，保证刻度与播放位置一致
  const positionForRaw = (rawIndex: number): number => {
    if (visible.length === 0) return -1;
    let low = 0;
    let high = visible.length - 1;
    let best = -1;
    while (low <= high) {
      const middle = Math.floor((low + high) / 2);
      if (visible[middle] >= rawIndex) {
        best = middle;
        high = middle - 1;
      } else {
        low = middle + 1;
      }
    }
    return best >= 0 ? best : visible.length - 1;
  };

  const ticks = keyframes
    .map((keyframe) => ({ keyframe, position: positionForRaw(keyframe.rawIndex) }))
    .filter((item) => item.position >= 0 && total > 1)
    .map((item) => ({
      ...item,
      percent: (item.position / (total - 1)) * 100,
    }))
    .filter((item, index, list) => list.findIndex((other) => other.position === item.position) === index);

  return (
    <div className="playerbar">
      <div className="playerbar__controls">
        <button type="button" className="transport" title="回到开头（R）" onClick={player.reset}>
          <Icon name="reset" />
        </button>
        <button type="button" className="transport" title="上一步（←）" disabled={!player.canPrev} onClick={player.prev}>
          <Icon name="prev" />
        </button>
        <button type="button" className="transport transport--primary" title="播放 / 暂停（Space）" onClick={player.toggle}>
          <Icon name={player.playing ? 'pause' : 'play'} />
        </button>
        <button type="button" className="transport" title="下一步（→）" disabled={!player.canNext} onClick={player.next}>
          <Icon name="next" />
        </button>
        {onJumpKeyframe && (
          <div className="playerbar__keyframes">
            <button type="button" className="transport transport--small" title="上一个关键帧" onClick={() => onJumpKeyframe(-1)}>
              ‹◆
            </button>
            <button type="button" className="transport transport--small" title="下一个关键帧" onClick={() => onJumpKeyframe(1)}>
              ◆›
            </button>
          </div>
        )}
      </div>

      <div className="playerbar__timeline">
        <div className="playerbar__ticks">
          {ticks.map(({ keyframe, position, percent }) => (
            <button
              key={`${keyframe.rawIndex}-${position}`}
              type="button"
              className="playerbar__tick"
              style={{ left: `${percent}%` }}
              title={keyframe.note ? `L${keyframe.line ?? ''} · ${keyframe.note}` : `关键帧 L${keyframe.line ?? ''}`}
              aria-label={keyframe.note || `跳到第 ${keyframe.line ?? ''} 行关键帧`}
              onClick={() => {
                if (onSeekRaw) onSeekRaw(keyframe.rawIndex);
                else player.jumpToRaw(keyframe.rawIndex);
              }}
            />
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={Math.max(0, total - 1)}
          step={1}
          value={player.visibleIndex}
          aria-label="播放进度"
          onChange={(event) => player.seek(Number(event.target.value))}
        />
      </div>

      <div className="playerbar__meta">
        <span className="playerbar__counter">
          {String(player.visibleIndex + 1).padStart(4, '0')} / {String(total).padStart(4, '0')}
        </span>
        <span className="playerbar__line mono">{step ? `L${step.line}` : '—'}</span>
        <span className="playerbar__kind mono">{step?.kind ?? ''}</span>
      </div>

      <div className="playerbar__speed">
        <label className="mono" htmlFor="cv-speed">
          SPEED
        </label>
        <select id="cv-speed" value={player.speed} onChange={(event) => player.setSpeed(Number(event.target.value))}>
          {SPEEDS.map((speed) => (
            <option key={speed} value={speed}>
              {speed.toFixed(2)}×
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
