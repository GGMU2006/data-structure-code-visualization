import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { runC } from '../../engine/cinterp';
import { G0_PROBES } from '../oj-compat/probes';

const root = process.cwd();
const outDir = path.join(root, 'docs', 's3-06');
const workDir = path.join(root, '..', '_codeverse-evidence-tmp', 's3-06-gpp');

type Category = '可动画' | '可执行但不可读' | '仅真实编译运行' | '明确拒绝' | '错误结果' | '环境未测';

interface SampleResult {
  id: string;
  source: 'user-A' | 'user-B' | 'user-C' | 'modern';
  category: Category;
  steps: number;
  error?: string;
  output?: string;
  gppCompiled?: boolean;
  note?: string;
}

const extractUserSamples = (): Array<{ id: string; code: string }> => {
  const file = path.join(root, '..', 'CODEVERSE_1_4_OJ_BASELINE_2026-12-04.txt');
  if (!fs.existsSync(file)) return [];
  const text = fs.readFileSync(file, 'utf8');
  const out: Array<{ id: string; code: string }> = [];
  const re = /样例 ([ABC])：[^\r\n]*\r?\n([\s\S]*?)源码：\r?\n([\s\S]*?)(?=\r?\n样例 |\r?\n\s*$)/g;
  for (const match of text.matchAll(re)) {
    out.push({ id: `user-${match[1]}`, code: match[3].trim() });
  }
  return out;
};

const gppCheck = (source: string, stdin: string): { compiled: boolean; output?: string; error?: string } => {
  fs.mkdirSync(workDir, { recursive: true });
  const src = path.join(workDir, 'main.cpp');
  const exe = path.join(workDir, `s3-06-${Date.now()}.exe`);
  fs.writeFileSync(src, source);
  const compile = spawnSync('C:\\mingw64\\bin\\g++.exe', ['-std=c++17', '-O0', '-o', exe, src], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 60000,
  });
  if (compile.status !== 0) return { compiled: false, error: (compile.stderr ?? '').slice(0, 300) };
  const run = spawnSync(exe, [], { input: stdin, encoding: 'utf8', windowsHide: true, timeout: 30000 });
  fs.rmSync(exe, { force: true });
  return { compiled: true, output: `${run.stdout ?? ''}`.slice(0, 400) };
};

const classify = (id: string, source: SampleResult['source'], code: string, stdin: string, expected?: string): SampleResult => {
  const trace = runC({ files: [{ id: 'main.cpp', path: 'main.cpp', source: code }], stdin, limits: {} });
  const error = trace.error?.message ?? '';
  const traceOutput = `${trace.output ?? ''}`.trim();
  if (error) {
    const rejected = /不支持|超出|暂不|无法|仅支持/.test(error);
    const gpp = gppCheck(code, stdin);
    return {
      id,
      source,
      category: gpp.compiled ? '仅真实编译运行' : rejected ? '明确拒绝' : '环境未测',
      steps: trace.steps.length,
      error,
      output: gpp.output,
      gppCompiled: gpp.compiled,
      note: gpp.compiled ? '动画拒绝；真实 g++ 可编译运行（只输出）' : '真实 g++ 也失败或不可用',
    };
  }
  if (trace.steps.length > 0) {
    const mismatch = expected !== undefined && expected.trim() !== '' && traceOutput !== expected.trim();
    return {
      id,
      source,
      category: mismatch ? '错误结果' : '可动画',
      steps: trace.steps.length,
      output: traceOutput.slice(0, 300),
      note: '可动画；可读性未由真人用户验证',
    };
  }
  return { id, source, category: '环境未测', steps: 0, note: '无轨迹也无错误' };
};

describe('S3-06 外部 OJ 固定样本分类', () => {
  it('记录用户三份 + 12 个 modern probes 的分类', () => {
    fs.mkdirSync(outDir, { recursive: true });
    const results: SampleResult[] = [];
    for (const sample of extractUserSamples()) results.push(classify(sample.id, sample.id as SampleResult['source'], sample.code, ''));
    for (const probe of G0_PROBES.filter((item) => item.sourceKind === 'modern')) {
      const source = probe.files[probe.entry] ?? Object.values(probe.files)[0] ?? '';
      results.push(classify(probe.id, 'modern', source, probe.stdin, probe.expectedOutput));
    }
    const counts: Record<string, number> = {};
    for (const item of results) counts[item.category] = (counts[item.category] ?? 0) + 1;
    fs.writeFileSync(path.join(outDir, 'oj-coverage.json'), JSON.stringify({ results, counts, note: '可动画≠可读；可读性需 S3-05 真人任务（已豁免）' }, null, 2));
    console.log('OJ_COVERAGE', JSON.stringify(counts));
    expect(results.length).toBeGreaterThan(0);
  });
});
