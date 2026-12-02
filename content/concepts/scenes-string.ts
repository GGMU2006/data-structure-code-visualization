import type { ConceptScene } from './scene-types';

/** 字符串匹配：KMP 的 next 数组与失配回退。 */
export const STRING_SCENES: Record<string, ConceptScene> = {
  'string-match': {
    width: 900,
    height: 430,
    frames: [
      {
        title: '暴力匹配：失配就从头再来',
        note: '主串和模式串逐位比较，一旦不同，主串指针回到这一轮起点的下一位，模式串回到 0。最坏情况下主串指针会反复回退，O(nm)。',
        nodes: [
          { id: 't0', x: 110, y: 110, label: 'a', tone: 'cyan' },
          { id: 't1', x: 180, y: 110, label: 'b', tone: 'cyan' },
          { id: 't2', x: 250, y: 110, label: 'a', tone: 'cyan' },
          { id: 't3', x: 320, y: 110, label: 'b', tone: 'cyan' },
          { id: 't4', x: 390, y: 110, label: 'c', tone: 'cyan' },
          { id: 'p0', x: 250, y: 250, label: 'a', tone: 'violet' },
          { id: 'p1', x: 320, y: 250, label: 'b', tone: 'violet' },
          { id: 'p2', x: 390, y: 250, label: 'd', tone: 'amber' },
          { id: 'fail', x: 650, y: 250, label: '失配', sub: 'i 回退，j 归零', kind: 'pill', tone: 'amber' },
        ],
        edges: [
          { from: 't2', to: 'p0', label: '对齐' },
          { from: 't3', to: 'p1' },
          { from: 't4', to: 'p2', label: '不等' },
        ],
      },
      {
        title: 'next 数组：失配时模式串该退到哪',
        note: 'next[j] 表示模式串前 j 个字符的最长相等前后缀长度。失配时主串指针不动，模式串直接退到 next[j]，已经匹配的前缀不用再比。',
        nodes: [
          { id: 'p', x: 150, y: 100, label: 'a b a b c', sub: '模式串', w: 260, tone: 'violet' },
          { id: 'n', x: 150, y: 220, label: 'next = [0,0,1,2,0]', sub: '每个位置的回退点', w: 300, tone: 'green' },
          { id: 'i', x: 560, y: 160, label: 'i 不动', sub: '主串不回头', kind: 'pill', tone: 'cyan' },
          { id: 'j', x: 720, y: 160, label: 'j = next[j]', sub: '模式串回退', kind: 'pill', tone: 'amber' },
        ],
        edges: [
          { from: 'i', to: 'j', label: '失配' },
        ],
      },
      {
        title: '失配：只退模式串',
        note: '主串的 b 和模式串的 c 失配时，j 退到 next[4]=2，从模式串第 2 位继续比；主串指针 i 完全没有回退。',
        nodes: [
          { id: 't0', x: 100, y: 110, label: 'a', tone: 'cyan' },
          { id: 't1', x: 170, y: 110, label: 'b', tone: 'cyan' },
          { id: 't2', x: 240, y: 110, label: 'a', tone: 'cyan' },
          { id: 't3', x: 310, y: 110, label: 'b', tone: 'cyan' },
          { id: 't4', x: 380, y: 110, label: 'c', tone: 'cyan' },
          { id: 'p0', x: 240, y: 250, label: 'a', tone: 'green' },
          { id: 'p1', x: 310, y: 250, label: 'b', tone: 'green' },
          { id: 'p2', x: 380, y: 250, label: 'c', tone: 'green' },
          { id: 'back', x: 620, y: 250, label: 'j 退到 2', sub: '前缀 ab 已匹配', kind: 'pill', tone: 'amber' },
        ],
        edges: [
          { from: 't2', to: 'p0' },
          { from: 't3', to: 'p1' },
          { from: 't4', to: 'p2' },
          { from: 'p2', to: 'back', dashed: true },
        ],
      },
      {
        title: '匹配成功：返回起点',
        note: '当 j 走到模式串末尾，说明整段匹配成功；起点是 i − m + 1。KMP 的 i 只前进不后退，所以总复杂度 O(n+m)。',
        nodes: [
          { id: 'match', x: 250, y: 110, label: 'ababc', sub: '主串中的匹配段', w: 220, tone: 'green' },
          { id: 'start', x: 250, y: 250, label: '返回起点', sub: 'i − m + 1', w: 180, tone: 'green' },
          { id: 'time', x: 620, y: 160, label: 'O(n + m)', sub: 'i 不回退', kind: 'pill', tone: 'violet' },
        ],
        edges: [
          { from: 'match', to: 'start', label: '成功' },
        ],
      },
    ],
  },
};
