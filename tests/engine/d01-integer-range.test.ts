import { describe, expect, it } from 'vitest';
import { runC } from '@engine/cinterp';

function run(source: string, stdin = '') {
  return runC({
    files: [{ id: 'main.cpp', path: 'main.cpp', source }],
    entry: 'main.cpp',
    stdin,
    language: 'cpp',
    limits: { maxTraceSteps: 5000, maxExecSteps: 100000, timeMs: 5000 },
  });
}

describe('D01 所有整数输入入口统一精确范围', () => {
  it('cin 拒绝 2^53+1，但接受 2^53 边界', () => {
    const rejected = run('int main(){ long long x; cin >> x; cout << x; }', '9007199254740993');
    expect(rejected.error?.message).toContain('2^53');
    expect(rejected.meta.completed).toBe(false);
    const accepted = run('int main(){ long long x; cin >> x; cout << x; }', '9007199254740992');
    expect(accepted.error).toBeUndefined();
    expect(accepted.output).toBe('9007199254740992');
  });

  it('scanf 的 lld/llu/llx 与 i 格式同样拒绝超范围', () => {
    const cases: Array<[string, string, string]> = [
      ['%lld', '123456789012345678', '10'],
      ['%lld', '9007199254740993', '10'],
      ['%llu', '9007199254740993', '10'],
      ['%llx', '20000000000001', '16'],
      ['%i', '0x20000000000001', '16'],
    ];
    for (const [format, input] of cases) {
      const trace = run(`int main(){ long long x; scanf("${format}",&x); cout << x; }`, input);
      expect(trace.error?.message, `${format} ${input}`).toContain('2^53');
      expect(trace.meta.completed, `${format} ${input}`).toBe(false);
    }
    const boundary = run('int main(){ long long x; scanf("%lld",&x); cout << x; }', '9007199254740992');
    expect(boundary.error).toBeUndefined();
    expect(boundary.output).toBe('9007199254740992');
  });

  it('位移、转换和 atoi 不绕过范围校验', () => {
    const shifted = run('int main(){ unsigned long long x=1; x=x<<63; cout << x; }');
    expect(shifted.error).toBeUndefined();
    expect(shifted.output).toBe('9223372036854775808');
    expect(run('int main(){ unsigned long long x=1; x=x<<64; cout << x; }').error?.message).toContain('移位位数');
    expect(run('int main(){ long long x=(long long)1e20; cout << x; }').error?.message).toContain('2^53');
    expect(run('#include <cstdlib>\nint main(){ cout << atoi("9007199254740993"); }').error?.message).toContain('2^53');
    expect(run('int main(){ long long x=9007199254740992; x=x+1; cout << x; }').error?.message).toContain('2^53');
  });

  it('边界内的加减乘仍精确', () => {
    const trace = run('int main(){ long long x=9007199254740991; cout << (x+0); }');
    expect(trace.error).toBeUndefined();
    expect(trace.output).toBe('9007199254740991');
    const twoPower = run('int main(){ unsigned long long x=1ULL<<63; cout << x; }');
    expect(twoPower.error).toBeUndefined();
    expect(twoPower.output).toBe('9223372036854775808');
  });
});
