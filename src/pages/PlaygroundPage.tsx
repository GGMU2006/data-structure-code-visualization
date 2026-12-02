import { useMemo } from 'react';
import { PlayerView } from '@/player/PlayerView';
import { createDemoTrace } from '@/player/demo';

export function PlaygroundPage() {
  const demo = useMemo(() => createDemoTrace(), []);
  return (
    <div className="page page--player">
      <PlayerView
        trace={demo.trace}
        files={[{ id: 'main.cpp', path: 'main.cpp', source: demo.source }]}
        panels={demo.panels}
        title="播放器演示：简单选择排序"
        subtitle="人工构造的轨迹，用于验证代码行同步、柱状图、调用栈与时间轴。"
      />
    </div>
  );
}
