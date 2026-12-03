import { useRouter } from '@/app/router';
import { ALGORITHMS } from '@content/catalog/registry';
import { PROBLEMS } from '@content/problems/index';
import { Chip, NeonButton, PageHeader, Panel } from '@/components/ui';

const PARITY = [
  ['60+ 算法交互动画', '98 条（核心 66 + DP/贪心/回溯/进阶 32）'],
  ['代码与动画同步、单步/回看', '支持，含时间轴、断点回放与倍速'],
  ['自定义输入生成动画', '支持，输入预设 + 任意文本'],
  ['专业多语言编辑器', 'C/C++ 子集、Python 3.12；Java/JS/C#/Ruby 暂不支持'],  ['AI 逐行解析（联网/付费）', '离线 @note 教学注释 + 手册（不联网）'],
  ['算法电子书', '14 章离线手册，与动画互相跳转'],
  ['登录 / 会员 / 云服务', '无，全部功能免费'],
  ['动态规划 / 贪心 OJ 专题', '27 条专题动画，绑定 50+ 道经典题目'],
  ['视觉风格', '原创科幻 HUD（深空/霓虹/矩阵）'],
];

const LANG_MATRIX = [
  ['C', '本地执行（自研子集解释器）', 'ok'],
  ['C++', '子集：cout/cin、new/delete、bool、nullptr；安装 g++ 后可真实编译 STL/class/template', 'ok'],
  ['Python', '本地执行（捆绑 CPython 3.12）', 'ok'],
  ['JavaScript', '暂不支持本地执行', 'no'],
  ['Java', '暂不支持本地执行', 'no'],
  ['C#', '暂不支持本地执行', 'no'],
  ['Ruby', '暂不支持本地执行', 'no'],
] as const;

export function AboutPage() {
  const { navigate } = useRouter();
  return (
    <div className="page">
      <PageHeader
        kicker="ABOUT / 关于"
        title="星码 CodeVerse"
        description="一个免费、开源、离线的数据结构与算法可视化桌面应用。全部算法代码、讲解与界面均为原创，无任何第三方素材。"
        actions={
          <NeonButton variant="primary" onClick={() => navigate({ name: 'home' })}>
            返回总览
          </NeonButton>
        }
      />

      <div className="about-hero">
        <div className="about-hero__mark" aria-hidden>
          ✦
        </div>
        <div>
          <strong>永久免费 · 无账号 · 无广告 · 无遥测</strong>
          <p>
            应用内置全部 {ALGORITHMS.length || 90} 条算法内容与 {PROBLEMS.length || 40} 道题目的摘要；不请求服务器，
            断网可用。源码以 MIT 许可开源，欢迎自行构建与二次修改。
          </p>
        </div>
      </div>

      <div className="vibe-banner">
        <span className="vibe-banner__tag">VIBE CODING</span>
        <span>
          这是一个<strong>纯 Vibe Coding 项目</strong>：代码、测试、算法讲解与文档均由 AI 在对话中生成并迭代，人类负责提出需求、验收与发布决策。
        </span>
      </div>

      <Panel title="免费版包含什么" subtitle="常见在线平台的付费能力，这里全部免费，且完全在本机运行">
        <table className="parity-table">
          <thead>
            <tr>
              <th>常见在线平台能力</th>
              <th>星码的实现</th>
            </tr>
          </thead>
          <tbody>
            {PARITY.map(([capability, implementation]) => (
              <tr key={capability}>
                <td>{capability}</td>
                <td>{implementation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <div className="grid-2">
        <Panel title="语言支持矩阵" subtitle="诚实标注，不静默缺失">
          <ul className="lang-matrix">
            {LANG_MATRIX.map(([language, detail, state]) => (
              <li key={language} className={`lang-matrix__row${state === 'ok' ? ' is-ok' : ''}`}>
                <span className="lang-matrix__name">{language}</span>
                <span className="lang-matrix__detail">{detail}</span>
                <Chip tone={state === 'ok' ? 'green' : 'slate'}>{state === 'ok' ? '可用' : '暂不支持'}</Chip>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="开源与致谢">
          <ul className="credits">
            <li>
              <span>许可证</span>
              <span className="mono">MIT</span>
            </li>
            <li>
              <span>算法代码与讲义</span>
              <span>原创</span>
            </li>
            <li>
              <span>桌面框架</span>
              <span className="mono">Electron 45</span>
            </li>
            <li>
              <span>界面框架</span>
              <span className="mono">React 19 · TypeScript 5.9</span>
            </li>
            <li>
              <span>编辑器</span>
              <span className="mono">Monaco Editor</span>
            </li>
            <li>
              <span>Python 运行时</span>
              <span className="mono">CPython 3.12 (PSF)</span>
            </li>
            <li>
              <span>字体</span>
              <span className="mono">Orbitron · JetBrains Mono (OFL)</span>
            </li>
            <li>
              <span>OJ 题面</span>
              <span>版权归各平台，应用内仅摘要与外链</span>
            </li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
