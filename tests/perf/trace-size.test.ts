import { describe, expect, it } from 'vitest';
import { runC } from '../../engine/cinterp';

const programs: Array<[string, string]> = [
  [
    'light-12steps',
    '#include <iostream>\nusing namespace std;\nint main(){ int a[3] = {1, 2, 3}; int s = 0; for (int i = 0; i < 3; i++) s += a[i]; cout << s << endl; return 0; }',
  ],
  [
    'matrix20x20-844steps',
    '#include <iostream>\nusing namespace std;\nint a[20][20];\nint main(){ for (int i = 0; i < 20; i++) for (int j = 0; j < 20; j++) a[i][j] = i * 20 + j; cout << a[19][19] << endl; return 0; }',
  ],
  [
    'tree31-315steps',
    '#include <iostream>\nusing namespace std;\nstruct Node { int val; Node* left; Node* right; };\nint main(){ Node* nodes[31]; for (int i = 0; i < 31; i++) { nodes[i] = new Node(); nodes[i]->val = i; nodes[i]->left = nullptr; nodes[i]->right = nullptr; } for (int i = 0; i < 31; i++) { if (2 * i + 1 < 31) nodes[i]->left = nodes[2 * i + 1]; if (2 * i + 2 < 31) nodes[i]->right = nodes[2 * i + 2]; } cout << nodes[30]->val << endl; return 0; }',
  ],
  [
    'vector1000-truncated',
    '#include <iostream>\n#include <vector>\nusing namespace std;\nint main(){ vector<int> v; for (int i = 0; i < 1000; i++) v.push_back(i); int sum = 0; for (int i = 0; i < 1000; i++) sum += v[i]; cout << sum << endl; return 0; }',
  ],
  [
    'loop-6000-truncated',
    '#include <iostream>\nusing namespace std;\nint main(){ int s = 0; for (int i = 0; i < 6000; i++) { s += i; } cout << s << endl; return 0; }',
  ],
];

describe('S3-04 trace JSON 体积（引擎级）', () => {
  it('记录每个程序的 trace 字节数与截断状态', () => {
    for (const [name, source] of programs) {
      const trace = runC({ files: [{ id: 'main.c', path: 'main.c', source }], stdin: '', limits: {} });
      const bytes = JSON.stringify(trace).length;
      console.log(
        `TRACE_SIZE ${name} steps=${trace.steps.length} bytes=${bytes} truncated=${trace.meta.truncated === true} completed=${trace.meta.completed === true} outputTruncated=${trace.meta.outputTruncated === true}`,
      );
      expect(bytes).toBeGreaterThan(0);
    }
  });
});
