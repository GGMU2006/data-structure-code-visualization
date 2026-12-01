import { useState } from 'react';
import { Chip, EmptyState, NeonButton, Panel } from '@/components/ui';

const SAMPLE = `#include <stdio.h>
#include <stdlib.h>

typedef struct ListNode {
    int data;
    struct ListNode *next;
} ListNode;

// @panel head kind=list label=单链表 field=next
// @note 尾插法建表：每次把新结点接到表尾
ListNode *build(int a[], int n) {
    ListNode *head = NULL, *tail = NULL;
    for (int i = 0; i < n; i++) {
        ListNode *node = (ListNode *)malloc(sizeof(ListNode));
        node->data = a[i];
        node->next = NULL;
        if (head == NULL) head = tail = node;
        else { tail->next = node; tail = node; }
    }
    return head;
}
`;

const FILES = [
  { name: 'main.c', active: true, lang: 'C' },
  { name: 'list.h', active: false, lang: 'H' },
  { name: 'data.txt', active: false, lang: 'TXT' },
];

const LANGS = [
  { name: 'C', enabled: true },
  { name: 'C++', enabled: true },
  { name: 'Python', enabled: false },
  { name: 'JavaScript', enabled: false },
  { name: 'Java', enabled: false },
  { name: 'C#', enabled: false },
  { name: 'Ruby', enabled: false },
];

export function EditorPage() {
  const [lang, setLang] = useState('C');
  const lines = SAMPLE.split('\n');

  return (
    <div className="page page--editor">
      <header className="editor-topbar">
        <div className="editor-topbar__left">
          <span className="kicker">CODE → ANIMATION / 自定义代码</span>
          <span className="editor-topbar__file">未命名工程 · main.c</span>
        </div>
        <div className="editor-topbar__actions">
          <div className="seg">
            {LANGS.map((item) => (
              <button
                key={item.name}
                type="button"
                className={`seg__item${lang === item.name ? ' is-active' : ''}`}
                disabled={!item.enabled}
                title={item.enabled ? item.name : '暂不支持本地执行'}
                onClick={() => item.enabled && setLang(item.name)}
              >
                {item.name}
              </button>
            ))}
          </div>
          <NeonButton variant="primary" disabled title="引擎接入中">
            运行
          </NeonButton>
          <NeonButton disabled title="引擎接入中">
            单步
          </NeonButton>
        </div>
      </header>

      <div className="editor-layout">
        <aside className="file-pane">
          <div className="file-pane__head">
            <span>资源管理器</span>
            <span className="mono">PROJECT</span>
          </div>
          <ul className="file-list">
            {FILES.map((file) => (
              <li key={file.name} className={`file-list__item${file.active ? ' is-active' : ''}`}>
                <span className={`file-badge file-badge--${file.lang.toLowerCase()}`}>{file.lang}</span>
                {file.name}
              </li>
            ))}
          </ul>
          <div className="file-pane__foot">
            <span className="dim">新建 / 重命名 / 导入将在 Phase 5 接入</span>
          </div>
        </aside>

        <section className="editor-code">
          <div className="editor-tabs">
            <div className="editor-tab is-active">
              <span className="file-badge file-badge--c">C</span>
              main.c
            </div>
            <div className="editor-tab">list.h</div>
            <span className="editor-tabs__spacer" />
            <span className="editor-tabs__hint">Monaco 编辑器将在 Phase 2 接入</span>
          </div>
          <pre className="code-block code-block--editor">
            <code>
              {lines.map((line, index) => (
                <span key={`${index}-${line}`} className={`code-line${line.includes('@note') || line.includes('@panel') ? ' code-line--note' : ''}`}>
                  <span className="code-line__no">{String(index + 1).padStart(3, ' ')}</span>
                  <span className="code-line__text">{line || ' '}</span>
                </span>
              ))}
            </code>
          </pre>
        </section>

        <section className="editor-viz">
          <Panel title="可视化" subtitle="变量 / 堆 / 调用栈">
            <EmptyState
              icon="⟡"
              title="引擎接入中"
              description="C/C++ 子集解释器（Phase 3）与 Python 追踪器（Phase 5）完成后，这里会显示单步动画。"
              action={
                <div className="engine-tags">
                  <Chip tone="cyan">C / C++ 子集</Chip>
                  <Chip tone="violet">Python 3.12</Chip>
                  <Chip tone="slate">Java / JS / C# / Ruby 暂不支持</Chip>
                </div>
              }
            />
          </Panel>
          <Panel title="控制台">
            <pre className="console-placeholder">$ 等待运行…</pre>
          </Panel>
        </section>
      </div>
    </div>
  );
}
