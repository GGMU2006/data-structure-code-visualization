import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { probeNative } from '@engine/native/gdb';
import { graphFromAdjList, treeFromArrays } from '@shared/semantic';
import { graphScene, treeScene } from '@shared/semanticScene';

function has(command: string): boolean {
  return spawnSync(command, ['--version'], { encoding: 'utf8', timeout: 5000 }).status === 0;
}

function stats(values: number[]): { min: number; median: number; max: number } {
  const sorted = [...values].sort((a, b) => a - b);
  return {
    min: Math.round(sorted[0]),
    median: Math.round(sorted[Math.floor(sorted.length / 2)]),
    max: Math.round(sorted[sorted.length - 1]),
  };
}

describe.skipIf(!(has('g++') && has('gdb')))('G0 固定条件重复测量', () => {
  it('100 停点、1000 元素、图/树布局各 5 次', () => {
    const loopSource = `#include <iostream>
int main(){
    long long x=0;
    for(int i=0;i<100;i++){
        x+=i;
    }
    std::cout<<x;
}`;
    const containerSource = `#include <bits/stdc++.h>
using namespace std;
int main(){
    vector<int> a(1000,1);
    int s=0;
    for(int x:a) s+=x;
    cout<<s;
}`;
    const loopRuns: number[] = [];
    const containerRuns: number[] = [];
    let loopSnapshots = 0;
    let containerChildren = 0;
    for (let index = 0; index < 5; index += 1) {
      const loop = probeNative(loopSource, { maxSnapshots: 120 });
      loopRuns.push(loop.gdbMs);
      loopSnapshots = loop.snapshots.length;
      const container = probeNative(containerSource, { maxSnapshots: 40, maxChildren: 1001 });
      containerRuns.push(container.gdbMs);
      const initialized = container.snapshots
        .flatMap((snapshot) => snapshot.locals)
        .find(
          (local) =>
            local.name === 'a' &&
            local.value.kind === 'pretty' &&
            (local.value.children?.length ?? 0) === 1000 &&
            local.value.truncatedChildren === false,
        )?.value;
      containerChildren = initialized?.children?.length ?? 0;
      expect(initialized, '初始化后的 vector 应有 1000 个可读元素').toBeDefined();
    }
    const graph = graphFromAdjList(
      Array.from({ length: 200 }, (_, index) => [[(index + 1) % 200, 1] as [number, number]]),
      200,
      { directed: true },
    );
    const tree = treeFromArrays(
      Array.from({ length: 127 }, (_, index) => index),
      Array.from({ length: 127 }, (_, index) => (index * 2 + 1 < 127 ? index * 2 + 1 : -1)),
      Array.from({ length: 127 }, (_, index) => (index * 2 + 2 < 127 ? index * 2 + 2 : -1)),
      127,
      0,
    );
    const graphRuns: number[] = [];
    const treeRuns: number[] = [];
    for (let index = 0; index < 5; index += 1) {
      const graphStart = performance.now();
      graphScene(graph);
      graphRuns.push(performance.now() - graphStart);
      const treeStart = performance.now();
      treeScene(tree);
      treeRuns.push(performance.now() - treeStart);
    }
    console.log(
      JSON.stringify({
        loop: { ...stats(loopRuns), snapshots: loopSnapshots, coldMs: Math.round(loopRuns[0]), warmMs: stats(loopRuns.slice(1).length ? loopRuns.slice(1) : loopRuns).median },
        container: { ...stats(containerRuns), children: containerChildren, coldMs: Math.round(containerRuns[0]), warmMs: stats(containerRuns.slice(1).length ? containerRuns.slice(1) : containerRuns).median },
        graph: stats(graphRuns),
        tree: stats(treeRuns),
      }),
    );
    expect(loopSnapshots).toBeGreaterThan(0);
    expect(containerChildren).toBe(1000);
  }, 180_000);
});
