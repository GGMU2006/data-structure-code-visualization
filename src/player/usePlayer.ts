import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Step, Trace } from '@shared/trace';
import { useSettings } from '@/state/settings';

export interface PlayerController {
  trace: Trace | null;
  step: Step | undefined;
  /** 原始步下标 */
  index: number;
  /** 过滤后的可见步下标 */
  visibleIndex: number;
  visibleSteps: number[];
  totalVisible: number;
  playing: boolean;
  speed: number;
  canPrev: boolean;
  canNext: boolean;
  setSpeed(value: number): void;
  play(): void;
  pause(): void;
  toggle(): void;
  next(): void;
  prev(): void;
  seek(visibleIndex: number): void;
  jumpToRaw(rawIndex: number): void;
  reset(): void;
}

function frameSignature(step: Step): string {
  let text = '';
  for (const frame of step.frames) {
    text += `${frame.fn}@${frame.line}:`;
    for (const variable of frame.vars) {
      text += `${variable.name}=${variable.val.k === 'prim' ? variable.val.v : `#${variable.val.id}`},`;
    }
    text += '|';
  }
  return text;
}

/** 浮点容差比较，避免拖动条出现 0.999 这类值 */
function normalizeSpeed(value: number): number {
  return Math.min(4, Math.max(0.25, Number(value.toFixed(2))));
}

export function usePlayer(trace: Trace | null, startIndex?: number): PlayerController {
  const defaultSpeed = useSettings((state) => state.playbackSpeed);
  const skipNoChange = useSettings((state) => state.skipNoChange);
  const [index, setIndex] = useState(0);
  const [visibleIndex, setVisibleIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeedState] = useState(normalizeSpeed(defaultSpeed));

  const visibleSteps = useMemo(() => {
    if (!trace || trace.steps.length === 0) return [];
    if (!skipNoChange) return trace.steps.map((_, stepIndex) => stepIndex);
    const indices: number[] = [];
    let previous = '';
    trace.steps.forEach((step, stepIndex) => {
      const signature = frameSignature(step);
      const changed =
        stepIndex === 0 ||
        step.dirty.length > 0 ||
        step.removed.length > 0 ||
        Boolean(step.out) ||
        step.kind !== 'line' ||
        Boolean(step.explain?.note) ||
        Boolean(step.explain?.focus?.length) ||
        signature !== previous;
      previous = signature;
      if (changed) indices.push(stepIndex);
    });
    return indices.length > 0 ? indices : [0];
  }, [trace, skipNoChange]);

  const lastTraceRef = useRef<Trace | null>(null);

  useEffect(() => {
    if (lastTraceRef.current === trace) return;
    lastTraceRef.current = trace;
    setPlaying(false);
    if (!trace || trace.steps.length === 0) {
      setIndex(0);
      setVisibleIndex(0);
      return;
    }
    // 首帧通常还没有数据（变量未声明），优先使用内容层计算好的起始步
    const firstDirty = trace.steps.findIndex((step) => step.dirty.length > 0 || step.removed.length > 0);
    const target = startIndex !== undefined ? startIndex : firstDirty > 0 ? firstDirty : 0;
    const position = visibleSteps.findIndex((raw) => raw >= target);
    const chosenPosition = position >= 0 ? position : 0;
    const chosenRaw = visibleSteps[chosenPosition] ?? 0;
    setVisibleIndex(chosenPosition);
    setIndex(chosenRaw);
  }, [trace, visibleSteps, startIndex]);

  useEffect(() => {
    setSpeedState(normalizeSpeed(defaultSpeed));
  }, [defaultSpeed]);

  useEffect(() => {
    if (!playing) return;
    if (visibleSteps.length === 0) {
      setPlaying(false);
      return;
    }
    const interval = Math.max(70, 640 / speed);
    const timer = window.setInterval(() => {
      setVisibleIndex((current) => {
        if (current + 1 >= visibleSteps.length) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, interval);
    return () => window.clearInterval(timer);
  }, [playing, speed, visibleSteps]);

  useEffect(() => {
    const raw = visibleSteps[visibleIndex];
    if (raw !== undefined && raw !== index) setIndex(raw);
    if (raw === undefined && visibleSteps.length > 0) {
      setVisibleIndex(visibleSteps.length - 1);
    }
  }, [visibleIndex, visibleSteps, index]);

  const seek = useCallback(
    (nextVisible: number) => {
      if (visibleSteps.length === 0) return;
      const clamped = Math.max(0, Math.min(visibleSteps.length - 1, Math.round(nextVisible)));
      setVisibleIndex(clamped);
      setPlaying(false);
    },
    [visibleSteps.length],
  );

  const jumpToRaw = useCallback(
    (rawIndex: number) => {
      if (!trace) return;
      let best = 0;
      for (let i = 0; i < visibleSteps.length; i += 1) {
        if (visibleSteps[i] <= rawIndex) best = i;
        else break;
      }
      seek(best);
    },
    [trace, visibleSteps, seek],
  );

  const step = trace?.steps[index];

  return {
    trace,
    step,
    index,
    visibleIndex,
    visibleSteps,
    totalVisible: visibleSteps.length,
    playing,
    speed,
    canPrev: visibleIndex > 0,
    canNext: visibleIndex < visibleSteps.length - 1,
    setSpeed: (value) => setSpeedState(normalizeSpeed(value)),
    play: () => {
      if (visibleIndex >= visibleSteps.length - 1) setVisibleIndex(0);
      setPlaying(true);
    },
    pause: () => setPlaying(false),
    toggle: () => {
      if (playing) setPlaying(false);
      else {
        if (visibleIndex >= visibleSteps.length - 1) setVisibleIndex(0);
        setPlaying(true);
      }
    },
    next: () => {
      setPlaying(false);
      setVisibleIndex((current) => Math.min(current + 1, visibleSteps.length - 1));
    },
    prev: () => {
      setPlaying(false);
      setVisibleIndex((current) => Math.max(current - 1, 0));
    },
    seek,
    jumpToRaw,
    reset: () => {
      setPlaying(false);
      setVisibleIndex(0);
    },
  };
}
