import { describe, expect, it } from 'vitest';
import { lintC, runC } from '@engine/cinterp';
import { classifyCppEntry } from '@shared/vectorEntry';
import { analyzeCppProject } from '@/editor/cppSupport';

const PREAMBLE = `#include <vector>
using namespace std;
`;

function filesOf(entries: Record<string, string>): Array<{ id: string; path: string; source: string }> {
  return Object.entries(entries).map(([path, source]) => ({ id: path, path, source }));
}

function one(source: string) {
  return filesOf({ 'main.cpp': `${PREAMBLE}${source}` });
}

function run(source: string) {
  return runC({ files: one(source), entry: 'main.cpp', language: 'cpp' });
}

function lint(source: string) {
  return lintC({ files: one(source), entry: 'main.cpp', language: 'cpp' });
}

describe('vector 执行入口结构化分类', () => {
  it('受支持 vector 走 vector 入口，注释/字符串/头文件不改变路径', () => {
    const vectorUse = `int main(){ // map<int,int> in comment
      vector<int> a(2,1);
      cout << "string vector<int> map" << a[0];
    }`;
    const files = one(vectorUse);
    expect(classifyCppEntry(files, 'main.cpp').kind).toBe('vector');
    expect(run(vectorUse).error, run(vectorUse).error?.message).toBeUndefined();

    const includeOnly = `#include <string>
int main(){ vector<int> a(1,7); cout<<a[0]; }`;
    expect(classifyCppEntry(one(includeOnly), 'main.cpp').kind).toBe('vector');
    expect(run(includeOnly).output).toBe('7');
  });

  it('只有注释/字符串里的 vector 不触发 vector 入口', () => {
    const source = `${PREAMBLE}int main(){ // vector<int> fake;
      cout << "map<int,int> vector<int>";
    }`;
    expect(classifyCppEntry(one(source), 'main.cpp').kind).toBe('legacy');
    expect(run(source).error, run(source).error?.message).toBeUndefined();
    expect(run(source).output).toBe('map<int,int> vector<int>');

    const sameIdentifier = `${PREAMBLE}int main(){ int vector=1; cout<<vector; }`;
    expect(classifyCppEntry(one(sameIdentifier), 'main.cpp').kind).toBe('legacy');
    expect(run(sameIdentifier).error).toBeDefined();
  });

  it('参与执行的 #include 文件才影响分类；未参与文件不影响', () => {
    const included = filesOf({
      'main.cpp': '#include "values.h"\nint main(){ cout << g[0]; }',
      'values.h': '#include <vector>\nusing namespace std;\nvector<int> g(1, 42);',
      'unused.cpp': '#include <vector>\nusing namespace std;\nvector<int> unused(1, 7);',
    });
    expect(classifyCppEntry(included, 'main.cpp').kind).toBe('vector');
    expect(classifyCppEntry(included, 'main.cpp').participatingFiles.sort()).toEqual(['main.cpp', 'values.h']);
    expect(runC({ files: included, entry: 'main.cpp', language: 'cpp' }).output).toBe('42');

    const unused = filesOf({
      'main.cpp': '#include <iostream>\nusing namespace std;\nint main(){ cout << "ok"; }',
      'unused.cpp': '#include <vector>\nusing namespace std;\nvector<int> unused(1, 7);',
    });
    expect(classifyCppEntry(unused, 'main.cpp').kind).toBe('legacy');
    expect(runC({ files: unused, entry: 'main.cpp', language: 'cpp' }).output).toBe('ok');
  });

  it('受支持 vector 与旧 STL/string 混合时明确拒绝，不猜测执行', () => {
    for (const source of [
      `${PREAMBLE}int main(){ vector<int> a(1,7); string s="x"; cout<<a[0]<<s; }`,
      `${PREAMBLE}int main(){ vector<int> a(1,7); map<int,int> m; m[0]=1; cout<<a[0]; }`,
      `${PREAMBLE}class X {}; int main(){ vector<int> a(1,7); }`,
    ]) {
      const trace = run(source);
      expect(trace.error?.message).toContain('混合');
      const diagnostic = lint(source);
      expect(diagnostic[0]?.message).toContain('混合');
    }
  });

  it('旧 STL/旧 vector 元素类型仍走旧兼容路径', () => {
    const legacyVector = `${PREAMBLE}int main(){ vector<string> a; a.push_back("x"); cout<<a[0]; }`;
    expect(classifyCppEntry(one(legacyVector), 'main.cpp').kind).toBe('legacy');
    expect((run(legacyVector).output ?? '').trim()).toBe('x');

    const priorityQueue = `${PREAMBLE}int main(){ priority_queue<int, vector<int>, greater<int>> q; q.push(2); q.push(1); cout<<q.top(); }`;
    expect(classifyCppEntry(one(priorityQueue), 'main.cpp').kind).toBe('legacy');
    expect(run(priorityQueue).output).toBe('1');
    const pqCapability = analyzeCppProject(one(priorityQueue), 'main.cpp');
    expect(pqCapability.entryKind).toBe('legacy');
    expect(pqCapability.mode).toBe('animate');
  });

  it('新 vector 入口的解析/类型/运行期错误不回退旧转换', () => {
    const parseError = run('int main(){ vector<int> a; a[0] = ; }');
    expect(parseError.error?.message.length).toBeGreaterThan(0);
    expect(lint('int main(){ vector<int> a; a[0] = ; }')[0]?.message).toBe(parseError.error?.message);

    const typeError = run('int main(){ vector<int> a; int x=a; }');
    expect(typeError.error).toBeDefined();

    const runtimeError = run('int main(){ vector<int> a; a.pop_back(); }');
    expect(runtimeError.error?.message).toContain('pop_back');

    const insertError = run('int main(){ vector<int> a{1}; a.insert(a.begin(),2); }');
    expect(insertError.error?.message).toContain('insert');

    const overload = run('void f(int x){} void f(vector<int> a){} int main(){ f(1); }');
    expect(overload.error?.message).toContain('重载');

    const mixedVectorTypes = run('int main(){ vector<int> a{1}; vector<long long> b{2}; }');
    expect(mixedVectorTypes.error?.message).toContain('混合');
  });

  it('E01 普通 map/string/queue 标识符不触发 mixed', () => {
    const source = `${PREAMBLE}int main(){ vector<int> a(1,7); int map=1; int string=2; int queue=3; cout<<a[0]<<map<<string<<queue; }`;
    expect(classifyCppEntry(one(source), 'main.cpp').kind).toBe('vector');
    const trace = run(source);
    expect(trace.error, trace.error?.message).toBeUndefined();
    expect(trace.output).toBe('7123');
  });

  it('E02 std::vector<std::vector<int>> 识别为受支持二维 vector', () => {
    const source = `int main(){ std::vector<std::vector<int>> a(2, std::vector<int>(3,0)); a[0][1]=7; cout<<a[0][1]; }`;
    const files = one(source);
    const classification = classifyCppEntry(files, 'main.cpp');
    expect(classification.kind).toBe('vector');
    expect(classification.vectorTypes.some((type) => type.includes('std::vector<std::vector<int>>'))).toBe(true);
    expect(run(source).output).toBe('7');
  });

  it('E03 块注释里的 #include 不引入参与文件', () => {
    const files = filesOf({
      'main.cpp': `/*\n#include "unused.h"\n*/\n#include <vector>\nusing namespace std;\nint main(){ vector<int> a(1,7); cout<<a[0]; }`,
      'unused.h': 'class Unused {};',
    });
    const classification = classifyCppEntry(files, 'main.cpp');
    expect(classification.participatingFiles).toEqual(['main.cpp']);
    expect(classification.kind).toBe('vector');
    expect(runC({ files, entry: 'main.cpp', language: 'cpp' }).output).toBe('7');
  });

  it('无法静态确定的 include/条件编译标记 limitations', () => {
    const conditional = filesOf({
      'main.cpp': `#if 0\n#include "unused.h"\n#endif\n#include <vector>\nusing namespace std;\nint main(){ vector<int> a(1,7); }`,
      'unused.h': 'class Unused {};',
    });
    const conditionalClass = classifyCppEntry(conditional, 'main.cpp');
    expect(conditionalClass.limitations.join(' ')).toContain('条件编译');
    expect(analyzeCppProject(conditional, 'main.cpp').limitations?.join(' ')).toContain('条件编译');

    const missing = filesOf({
      'main.cpp': '#include "missing.h"\n#include <vector>\nusing namespace std;\nint main(){ vector<int> a(1,7); }',
    });
    expect(classifyCppEntry(missing, 'main.cpp').limitations.join(' ')).toContain('未解析');
  });

  it('能力分析使用项目文件并与引擎一致', () => {
    const vectorFiles = one('int main(){ vector<int> a(1,7); }');
    const vectorCapability = analyzeCppProject(vectorFiles, 'main.cpp');
    expect(vectorCapability.entryKind).toBe('vector');
    expect(vectorCapability.mode).toBe('animate');

    const mixedFiles = one('int main(){ vector<int> a(1,7); string s; }');
    expect(classifyCppEntry(mixedFiles, 'main.cpp').kind).toBe('mixed');
    const mixedCapability = analyzeCppProject(mixedFiles, 'main.cpp');
    expect(mixedCapability.entryKind).toBe('mixed');
    expect(mixedCapability.mode).toBe('real');

    const included = filesOf({
      'main.cpp': '#include "values.h"\nint main(){ cout << g[0]; }',
      'values.h': '#include <vector>\nusing namespace std;\nvector<int> g(1, 9);',
    });
    expect(analyzeCppProject(included, 'main.cpp').entryKind).toBe('vector');

    const commentOnly = one('int main(){ // vector<int> fake\n cout << "ok"; }');
    expect(analyzeCppProject(commentOnly, 'main.cpp').mode).toBe('animate');
  });
});
