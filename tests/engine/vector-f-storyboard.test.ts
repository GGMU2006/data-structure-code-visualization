import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { activeStoryBeatIndex, buildStoryBeats } from '@/viz/storyboard';

const PREAMBLE = `#include <iostream>
#include <vector>
using namespace std;
`;

function run(source: string, stdin = ''): ReturnType<typeof runC> {
  return runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source: `${PREAMBLE}${source}` }],
    entry: 'main.cpp',
    language: 'cpp',
    stdin,
    limits: { maxTraceSteps: 12000, maxExecSteps: 300000, timeMs: 10000 },
  });
}

function inversionTrace(numbers: number[]) {
  const source = `int A[64], tmp[64]; int ans=0;
void mergeSort(int l,int r){
 if(l>=r)return; int m=(l+r)/2; mergeSort(l,m); mergeSort(m+1,r);
 // @note 合并前先观察左右两段
 int i=l,j=m+1,k=l;
 // @note 双指针比较，右段先出就累加逆序对
 while(i<=m&&j<=r){
  if(A[i]<=A[j]) tmp[k++]=A[i++];
  else { tmp[k++]=A[j++]; ans+=m-i+1; }
 }
 // @note 搬运剩余段
 while(i<=m) tmp[k++]=A[i++];
 while(j<=r) tmp[k++]=A[j++];
 // @note 写回原数组
 for(int p=l;p<=r;p++) A[p]=tmp[p];
}
int main(){ int n; cin>>n; for(int i=0;i<n;i++) cin>>A[i]; mergeSort(0,n-1); cout<<ans; }`;
  return run(source, `${numbers.length}\n${numbers.join(' ')}\n`);
}

describe('F01/F02 教学分镜', () => {
  it('默认逆序对输入保留全部 16 次讲解切换', () => {
    const trace = inversionTrace([3, 2, 1, 5, 4]);
    expect(trace.error, trace.error?.message).toBeUndefined();
    const beats = buildStoryBeats(trace);
    expect(beats).toHaveLength(16);
    expect(beats[beats.length - 1].raw).toBeGreaterThan(beats[9].raw);
    expect(beats[beats.length - 1].note).toContain('写回');
  });

  it('较长输入不截断尾部讲解，阶段高亮覆盖区间', () => {
    const trace = inversionTrace([8, 7, 6, 5, 4, 3, 2, 1]);
    const beats = buildStoryBeats(trace);
    expect(beats.length).toBeGreaterThan(16);
    expect(activeStoryBeatIndex(beats, -1)).toBe(-1);
    expect(activeStoryBeatIndex(beats, beats[0].raw)).toBe(0);
    for (let index = 0; index < beats.length - 1; index += 1) {
      expect(activeStoryBeatIndex(beats, beats[index].raw)).toBe(index);
      expect(activeStoryBeatIndex(beats, beats[index + 1].raw - 1)).toBe(index);
      expect(activeStoryBeatIndex(beats, beats[index + 1].raw)).toBe(index + 1);
    }
    const last = beats[beats.length - 1];
    expect(activeStoryBeatIndex(beats, last.raw)).toBe(beats.length - 1);
    expect(activeStoryBeatIndex(beats, trace.steps.length - 1)).toBe(beats.length - 1);
  });
});
