import { useState } from 'react';
import type { ProblemSolution } from '@content/problems/types';
import { copyText } from '@/utils/clipboard';
import { ProblemCodeAnimation } from './ProblemCodeAnimation';

function describeLine(line: string): { text: string; key: boolean } {
  const trimmed = line.trim();
  if (!trimmed) return { text: '空行：分隔逻辑，便于阅读。', key: false };
  if (trimmed.startsWith('#include')) return { text: '引入头文件：提供输入输出、字符串、数学或容器等声明。', key: true };
  if (trimmed.startsWith('using namespace')) return { text: '展开标准命名空间，后面可以直接写 cin/cout/vector。', key: false };
  if (/^(int|long long|double|float|char|bool|string|vector|set|map|queue|stack|struct|class)\b/.test(trimmed)) {
    return { text: '定义变量/数组/容器：先想清楚类型、容量和初值，数组容量要覆盖题目上限。', key: true };
  }
  if (/\bmain\s*\(/.test(trimmed)) return { text: '程序入口：评测从 main 开始执行，函数题则按题面只提交函数。', key: true };
  if (/^(for|while)\s*\(/.test(trimmed)) return { text: '循环：重点检查初始值、终止条件和每轮更新，防止多一次/少一次或死循环。', key: true };
  if (/^(if|else if|else)\b/.test(trimmed)) return { text: '分支：把题目的一种情况写成一个条件；边界值要单独测。', key: true };
  if (/\b(cin|scanf)\b/.test(trimmed)) return { text: '读入：严格按题面的输入顺序和类型读取；多组数据要循环到 EOF。', key: true };
  if (/\b(cout|printf|puts)\b/.test(trimmed)) return { text: '输出：按题面要求控制空格、换行、大小写和小数位数，不要输出提示语。', key: true };
  if (/\breturn\b/.test(trimmed)) return { text: '返回/结束：函数返回结果，main 返回 0 表示正常结束。', key: true };
  if (/^(void|int|long long|double|bool|string)\s+\w+\s*\(/.test(trimmed)) return { text: '函数定义：把一段可复用逻辑封装起来，注意参数类型和返回值。', key: true };
  if (/^(sort|reverse|unique|lower_bound|upper_bound|max|min|abs|sqrt|log|pow)\s*\(/.test(trimmed)) {
    return { text: '调用标准库：确认参数范围、比较器和返回值语义，不要手写等价但易错的操作。', key: true };
  }
  return { text: '执行语句：按当前变量和分支完成一次计算/赋值；对照样例手推这一步。', key: false };
}

export function ProblemSolutionView({
  solution,
  onOpenAnimation,
  animationLabel = '看对应知识点动画',
  sampleInput = '',
}: {
  solution: ProblemSolution;
  onOpenAnimation?: () => void;
  animationLabel?: string;
  sampleInput?: string;
}) {
  const lines = solution.code.replace(/\r\n/g, '\n').split('\n');
  const notes = lines
    .map((line, index) => ({ line: index + 1, code: line, ...describeLine(line) }))
    .filter((item) => item.code.trim().length > 0);
  const [copied, setCopied] = useState(false);
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);

  const copyCode = async () => {
    const ok = await copyText(solution.code);
    setCopied(ok);
    setCopyFailed(!ok);
    window.setTimeout(() => {
      setCopied(false);
      setCopyFailed(false);
    }, 1800);
  };

  const selectLine = (line: number) => {
    setSelectedLine((current) => (current === line ? null : line));
  };

  return (
    <div className="problem-solution">
      <div className="problem-solution__head">
        <strong>参考代码（C++17）</strong>
        <span className="dim">共 {lines.length} 行 · 点击行号看讲解 · 重难点标黄</span>
        <div className="problem-solution__actions">
          <ProblemCodeAnimation solution={solution} sampleInput={sampleInput} />
          {onOpenAnimation && (
            <button type="button" className="mini-btn" onClick={onOpenAnimation}>
              {animationLabel} →
            </button>
          )}
          <button type="button" className="mini-btn" onClick={() => void copyCode()}>
            {copied ? '已复制' : copyFailed ? '复制失败' : '复制代码'}
          </button>
        </div>
      </div>
      <div className="problem-solution__code" role="region" aria-label="参考代码">
        {lines.map((line, index) => {
          const lineNo = index + 1;
          const key = notes.some((note) => note.line === lineNo && note.key);
          const selected = selectedLine === lineNo;
          return (
            <button
              key={index}
              type="button"
              className={`problem-solution__line${key ? ' is-key' : ''}${selected ? ' is-selected' : ''}`}
              onClick={() => selectLine(lineNo)}
              aria-pressed={selected}
              title="点击查看这一行的讲解"
            >
              <span className="problem-solution__num">{lineNo}</span>
              <code>{line || ' '}</code>
            </button>
          );
        })}
      </div>
      <details className="problem-solution__notes" open>
        <summary>
          逐行讲解（按上面行号）
          {selectedLine !== null && <span className="problem-solution__selected">当前 L{selectedLine}</span>}
        </summary>
        <ol>
          {notes.map((note) => (
            <li
              key={note.line}
              className={`${note.key ? 'is-key' : ''}${selectedLine === note.line ? ' is-selected' : ''}`.trim() || undefined}
            >
              <span className="mono">L{note.line}</span>
              <code>{note.code.trim()}</code>
              <p>{note.text}</p>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
