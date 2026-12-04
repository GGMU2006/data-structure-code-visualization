/** G0 原型：为常见函数式/class Solution 入口生成独立驱动，不修改用户算法主体。 */

export type DriverParamType = 'int' | 'long long' | 'string' | 'vector<int>' | 'vector<vector<int>>';

export interface DriverParam {
  type: DriverParamType;
  name: string;
}

export interface FunctionDriverSpec {
  source: string;
  className?: string;
  method: string;
  params: DriverParam[];
  returnType?: string;
}

export interface FunctionDriverResult {
  source: string;
  mainName: 'main';
  warnings: string[];
}

export function buildFunctionDriver(spec: FunctionDriverSpec): FunctionDriverResult {
  const className = spec.className ?? 'Solution';
  const args: string[] = [];
  const declarations: string[] = [];
  const warnings: string[] = [];
  for (const param of spec.params) {
    if (param.type === 'int' || param.type === 'long long') {
      declarations.push(`    ${param.type} ${param.name}; cin >> ${param.name};`);
    } else if (param.type === 'string') {
      declarations.push(`    string ${param.name}; cin >> ${param.name};`);
    } else if (param.type === 'vector<int>') {
      declarations.push(`    int ${param.name}_n; cin >> ${param.name}_n; vector<int> ${param.name}(${param.name}_n);`);
      declarations.push(`    for (int i = 0; i < ${param.name}_n; i++) cin >> ${param.name}[i];`);
    } else {
      declarations.push(`    int ${param.name}_n, ${param.name}_m; cin >> ${param.name}_n >> ${param.name}_m;`);
      declarations.push(`    vector<vector<int>> ${param.name}(${param.name}_n, vector<int>(${param.name}_m));`);
      declarations.push(`    for (int i = 0; i < ${param.name}_n; i++) for (int j = 0; j < ${param.name}_m; j++) cin >> ${param.name}[i][j];`);
    }
    args.push(param.name);
  }
  const source = spec.source.includes('int main(')
    ? spec.source
    : `#include <bits/stdc++.h>
using namespace std;
${spec.source}

int main() {
${declarations.join('\n')}
    ${className} solver;
    auto answer = solver.${spec.method}(${args.join(', ')});
    cout << answer;
    return 0;
}`;
  if (spec.source.includes('int main(')) warnings.push('用户源码已包含 main，驱动未生成');
  return { source, mainName: 'main', warnings };
}
