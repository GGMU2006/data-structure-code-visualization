import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { inferPanels } from '@/viz/inferPanels';

function panels(source: string) {
  const trace = runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    language: 'cpp',
    limits: { maxTraceSteps: 2000, maxExecSteps: 100000, timeMs: 8000 },
  });
  return inferPanels(trace);
}

describe('S1 面板逻辑类型识别', () => {
  it('普通 char[][] 保持矩阵，vector<string> 识别为字符串视图', () => {
    const charMatrix = panels(`#include <iostream>
using namespace std;
int main(){char a[2][2]={{'a','b'},{'c','d'}};cout<<a[1][1];}`);
    expect(charMatrix.find((panel) => panel.id === 'a')?.kind).toBe('matrix');

    const stringVector = panels(`#include <iostream>
#include <vector>
#include <string>
using namespace std;
int main(){vector<string> a;a.push_back("x");cout<<a[0];}`);
    expect(stringVector.find((panel) => panel.id === 'a')?.kind).toBe('strings');
  });
});
