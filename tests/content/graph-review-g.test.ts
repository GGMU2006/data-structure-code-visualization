import { describe, expect, it } from 'vitest';
import { LECTURES } from '@content/lectures/index';
import { getExampleDetail, exampleAlgorithmLinks, EXAMPLE_SAMPLES, exampleAlgorithms } from '@content/lectures/example-details';

function example(lectureId: string, title: string) {
  const lecture = LECTURES.find((item) => item.id === lectureId)!;
  const item = lecture.examples.find((entry) => entry.title === title)!;
  return { lecture, item };
}

describe('G01 例题专用动画与相关演示', () => {
  it('逆序数/精确背包/计数排序/奶牛排名：专用演示与相关演示分开', () => {
    for (const [lectureId, title] of [
      ['algo-p1-2-merge-sort', '练习：求逆序数'],
      ['algo-p3-2-linear-sorting-order-statistics', '对 4 1 3 4 3 做计数排序'],
    ] as const) {
      const { lecture, item } = example(lectureId, title);
      const links = exampleAlgorithmLinks(lecture.id, item.title, exampleAlgorithms(lecture.id, item));
      expect(links[0]?.relation).toBe('specific');
      expect(links[0]?.note).toBeUndefined();
    }
    for (const [lectureId, title] of [
      ['summer-dp', '恰好装满'],
      ['algo-p9-2-all-pairs-shortest-paths', '奶牛比赛：5 头牛、5 场比赛（4-3、4-2、3-2、1-2、2-5）'],
    ] as const) {
      const { lecture, item } = example(lectureId, title);
      const links = exampleAlgorithmLinks(lecture.id, item.title, exampleAlgorithms(lecture.id, item));
      expect(links.every((link) => link.relation === 'related')).toBe(true);
      expect(links[0]?.note).toBeTruthy();
    }
  });

  it('逆序数代码包含计数状态', () => {
    const { lecture, item } = example('algo-p1-2-merge-sort', '练习：求逆序数');
    const detail = getExampleDetail(lecture.id, item);
    expect(detail.code).toContain('ans += m - i + 1');
  });

  it('精确背包保留不可达状态', () => {
    const { lecture, item } = example('summer-dp', '恰好装满');
    expect(getExampleDetail(lecture.id, item).code).toContain('NEG');
  });
});

describe('G02 例题样例数据', () => {
  it('爬 6 阶和 LCS 例题各自带样例', () => {
    expect(EXAMPLE_SAMPLES['summer-dp::爬 6 阶']).toEqual({ input: '6', output: '13' });
    expect(EXAMPLE_SAMPLES['algo-p6-1-dp-lcs-optimal-bst::X=A B C B D A B 与 Y=B D C A B A 的 LCS 表']).toEqual({
      input: 'ABCBDAB BDCABA',
      output: '4',
    });
  });
});

describe('G03-G08 内容修复', () => {
  it('Huffman 用权值比较器并给出 WPL', () => {
    const { lecture, item } = example('ds-tree', 'Huffman 树的构造与编码');
    const detail = getExampleDetail(lecture.id, item);
    expect(detail.code).toContain('a->w > b->w');
    expect(detail.code).not.toContain('greater<>');
    expect(detail.explanation).toContain('141');
  });

  it('非虚析构按 C++17 未定义行为说明', () => {
    const { lecture, item } = example('prog-ch9-inheritance', '虚析构');
    const detail = getExampleDetail(lecture.id, item);
    expect(detail.explanation).toContain('未定义行为');
    expect(detail.explanation).not.toContain('只调用 ~Base');
  });

  it('Prim 重边片段区分 edgeWeight 和 adj', () => {
    const { lecture, item } = example('ds-prim', '重边只保留最小权');
    const detail = getExampleDetail(lecture.id, item);
    expect(detail.code).toContain('weight');
    expect(detail.code).toContain('adj');
    expect(detail.code).not.toContain('w[u][v]');
  });

  it('二分同时给出普通查找和 lower_bound', () => {
    const { lecture, item } = example('prog-ch3-control-flow', '二分查找的区间');
    const detail = getExampleDetail(lecture.id, item);
    expect(detail.code).toContain('binarySearch');
    expect(detail.code).toContain('lowerBound');
    expect(detail.explanation).toContain('4 次');
  });

  it('阶乘调用链不包含 fact(0)', () => {
    const { lecture, item } = example('prog-ch5-functions', '阶乘递归');
    const detail = getExampleDetail(lecture.id, item);
    expect(detail.explanation).toContain('5→4→3→2→1');
    expect(detail.explanation).not.toContain('fact(0)');
  });

  it('车厢重排的失败条件基于无满足轨顶且无空轨', () => {
    const { lecture, item } = example('ds-stack-queue', '车厢重排');
    const detail = getExampleDetail(lecture.id, item);
    expect(detail.explanation).toContain('轨顶 > 当前');
    expect(detail.explanation).toContain('2、3、4');
  });
});
