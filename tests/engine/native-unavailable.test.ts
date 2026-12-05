import { describe, expect, it } from 'vitest';
import { hasNativeTool } from '../helpers/native-tools';
import { probeNative } from '@engine/native/gdb';


describe.skipIf(!(hasNativeTool('g++') && hasNativeTool('gdb')))('G0 不可读容器标记', () => {
  it('vector 声明行标记 unavailable，构造后标记 1000 个可读元素', () => {
    const source = `#include <bits/stdc++.h>
using namespace std;
int main(){
    vector<int> a(1000,1);
    int s=0;
    for(int x:a) s+=x;
    cout<<s;
}`;
    const result = probeNative(source, { maxSnapshots: 40, maxChildren: 1001 });
    const all = result.snapshots.flatMap((snapshot) => snapshot.locals).filter((local) => local.name === 'a');
    expect(all.some((local) => local.value.kind === 'unavailable')).toBe(true);
    const readable = all.find(
      (local) =>
        local.value.kind === 'pretty' &&
        local.value.children?.length === 1000 &&
        local.value.truncatedChildren === false,
    );
    expect(readable).toBeDefined();
    expect(readable?.value.children?.every((child) => child.value.kind === 'scalar')).toBe(true);
  }, 30_000);
});
