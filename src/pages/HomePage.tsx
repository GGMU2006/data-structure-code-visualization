import { useRouter } from '@/app/router';
import { CATEGORIES } from '@content/catalog/categories';
import { ALGORITHMS, countByCategory } from '@content/catalog/registry';
import { PROBLEMS } from '@content/problems/index';
import { Chip, NeonButton, Panel, StatTile } from '@/components/ui';

const FEATURES = [
  {
    icon: '⌘',
    title: '代码即动画',
    body: '每条算法都是真实可运行的 C 代码，自研解释器逐语句录制轨迹，代码行与画面严格同步。',
    tone: 'cyan' as const,
  },
  {
    icon: '◈',
    title: '完全离线',
    body: '本地执行、本地打包。无账号、无广告、无遥测，断网也能把动画看到最后一帧。',
    tone: 'violet' as const,
  },
  {
    icon: '✧',
    title: 'DP / 贪心专题',
    body: '27 条专题动画绑定 LeetCode、洛谷原题，用题目样例直接跑出表格填充与选择过程。',
    tone: 'amber' as const,
  },
  {
    icon: '⟡',
    title: '科幻工作台',
    body: '深空 / 霓虹 / 矩阵三套主题，HUD 面板、星野与指针光束，长时间学习也不刺眼。',
    tone: 'green' as const,
  },
];

export function HomePage() {
  const { navigate } = useRouter();
  const counts = countByCategory();
  const planned = CATEGORIES.reduce((sum, category) => sum + category.planned, 0);

  return (
    <div className="page page--home">
      <section className="hero">
        <div className="hero__main">
          <div className="kicker">
            <span className="dot" /> 数据结构与算法 · 可视化实验舱
          </div>
          <h1 className="hero__title">
            把代码，
            <br />
            变成<span className="glow">看得见的运行</span>。
          </h1>
          <p className="hero__desc">
            {planned} 条算法交互动画、C/C++ 与 Python 代码转动画、动态规划与贪心 OJ 专题。全部离线运行，永久免费。
          </p>
          <div className="hero__actions">
            <NeonButton variant="primary" onClick={() => navigate({ name: 'catalog' })}>
              进入算法库
            </NeonButton>
            <NeonButton onClick={() => navigate({ name: 'editor' })}>打开代码编辑器</NeonButton>
            <NeonButton variant="quiet" onClick={() => navigate({ name: 'problems' })}>
              OJ 题库
            </NeonButton>
          </div>
          <div className="stats">
            <StatTile value={planned} label="规划算法动画" tone="cyan" />
            <StatTile value={`${counts.get('dp') ?? 0}/12`} label="动态规划已就绪" tone="amber" />
            <StatTile value={PROBLEMS.length || '40+'} label="OJ 题目" tone="violet" />
            <StatTile value="0" label="元 · 永久免费" tone="green" />
          </div>
        </div>
        <aside className="hero__side">
          <Panel title={<span className="mono-label">SYSTEM / 就绪状态</span>} className="hero__status">
            <ul className="status-list">
              <li>
                <span className="dot dot--ok" /> 界面外壳 · 已就绪
              </li>
              <li>
                <span className="dot dot--warn" /> C/C++ 解释器 · 构建中
              </li>
              <li>
                <span className="dot dot--warn" /> Python 追踪器 · 构建中
              </li>
              <li>
                <span className="dot" /> 算法内容 · {ALGORITHMS.length} 条已注入
              </li>
            </ul>
            <div className="hero__status-foot">
              <Chip tone="cyan">v0.1.0</Chip>
              <Chip tone="violet">MIT</Chip>
              <Chip tone="green">LOCAL ONLY</Chip>
            </div>
          </Panel>
        </aside>
      </section>

      <section className="home-section">
        <div className="home-section__head">
          <h2 className="section-title">十一个板块</h2>
          <span className="section-sub">7 个 408 核心 · 4 个新增专题</span>
        </div>
        <div className="category-grid">
          {CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              className={`category-card category-card--${category.accent}`}
              onClick={() => navigate({ name: 'catalog', category: category.id })}
            >
              <div className="category-card__head">
                <span className="category-card__name">{category.name}</span>
                <span className="category-card__count">{counts.get(category.id) ?? 0}</span>
              </div>
              <span className="category-card__en">{category.en}</span>
              <p className="category-card__desc">{category.description}</p>
              <div className="category-card__bar">
                <span style={{ width: `${Math.max(6, ((counts.get(category.id) ?? 0) / category.planned) * 100)}%` }} />
              </div>
              <span className="category-card__hint">
                规划 {category.planned} 条 · 已就绪 {counts.get(category.id) ?? 0} 条
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="home-section__head">
          <h2 className="section-title">为什么是星码</h2>
          <span className="section-sub">免费版也应该有完整的体验</span>
        </div>
        <div className="feature-grid">
          {FEATURES.map((feature) => (
            <article key={feature.title} className={`feature-card feature-card--${feature.tone}`}>
              <span className="feature-card__icon" aria-hidden>
                {feature.icon}
              </span>
              <h3 className="feature-card__title">{feature.title}</h3>
              <p className="feature-card__body">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
