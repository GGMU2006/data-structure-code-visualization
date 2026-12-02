import type { ConceptScene } from './scene-types';

/** 理论课图解：线性规划、NP、SVM、数论、摊还分析。不执行代码。 */
export const THEORY_SCENES: Record<string, ConceptScene> = {
  complexity: {
    width: 900,
    height: 430,
    frames: [
      {
        title: '增长阶：n 变大时，谁跑得更快',
        note: '渐近分析不看具体秒数，而看 n 翻倍时工作量怎么涨。常数、对数、线性、n log n、平方、指数，差距会随规模迅速拉开。',
        nodes: [
          { id: 'c', x: 100, y: 90, label: 'O(1)', sub: '常数', kind: 'pill', tone: 'green' },
          { id: 'l', x: 280, y: 90, label: 'O(log n)', sub: '对数', kind: 'pill', tone: 'green' },
          { id: 'n', x: 470, y: 90, label: 'O(n)', sub: '线性', kind: 'pill', tone: 'cyan' },
          { id: 'nl', x: 650, y: 90, label: 'O(n log n)', sub: '排序', kind: 'pill', tone: 'amber' },
          { id: 'n2', x: 280, y: 240, label: 'O(n²)', sub: '双重循环', kind: 'pill', tone: 'amber' },
          { id: 'exp', x: 560, y: 240, label: 'O(2ⁿ)', sub: '枚举子集', kind: 'pill', tone: 'violet' },
        ],
      },
      {
        title: '三种情况：最坏、平均、最好',
        note: '同一算法在不同输入上代价不同。最坏情况给出保底上界，平均情况依赖输入分布，最好情况通常只作参考；工程上最常看最坏。',
        nodes: [
          { id: 'best', x: 140, y: 150, label: '最好', sub: '最小代价', tone: 'green' },
          { id: 'avg', x: 390, y: 150, label: '平均', sub: '按概率求期望', tone: 'amber' },
          { id: 'worst', x: 650, y: 150, label: '最坏', sub: '保底上界', tone: 'violet' },
          { id: 'use', x: 390, y: 300, label: '工程默认看最坏', kind: 'pill', tone: 'cyan' },
        ],
        edges: [
          { from: 'best', to: 'avg' },
          { from: 'avg', to: 'worst' },
          { from: 'worst', to: 'use', dashed: true },
        ],
      },
      {
        title: '主定理：一眼看出分治复杂度',
        note: 'T(n)=aT(n/b)+f(n) 时，比较 n^(log_b a) 与 f(n) 的阶：谁大听谁的；同阶乘一个 log n。递归树展开也能得到同样结论。',
        nodes: [
          { id: 'formula', x: 160, y: 100, label: 'T(n)=aT(n/b)+f(n)', w: 330, tone: 'cyan' },
          { id: 'a', x: 120, y: 240, label: 'n^(log_b a) 更大', sub: 'T=Θ(n^log_b a)', tone: 'green' },
          { id: 'b', x: 370, y: 240, label: '同阶', sub: '乘 log n', tone: 'amber' },
          { id: 'c', x: 630, y: 240, label: 'f(n) 更大', sub: 'T=Θ(f(n))', tone: 'violet' },
        ],
        edges: [
          { from: 'formula', to: 'a' },
          { from: 'formula', to: 'b' },
          { from: 'formula', to: 'c' },
        ],
      },
    ],
  },
  lp: {
    width: 900,
    height: 430,
    frames: [
      {
        title: '线性规划：在约束围出的区域里找最优',
        note: '每个不等式约束把平面切掉一半，所有半平面的交集就是可行域。目标函数是一族平行线，我们要找让截距最大/最小的那条。',
        nodes: [
          { id: 'region', x: 250, y: 90, label: '可行域', sub: '所有约束的交集', w: 300, h: 60, tone: 'cyan' },
          { id: 'c1', x: 120, y: 250, label: 'x + y ≤ 10', tone: 'amber' },
          { id: 'c2', x: 390, y: 250, label: 'x ≤ 6', tone: 'amber' },
          { id: 'c3', x: 650, y: 250, label: 'y ≤ 8', tone: 'amber' },
          { id: 'obj', x: 600, y: 90, label: 'max 3x + 2y', tone: 'violet' },
        ],
      },
      {
        title: '最优解一定在顶点上',
        note: '线性函数在凸多边形上的最大值/最小值只会出现在顶点（或整条边）。所以不用搜整个区域，只要比较有限个顶点。',
        nodes: [
          { id: 'v1', x: 180, y: 130, label: 'A(0,8)', kind: 'circle', tone: 'green' },
          { id: 'v2', x: 380, y: 100, label: 'B(2,8)', kind: 'circle', tone: 'green' },
          { id: 'v3', x: 560, y: 160, label: 'C(6,4)', kind: 'circle', tone: 'green' },
          { id: 'v4', x: 520, y: 310, label: 'D(6,0)', kind: 'circle', tone: 'muted' },
          { id: 'v5', x: 250, y: 300, label: 'E(0,0)', kind: 'circle', tone: 'muted' },
          { id: 'best', x: 700, y: 240, label: 'B: 3×2+2×8=22', sub: '最优', tone: 'violet' },
        ],
        edges: [
          { from: 'v1', to: 'v2' },
          { from: 'v2', to: 'v3' },
          { from: 'v3', to: 'v4' },
          { from: 'v4', to: 'v5' },
          { from: 'v5', to: 'v1' },
        ],
      },
      {
        title: '单纯形：从一个顶点走到更好的邻点',
        note: '单纯形不是乱走：它沿可行域的边，移动到目标值更优的相邻顶点；每一步都保持可行，直到没有更好的邻居。',
        nodes: [
          { id: 'a', x: 170, y: 130, label: 'A', sub: '18', kind: 'circle', tone: 'muted' },
          { id: 'b', x: 360, y: 130, label: 'B', sub: '22', kind: 'circle', tone: 'green' },
          { id: 'c', x: 550, y: 240, label: 'C', sub: '26', kind: 'circle', tone: 'cyan' },
          { id: 'note', x: 650, y: 100, label: '沿边走', sub: '每步只换一个基变量', kind: 'pill', tone: 'amber' },
        ],
        edges: [
          { from: 'a', to: 'b', label: '改进' },
          { from: 'b', to: 'c', label: '改进' },
          { from: 'c', to: 'b', label: '停止', dashed: true },
        ],
      },
    ],
  },
  np: {
    width: 900,
    height: 430,
    frames: [
      {
        title: 'P、NP、NP 完全：先分清“能不能快速验证”',
        note: 'P 是能多项式时间求解的问题；NP 是给定一个解，能在多项式时间验证对错的问题。所有 P 都在 NP 里。',
        nodes: [
          { id: 'p', x: 260, y: 150, label: 'P', sub: '可快速求解', kind: 'circle', w: 150, tone: 'green' },
          { id: 'np', x: 560, y: 150, label: 'NP', sub: '可快速验证', kind: 'circle', w: 220, tone: 'cyan' },
          { id: 'npc', x: 560, y: 320, label: 'NPC', sub: 'NP 中最难的一类', kind: 'pill', tone: 'violet' },
        ],
        edges: [
          { from: 'p', to: 'np', label: '包含' },
          { from: 'npc', to: 'np', label: '属于', dashed: true },
        ],
      },
      {
        title: '归约：把已知难问题变成新问题',
        note: '如果 A 能归约到 B（A ≤p B），且 A 是 NPC，那么 B 至少和 A 一样难。证明新问题 NPC 要两步：先说明它在 NP，再把一个已知 NPC 归约到它。',
        nodes: [
          { id: 'a', x: 150, y: 160, label: '已知 NPC', sub: 'SAT', kind: 'pill', tone: 'violet' },
          { id: 'b', x: 430, y: 160, label: '新问题', sub: '顶点覆盖', kind: 'pill', tone: 'amber' },
          { id: 'c', x: 700, y: 160, label: '解', sub: '验证', kind: 'pill', tone: 'green' },
        ],
        edges: [
          { from: 'a', to: 'b', label: '多项式归约' },
          { from: 'b', to: 'c', label: '验证' },
        ],
      },
      {
        title: '遇到 NPC 怎么办',
        note: '不要硬等多项式精确算法：小规模用搜索/状压，大规模用近似算法、启发式或利用特殊结构。近似算法要给出近似比，而不是“看起来差不多”。',
        nodes: [
          { id: 'small', x: 140, y: 140, label: '小规模', sub: '搜索/DP/状压', tone: 'cyan' },
          { id: 'big', x: 390, y: 140, label: '大规模', sub: '近似/启发式', tone: 'amber' },
          { id: 'proof', x: 650, y: 140, label: '要证明', sub: '近似比 / 复杂度', tone: 'violet' },
        ],
        edges: [
          { from: 'small', to: 'big' },
          { from: 'big', to: 'proof' },
        ],
      },
    ],
  },
  svm: {
    width: 900,
    height: 430,
    frames: [
      {
        title: 'SVM 想找一条“最宽”的分界线',
        note: '能把两类点分开的线有很多，SVM 选的是离最近点最远的那条。直观上，间隔越宽，对新样本越稳。',
        nodes: [
          { id: 'p1', x: 160, y: 130, label: '+', kind: 'circle', tone: 'cyan' },
          { id: 'p2', x: 250, y: 250, label: '+', kind: 'circle', tone: 'cyan' },
          { id: 'n1', x: 600, y: 120, label: '−', kind: 'circle', tone: 'violet' },
          { id: 'n2', x: 700, y: 260, label: '−', kind: 'circle', tone: 'violet' },
          { id: 'line', x: 380, y: 80, label: '分界线', sub: 'w·x+b=0', w: 140, h: 50, tone: 'amber' },
          { id: 'margin', x: 380, y: 300, label: '间隔', sub: '2/||w||', w: 140, h: 50, tone: 'green' },
        ],
      },
      {
        title: '支持向量决定边界',
        note: '只有离分界线最近的那几个点（支持向量）会影响 w、b；其他点移动一点，边界可能完全不变。这就是 SVM 的稀疏性。',
        nodes: [
          { id: 's1', x: 240, y: 130, label: '支持向量', sub: '最近点', tone: 'green' },
          { id: 's2', x: 650, y: 250, label: '支持向量', sub: '最近点', tone: 'green' },
          { id: 'other', x: 450, y: 80, label: '其它点', sub: '不影响边界', tone: 'muted' },
          { id: 'line', x: 400, y: 190, label: '最大间隔线', w: 180, h: 48, tone: 'amber' },
        ],
      },
      {
        title: '线性不可分：核函数换空间',
        note: '如果原空间分不开，可以用核函数把点映射到更高维，在那里找超平面。核技巧避免真的计算高维坐标。',
        nodes: [
          { id: 'x', x: 180, y: 160, label: '原空间', sub: '分不开', kind: 'pill', tone: 'violet' },
          { id: 'map', x: 420, y: 160, label: 'φ(x)', sub: '映射', kind: 'pill', tone: 'amber' },
          { id: 'z', x: 670, y: 160, label: '高维空间', sub: '线性可分', kind: 'pill', tone: 'green' },
        ],
        edges: [
          { from: 'x', to: 'map', label: '升维' },
          { from: 'map', to: 'z', label: '找超平面' },
        ],
      },
    ],
  },
  number: {
    width: 900,
    height: 430,
    frames: [
      {
        title: '欧几里得：gcd 靠余数不断缩小',
        note: 'gcd(a,b) = gcd(b, a mod b)。每次把大数换成余数，规模严格变小，所以对数轮就结束。',
        nodes: [
          { id: 'a', x: 150, y: 150, label: 'a = 48', tone: 'cyan' },
          { id: 'b', x: 380, y: 150, label: 'b = 18', tone: 'amber' },
          { id: 'r', x: 610, y: 150, label: '48 mod 18 = 12', tone: 'violet' },
          { id: 'next', x: 380, y: 300, label: 'gcd(18,12)', sub: '继续', kind: 'pill', tone: 'green' },
        ],
        edges: [
          { from: 'a', to: 'r', label: '取余' },
          { from: 'b', to: 'r', label: 'mod' },
          { from: 'r', to: 'next', dashed: true },
        ],
      },
      {
        title: '筛法：用已知素数筛掉倍数',
        note: '从 2 开始，遇到素数就把它的倍数标记为合数；每个合数会被它的最小质因子筛掉一次，所以接近线性。',
        nodes: [
          { id: 'n', x: 120, y: 130, label: '2..30', kind: 'pill', tone: 'cyan' },
          { id: 'p2', x: 340, y: 130, label: '2 的倍数', sub: '4,6,8…', tone: 'amber' },
          { id: 'p3', x: 540, y: 130, label: '3 的倍数', sub: '9,15…', tone: 'amber' },
          { id: 'left', x: 730, y: 130, label: '剩下的', sub: '素数', tone: 'green' },
          { id: 'sieve', x: 250, y: 300, label: '标记数组', sub: 'false = 素数', kind: 'pill', tone: 'violet' },
        ],
      },
      {
        title: '模逆元：把除法变成乘法',
        note: '在模 p 下，a 的逆元 x 满足 a·x ≡ 1。p 为素数时可用费马小定理 a^(p−2)，也可用扩展欧几里得。',
        nodes: [
          { id: 'a', x: 160, y: 150, label: 'a', tone: 'cyan' },
          { id: 'inv', x: 380, y: 150, label: 'a⁻¹', sub: 'mod p', tone: 'amber' },
          { id: 'one', x: 620, y: 150, label: 'a × a⁻¹ ≡ 1', kind: 'pill', tone: 'green' },
          { id: 'fermat', x: 300, y: 300, label: '费马小定理', sub: 'a^(p−2)', kind: 'pill', tone: 'violet' },
          { id: 'euclid', x: 580, y: 300, label: '扩展欧几里得', sub: 'ax+py=1', kind: 'pill', tone: 'violet' },
        ],
        edges: [
          { from: 'a', to: 'inv' },
          { from: 'inv', to: 'one' },
        ],
      },
    ],
  },
  amortized: {
    width: 900,
    height: 430,
    frames: [
      {
        title: '摊还分析：偶尔贵，但平均下来便宜',
        note: '动态数组扩容一次要 O(n)，但不是每次都扩容。把扩容成本分摊到前面 n 次插入上，每次平均 O(1)。',
        nodes: [
          { id: 'cost', x: 140, y: 140, label: '单次成本', sub: '1,1,1,…,n', tone: 'cyan' },
          { id: 'avg', x: 400, y: 140, label: '摊还成本', sub: '总成本 / 操作数', tone: 'amber' },
          { id: 'bound', x: 660, y: 140, label: 'O(1) 摊还', kind: 'pill', tone: 'green' },
          { id: 'why', x: 380, y: 300, label: '扩容后容量翻倍', sub: '两次扩容之间至少 n 次插入', kind: 'pill', tone: 'violet' },
        ],
        edges: [
          { from: 'cost', to: 'avg' },
          { from: 'avg', to: 'bound' },
        ],
      },
      {
        title: '势能法：把“贵”存进势能里',
        note: '定义势能 Φ，摊还成本 = 实际成本 + ΔΦ。贵操作消耗之前积累的势能，所以总摊还成本仍然有上界。',
        nodes: [
          { id: 'actual', x: 160, y: 150, label: '实际成本', tone: 'cyan' },
          { id: 'delta', x: 380, y: 150, label: 'Δ势能', tone: 'amber' },
          { id: 'amort', x: 620, y: 150, label: '摊还成本', tone: 'green' },
          { id: 'heap', x: 400, y: 300, label: '斐波那契堆', sub: 'decrease-key O(1) 摊还', kind: 'pill', tone: 'violet' },
        ],
        edges: [
          { from: 'actual', to: 'amort' },
          { from: 'delta', to: 'amort' },
        ],
      },
      {
        title: '为什么斐波那契堆有用',
        note: '它把很多工作推迟到 extract-min：decrease-key 只切断一条边，O(1) 摊还。Dijkstra/Prim 用它可以做到理论更优。',
        nodes: [
          { id: 'op', x: 150, y: 140, label: 'decrease-key', sub: 'O(1) 摊还', tone: 'cyan' },
          { id: 'min', x: 400, y: 140, label: 'extract-min', sub: 'O(log n) 摊还', tone: 'amber' },
          { id: 'use', x: 680, y: 140, label: 'Dijkstra/Prim', sub: '理论加速', tone: 'green' },
          { id: 'lazy', x: 350, y: 300, label: '延迟合并', sub: '把工作攒到 extract-min', kind: 'pill', tone: 'violet' },
        ],
        edges: [
          { from: 'op', to: 'min' },
          { from: 'min', to: 'use' },
        ],
      },
    ],
  },
};
