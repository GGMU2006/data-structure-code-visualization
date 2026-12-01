import { useMemo, useState } from 'react';
import { useRouter } from '@/app/router';
import { PROBLEMS } from '@content/problems/index';
import { PLATFORM_NAMES, type Platform } from '@content/problems/types';
import { getAlgorithm } from '@content/catalog/registry';
import { Chip, EmptyState, NeonButton, PageHeader } from '@/components/ui';

const PLANNED_TAGS = ['动态规划', '贪心', '回溯', '进阶', '图论', '树', '排序', '查找'];
const PLATFORMS: Array<{ key: Platform | 'all'; label: string }> = [
  { key: 'all', label: '全部平台' },
  { key: 'leetcode', label: 'LeetCode' },
  { key: 'luogu', label: '洛谷' },
  { key: 'nowcoder', label: '牛客' },
];

export function ProblemsPage() {
  const { navigate } = useRouter();
  const [platform, setPlatform] = useState<Platform | 'all'>('all');
  const [tag, setTag] = useState<string>('');

  const list = useMemo(() => {
    return PROBLEMS.filter((problem) => {
      if (platform !== 'all' && problem.platform !== platform) return false;
      if (tag && !problem.tags.includes(tag)) return false;
      return true;
    });
  }, [platform, tag]);

  return (
    <div className="page">
      <PageHeader
        kicker="OJ BOARD / 题目看板"
        title="OJ 题库"
        description="每条动态规划 / 贪心 / 回溯动画都绑定一道经典原题，用题目的样例输入直接跑出动画。只保存原创摘要、样例与外链，题面版权归各平台所有。"
        actions={
          <>
            <NeonButton onClick={() => navigate({ name: 'catalog', category: 'dp' })}>动态规划动画</NeonButton>
            <NeonButton variant="quiet" onClick={() => navigate({ name: 'catalog', category: 'greedy' })}>
              贪心动画
            </NeonButton>
          </>
        }
      />

      <div className="catalog-toolbar">
        <div className="catalog-filters">
          {PLATFORMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`filter-pill${platform === item.key ? ' is-active' : ''}`}
              onClick={() => setPlatform(item.key)}
            >
              {item.label}
            </button>
          ))}
          <span className="filter-sep" />
          {PLANNED_TAGS.map((item) => (
            <button
              key={item}
              type="button"
              className={`filter-pill filter-pill--violet${tag === item ? ' is-active' : ''}`}
              onClick={() => setTag(tag === item ? '' : item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {PROBLEMS.length === 0 ? (
        <>
          <div className="notice">
            <span className="notice__icon" aria-hidden>
              ✧
            </span>
            <div>
              <strong>题库数据将在 Phase 6 注入（规划 40+ 题）</strong>
              <p>
                当前先展示题目看板的结构：平台筛选、标签筛选、题目卡片与“看动画”深链。数据就绪后，这里会按难度和专题排列。
              </p>
            </div>
          </div>
          <EmptyState
            icon="⌁"
            title="题目看板已就绪，等待题目入库"
            description="规划覆盖：爬楼梯、打家劫舍、0/1 背包、LIS、LCS、编辑距离、零钱兑换、石子合并、活动选择、分发糖果、跳跃游戏、N 皇后……"
            action={
              <div className="chip-row">
                <Chip tone="amber">动态规划 12</Chip>
                <Chip tone="amber">贪心 8</Chip>
                <Chip tone="amber">回溯 4</Chip>
                <Chip tone="amber">进阶 3</Chip>
              </div>
            }
          />
        </>
      ) : (
        <div className="problem-grid">
          {list.map((problem) => (
            <article key={problem.id} className="problem-card">
              <div className="problem-card__head">
                <span className={`platform platform--${problem.platform}`}>{PLATFORM_NAMES[problem.platform]}</span>
                <span className="mono dim">{problem.pid}</span>
              </div>
              <h3 className="problem-card__title">{problem.title}</h3>
              <p className="problem-card__summary">{problem.summary}</p>
              <div className="problem-card__tags">
                {problem.tags.map((item) => (
                  <Chip key={item} tone="slate">
                    {item}
                  </Chip>
                ))}
              </div>
              <div className="problem-card__foot">
                {problem.relatedAlgorithms.map((id) => {
                  const meta = getAlgorithm(id);
                  return meta ? (
                    <button key={id} type="button" className="link-btn" onClick={() => navigate({ name: 'algorithm', id })}>
                      {meta.title} →
                    </button>
                  ) : null;
                })}
                <button type="button" className="link-btn" onClick={() => void window.codeverse?.openExternal(problem.url)}>
                  打开原题 ↗
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
