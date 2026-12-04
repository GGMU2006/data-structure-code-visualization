import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { probeNative } from '@engine/native/gdb';
import { graphFromAdjList, treeFromArrays } from '@shared/semantic';
import { graphScene, treeScene } from '@shared/semanticScene';

function has(command: string): boolean {
  return spawnSync(command, ['--version'], { encoding: 'utf8', timeout: 5000 }).status === 0;
}

describe.skipIf(!(has('g++') && has('gdb')))('G0 性能测量', () => {
  it('连续停点/大容器/布局耗时', () => {
    const loop = probeNative(
      `#include <iostream>
int main(){
    long long x=0;
    for(int i=0;i<100;i++){
        x+=i;
    }
    std::cout<<x;
}`,
      { maxSnapshots: 120 },
    );
    const container = probeNative(
      `#include <bits/stdc++.h>
using namespace std;
int main(){
    vector<int> a(1000,1);
    int s=0;
    for(int x:a) s+=x;
    cout<<s;
}`,
      { maxSnapshots: 40, maxChildren: 1001 },
    );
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
    const graphStart = performance.now();
    const graphResult = graphScene(graph);
    const graphMs = performance.now() - graphStart;
    const treeStart = performance.now();
    const treeResult = treeScene(tree);
    const treeMs = performance.now() - treeStart;
    const containerVector = container.snapshots
      .flatMap((snapshot) => snapshot.locals)
      .find((local) => local.name === 'a' && (local.value.children?.length ?? 0) > 100)?.value;
    console.log(
      JSON.stringify({
        loopSnapshots: loop.snapshots.length,
        loopGdbMs: Math.round(loop.gdbMs),
        containerSteps: container.snapshots.length,
        containerChildren: containerVector?.children?.length ?? 0,
        containerGdbMs: Math.round(container.gdbMs),
        graphNodes: graphResult.nodes.length,
        graphEdges: graphResult.edges.length,
        graphLayoutMs: Math.round(graphMs),
        treeNodes: treeResult.nodes.length,
        treeLayoutMs: Math.round(treeMs),
      }),
    );
    expect(loop.snapshots.length).toBeGreaterThan(0);
    expect(container.stdout.trim()).toBe('1000');
    expect(containerVector?.children?.length).toBeGreaterThanOrEqual(1000);
    expect(graphResult.edges).toHaveLength(200);
    expect(treeResult.nodes).toHaveLength(127);
  }, 120_000);
});
