import type { ConceptScene } from './scene-types';

/** 并查集：用父指针森林表示集合，find 追到根，union 把一棵树挂到另一棵。 */
export const UNION_FIND_SCENE: ConceptScene = {
  width: 900,
  height: 430,
  frames: [
    {
      title: '每个元素先各自成一个集合',
      note: 'parent[i] 指向 i 的父结点；一开始每个元素的父结点都是自己，所以有 5 棵只有一个结点的树，find(i) 直接返回 i。',
      nodes: [
        { id: 'n0', x: 100, y: 160, label: '0', sub: 'parent[0]=0', kind: 'circle', w: 54, tone: 'cyan' },
        { id: 'n1', x: 270, y: 160, label: '1', sub: 'parent[1]=1', kind: 'circle', w: 54, tone: 'cyan' },
        { id: 'n2', x: 440, y: 160, label: '2', sub: 'parent[2]=2', kind: 'circle', w: 54, tone: 'cyan' },
        { id: 'n3', x: 610, y: 160, label: '3', sub: 'parent[3]=3', kind: 'circle', w: 54, tone: 'cyan' },
        { id: 'n4', x: 780, y: 160, label: '4', sub: 'parent[4]=4', kind: 'circle', w: 54, tone: 'cyan' },
        { id: 'rule', x: 360, y: 310, label: '根：parent[x] == x', kind: 'pill', tone: 'amber' },
      ],
    },
    {
      title: 'union(1, 2)：把 2 挂到 1 下面',
      note: '先 find(1)=1、find(2)=2，两个根不同，于是令 parent[2]=1。现在 1 和 2 属于同一棵树，根是 1；3、4 仍是独立集合。',
      nodes: [
        { id: 'n1', x: 300, y: 130, label: '1', sub: '根', kind: 'circle', w: 54, tone: 'green' },
        { id: 'n2', x: 300, y: 280, label: '2', sub: 'parent=1', kind: 'circle', w: 54, tone: 'amber' },
        { id: 'n3', x: 620, y: 130, label: '3', sub: '根', kind: 'circle', w: 54, tone: 'cyan' },
        { id: 'n4', x: 780, y: 130, label: '4', sub: '根', kind: 'circle', w: 54, tone: 'cyan' },
        { id: 'edge', x: 420, y: 210, label: 'parent[2] = 1', kind: 'pill', tone: 'violet' },
      ],
      edges: [{ from: 'n2', to: 'n1', label: '向上找根' }],
    },
    {
      title: 'find(2) 路径压缩：把沿途结点直接挂到根',
      note: 'find(2) 沿 parent[2]=1 找到根 1，回溯时把 2 的父结点直接改成 1（这里已经直接挂根）。更深的链会把沿途每个结点都挂到根，后续查找接近 O(1)；再按秩/大小合并可让树高保持 O(log n)。',
      nodes: [
        { id: 'root', x: 300, y: 100, label: '1', sub: '根', kind: 'circle', w: 54, tone: 'green' },
        { id: 'child', x: 300, y: 260, label: '2', sub: 'parent=1', kind: 'circle', w: 54, tone: 'amber' },
        { id: 'other', x: 650, y: 180, label: '3 / 4', sub: '另一个集合', kind: 'pill', tone: 'violet' },
        { id: 'complexity', x: 500, y: 340, label: 'find/union ≈ 反阿克曼函数 α(n)', kind: 'pill', tone: 'cyan' },
      ],
      edges: [{ from: 'child', to: 'root', label: '压缩后' }],
    },
  ],
};
