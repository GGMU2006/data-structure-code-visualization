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
}: {
  player: PlayerController;
  keyframes: Array<{ rawIndex: number; note: string }>;
  onJumpKeyframe?: (direction: 1 | -1) => void;
}) {
  const step = player.step;
  const total = player.totalVisible;
  const keyframePositions = keyframes
    .map((keyframe) => {
      const position = player.visibleSteps.indexOf(keyframe.rawIndex);
      return position >= 0 && total > 1 ? (position / (total - 1)) * 100 : -1;
    })
    .filter((position) => position >= 0);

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
        <div className="playerbar__ticks" aria-hidden>
          {keyframePositions.map((position, index) => (
            <span key={`${position}-${index}`} className="playerbar__tick" style={{ left: `${position}%` }} />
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
