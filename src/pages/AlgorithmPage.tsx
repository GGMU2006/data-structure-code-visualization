import { useRouter } from '@/app/router';
import { getAlgorithm } from '@content/catalog/registry';
import { CATEGORY_MAP } from '@content/catalog/categories';
import { PROBLEM_MAP } from '@content/problems/index';
import { PLATFORM_NAMES } from '@content/problems/types';
import { Chip, EmptyState, NeonButton, Panel } from '@/components/ui';

export function AlgorithmPage({ id }: { id: string }) {
  const { navigate } = useRouter();
  const meta = getAlgorithm(id);

  if (!meta) {
    return (
      <div className="page">
        <EmptyState
          title="这个算法还没有就绪"
          description="内容仍在注入中，或者链接已经失效。"
          action={<NeonButton onClick={() => navigate({ name: 'catalog' })}>返回算法库</NeonButton>}
        />
      </div>
    );
  }

  const category = CATEGORY_MAP.get(meta.category);
  const source = meta.files[meta.entry] ?? '';
  const problems = meta.oj.map((problemId) => PROBLEM_MAP.get(problemId)).filter(Boolean);

  return (
    <div className="page page--algorithm">
      <header className="algo-header">
        <div>
          <div className="kicker">
            {category?.en ?? 'ALGORITHM'} / {category?.name ?? ''}
          </div>
          <h1 className="page-title">{meta.title}</h1>
          <p className="page-desc">{meta.subtitle}</p>
          <div className="algo-header__tags">
            {meta.tags.map((tag) => (
              <Chip key={tag} tone="cyan">
                {tag}
              </Chip>
            ))}
            {meta.complexity.stable !== undefined && (
              <Chip tone={meta.complexity.stable ? 'green' : 'rose'}>
                {meta.complexity.stable ? '稳定排序' : '不稳定'}
              </Chip>
            )}
          </div>
        </div>
        <div className="algo-header__actions">
          <NeonButton variant="primary" disabled title="播放器将在 Phase 2 接入">
            播放动画
          </NeonButton>
          <NeonButton onClick={() => navigate({ name: 'catalog', category: meta.category })}>
            返回{category?.name ?? '分类'}
          </NeonButton>
        </div>
      </header>

      <div className="algo-layout">
        <Panel
          title="完整代码"
          subtitle={`${meta.entry} · 逐行注释中带有动画指令`}
          className="algo-code"
          actions={<Chip tone="slate">{Object.keys(meta.files).length} 个文件</Chip>}
        >
          <pre className="code-block">
            <code>{source || '// 源码尚未注入'}</code>
          </pre>
        </Panel>

        <div className="algo-side">
          <Panel title="动画面板" subtitle="代码行与数据结构同步播放">
            <div className="viz-placeholder">
              <span className="viz-placeholder__ring" aria-hidden />
              <strong>可视化渲染器接入中</strong>
              <p>面板类型：数组 / 矩阵 / 链表 / 树 / 图 / 调用栈</p>
            </div>
          </Panel>

          <Panel title="复杂度">
            <dl className="kv">
              <div>
                <dt>时间复杂度</dt>
                <dd>{meta.complexity.time}</dd>
              </div>
              <div>
                <dt>空间复杂度</dt>
                <dd>{meta.complexity.space}</dd>
              </div>
              <div>
                <dt>分类</dt>
                <dd>{category?.name}</dd>
              </div>
            </dl>
          </Panel>

          {problems.length > 0 && (
            <Panel title="相关 OJ 题目">
              <div className="problem-links">
                {problems.map((problem) =>
                  problem ? (
                    <button
                      key={problem.id}
                      type="button"
                      className="problem-link"
                      onClick={() => void window.codeverse?.openExternal(problem.url)}
                    >
                      <span>{problem.title}</span>
                      <span className="problem-link__meta">{PLATFORM_NAMES[problem.platform]}</span>
                    </button>
                  ) : null,
                )}
              </div>
            </Panel>
          )}
        </div>
      </div>

      {meta.sections.length > 0 && (
        <div className="algo-sections">
          {meta.sections.map((section) => (
            <Panel key={section.title} title={section.title}>
              <p className="prose">{section.body}</p>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
