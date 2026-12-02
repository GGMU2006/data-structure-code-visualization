import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';
import { PROBLEMS } from '@content/problems/index';
import { ECNU728_SOLUTIONS } from '@content/problems/solutions-ecnu728';
import { needsRealCompiler } from '@/editor/cppSupport';

function run(source: string, stdin = '') {
  return runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    stdin,
    language: 'cpp',
    limits: { maxTraceSteps: 10000, maxExecSteps: 400000, timeMs: 10000, maxOutputBytes: 1 << 20 },
  });
}

const prefix = `#include<bits/stdc++.h>
using namespace std;
`;

describe('v1.0.11 review C01-C07', () => {
  it('C01 sort 保留默认/自定义比较器', () => {
    const intCmp = run(`${prefix}bool cmp(int a,int b){return a>b;}
int main(){vector<int> a; a.push_back(1); a.push_back(3); a.push_back(2); sort(a.begin(),a.end(),cmp); for(int x:a) cout<<x;}`);
    expect(intCmp.error).toBeUndefined();
    expect(intCmp.output).toBe('321');

    const strDefault = run(`${prefix}int main(){vector<string> a; a.push_back("31"); a.push_back("33"); a.push_back("34"); sort(a.begin(),a.end()); for(string x:a) cout<<x<<" ";}`);
    expect(strDefault.error).toBeUndefined();
    expect(strDefault.output?.trim()).toBe('31 33 34');

    const concat = run(`${prefix}bool cmp(string&a,string&b){return a+b>b+a;}
int main(){vector<string> a; a.push_back("31"); a.push_back("33"); a.push_back("34"); sort(a.begin(),a.end(),cmp); for(string x:a) cout<<x;}`);
    expect(concat.error).toBeUndefined();
    expect(concat.output).toBe('343331');

    const problem = PROBLEMS.find((item) => item.id === 'eoj728-1062')!;
    const sample = problem.samples[0];
    const eoj = run(problem.solution!.code, sample.input);
    expect(eoj.output?.replace(/\s+/g, ' ').trim()).toContain('7 30 -15 100 0');
    expect(eoj.error?.message).toContain('2^53');
  });

  it('C02 C++ 字符字面量输出字符', () => {
    const trace = run(`${prefix}int main(){ cout << 'B' << '\\n'; }`);
    expect(trace.error).toBeUndefined();
    expect(trace.output).toBe('B\n');
    const c = runC({
      files: [{ id: 'main.c', path: 'main.c', source: `#include <stdio.h>\nint main(){ printf("%d %d", 'A'+1, (int)sizeof('A')); }` }],
      entry: 'main.c',
      language: 'c',
    });
    expect(c.error).toBeUndefined();
    expect(c.output).toBe('66 4');
  });

  it('C03 整数精确范围边界与超范围拒绝', () => {
    const limit = 2 ** 53;
    expect(run('int main(){ long long x = 9007199254740991; return 0; }').error).toBeUndefined();
    expect(run('int main(){ long long x = 9007199254740992; return 0; }').error).toBeUndefined();
    expect(run('int main(){ long long x = 9007199254740993; return 0; }').error?.message).toContain('2^53');
    expect(run('int main(){ long long x = 123456789012345678; return 0; }').error?.message).toContain('2^53');
    expect(run('int main(){ long long x = 9007199254740991; x = x + 2; return 0; }').error?.message).toContain('2^53');
    expect(run(`int main(){ long long x = 1; x = x << 53; return x == ${limit}; }`).error).toBeUndefined();
    const e1008 = run(ECNU728_SOLUTIONS['eoj728-1008'].code);
    expect(e1008.error?.message).toContain('2^53');
  });

  it('C04 字符串/注释中的关键字不被转换', () => {
    const trace = run(`${prefix}int main(){ cout << "string"; /* vector<int> */ return 0; }`);
    expect(trace.error).toBeUndefined();
    expect(trace.output).toBe('string');
  });

  it('C05 string 复制与 range-for 引用语义', () => {
    const copy = run(`${prefix}int main(){ string a; cin>>a; string b=a; b[0]='z'; cout<<a<<" "<<b; }`, 'ab');
    expect(copy.error).toBeUndefined();
    expect(copy.output).toBe('ab zb');

    const ref = run(`${prefix}int main(){ vector<int> v; v.push_back(1); v.push_back(2); for(int &x:v){ x+=10; } for(int x:v) cout<<x<<" "; }`);
    expect(ref.error).toBeUndefined();
    expect(ref.output).toBe('11 12 ');

    expect(needsRealCompiler('void f(string s){ s[0] = 1; }')).toBe(true);
  });

  it('C06 删除/缩写后重新插入按默认值初始化', () => {
    const map = run(`${prefix}int main(){ map<int,int> m; m[1]=7; m.erase(1); cout<<m[2]; }`);
    expect(map.error).toBeUndefined();
    expect(map.output).toBe('0');

    const vec = run(`${prefix}int main(){ vector<int> v(2); v[1]=4; v.resize(1); v.resize(2); cout<<v[1]; }`);
    expect(vec.error).toBeUndefined();
    expect(vec.output).toBe('0');
  });

  it('C07 字符串槽超长在写入前拒绝', () => {
    const key = 'a'.repeat(64);
    const trace = run(`${prefix}int main(){ map<string,int> m; string k="${key}"; m[k]=1; m["b"]=2; cout<<m.count(k); }`);
    expect(trace.error?.message).toContain('63 字节');

    const ok63 = 'a'.repeat(63);
    const ok = run(`${prefix}int main(){ map<string,int> m; string k="${ok63}"; m[k]=1; m["b"]=2; cout<<m.count(k)<<" "<<m.size(); }`);
    expect(ok.error).toBeUndefined();
    expect(ok.output).toBe('1 2');

    const over65 = 'a'.repeat(65);
    const trace65 = run(`${prefix}int main(){ map<string,int> m; string k="${over65}"; m[k]=1; }`);
    expect(trace65.error?.message).toContain('63 字节');
  });
});
