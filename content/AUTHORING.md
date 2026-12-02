# 算法内容创作规范（AUTHORING）

本文件是「星码 CodeVerse」算法库内容的唯一规范。所有算法条目都必须满足这里的约束，并通过 `tests/content` 的一致性测试与场景测试。

## 1. 目录与文件

```
content/algorithms/<分类>/<短名>/
├─ main.cpp      # 入口源码（必须叫 main.cpp，可带指令注释）
├─ extra.h       # 可选：多文件示例（用 #include "extra.h" 引入）
└─ meta.ts       # 元数据（下方模板）
```

- 分类 id 与短名必须与 `content/catalog/plan.ts` 里的 95 条清单**完全一致**（如 `sort/bubble`、`dp/knapsack-01`）。
- `meta.ts` 必须 `export default defineAlgorithm({...})`。
- 源码通过 `import source from './main.cpp?raw'` 注入到 `files`。

## 2. meta.ts 模板

```ts
import source from './main.cpp?raw';
import { defineAlgorithm } from '@content/catalog/define';

export default defineAlgorithm({
  id: 'sort/bubble',
  title: '冒泡排序（优化版）',
  category: 'sort',
  subtitle: '一句话说明算法在做什么（不超过 40 字）',
  difficulty: 1,
  tags: ['交换排序', '稳定', '提前终止'],
  entry: 'main.cpp',
  files: { 'main.cpp': source },
  input: {
    label: '输入格式说明（第一行 n，第二行 n 个整数）',
    presets: [
      { name: '教材样例', text: '9\n49 38 65 97 76 13 27 49 55' },
      { name: '已有序', text: '6\n1 2 3 4 5 6' },
    ],
    defaultIndex: 0,
  },
  expectedOutput: '13 27 38 49 49 55 65 76 97',
  complexity: { time: 'O(n²) 平均/最坏，O(n) 最好', space: 'O(1)', stable: true },
  sections: [
    { title: '算法思想', body: '……' },
    { title: '易错点', body: '……' },
  ],
  oj: [],
  related: ['sort/select', 'sort/insert'],
  chapter: 'sort',
  status: 'ready',
});
```

要求：
- `subtitle` ≤ 40 字；`difficulty` 1/2/3。
- `input.presets` 至少 2 组，`defaultIndex` 指向第一组；第一行与代码里的 `cin/scanf` 完全对应。
- `expectedOutput` 必须与样例输入下程序的 stdout **逐行一致**（测试会裁掉每行末尾空白与文件末尾空行后比较）。
- `sections` 至少 2 段（算法思想 / 易错点），DP/贪心必须有“状态定义 / 转移方程”或“贪心策略 / 反例”。
- `oj` 填 `content/problems/index.ts` 中存在的题目 id（Phase 6 注入），暂时可为空数组。
- `related` 引用其它算法 id；`chapter` 对应 `content/handbook/index.ts` 的 slug。
- 文字原创，不复制教材或 OJ 题面。

## 3. C++ 代码规范（自研解释器子集）

- 面向 408/《数据结构》教学风格：`typedef struct`、`new/delete`、`cin/cout`、全局数组、函数递归；保持 C++ 源文件 `main.cpp`。
- 单文件 ≤ 120 行；样例规模小（数组 ≤ 12 个元素，表格 ≤ 6×8，树 ≤ 8 个结点，图 ≤ 7 个顶点）。
- 禁止未初始化读取、数组越界、`goto`、函数指针、变长数组、C++ 类/模板/STL/引用/lambda/range-for。
- 支持：`#include`、`#define` 简单宏、`struct/typedef/enum`、多维数组、指针、`new/delete`、`switch`、`do-while`、三目、`sizeof`、`bool`、`nullptr`、`cin/cout`。
- 输入用 `cin`（复杂格式可保留 `scanf`，并 `#include <cstdio>`）；输出用 `cout`；必须保持逐字符输出时可用 `printf`（如 `%.2f`、宽度/精度）。
- 每个算法必须“能跑出正确答案”：测试会真实执行代码并比对 `expectedOutput`。

## 4. 指令注释（动画讲解）

指令与代码同行或写在上一行（独占注释行会挂到**下一条代码行**）：

```cpp
// @panel A kind=array label=数组 A bars=1
// @note 第 i 轮把未排序区的最小值换到 A[i]
// @focus A[i], A[min], i
// @kind compare
if (A[j] < A[min]) { ... }   // 也可以写在行尾
```

- `@note` 中文讲解，会显示在播放器顶部，并作为时间轴关键帧；每个条目 ≥ 4 条，挂在真正关键的行（循环、比较、交换、递归、输出）。
- `@focus` 用逗号分隔：变量名（`i`、`min`）或单元格（`A[2]`、`dp[2][3]`、`A[j-1]`）。用于高亮，尽量具体；每个条目 ≥ 3 处。
- `@kind` 取 `compare | swap | write | visit | select | prune | answer`，用于比较环、交换、写入、访问等视觉效果。
- `@panel` 声明面板（同一个 id 只声明一次，可放在文件任意位置）。没有声明时，渲染器会根据变量类型自动推断。

## 5. 面板类型与常用选项

| kind | 数据源 | 常用选项 | 说明 |
|---|---|---|---|
| `array` | 一维数组 / 字符数组 | `bars=1`、`count=n` | 排序类用柱状条；`count` 可用变量名（如 `count=n`）只显示有效前缀；超过 48 个自动截断 |
| `matrix` | 二维数组 | `trim=1`、`rows=n`、`cols=n` | DP 表/矩阵；`trim` 裁掉末尾全零行列，`rows/cols` 可用变量名限定显示范围 |
| `list` | 链表头指针 | `field=next`、`prev=prev` | 单/双/循环链表 |
| `tree` | 树根指针 | 自动识别 `lchild/rchild` 或 `left/right` | 二叉链表 |
| `treeArray` | 数组式二叉树/堆 | `zero=1`（0 基下标） | 堆、哈夫曼数组 |
| `graphMatrix` | 邻接矩阵 | `directed=1`、`weighted=0`、`visited=visited` | 图 |
| `graphEdges` | 边表（结构体数组） | `u=from`、`v=to`、`w=weight`、`state=chosen` | 边表构图 |
| `stackQueue` | 栈/队列数组 | `top=top`、`front=front`、`rear=rear`、`orientation=vertical` | 栈、队列 |
| `hashChaining` | 桶数组（头指针数组） | `field=next` | 拉链法哈希 |
| `interval` | 区间结构体数组 | `start=l`、`end=r`、`selected=chosen` | 贪心时间轴 |
| `forest` | 父数组 | — | 并查集 |
| `frames` | — | — | 调用栈（自动追加） |
| `vars` | — | `names=i,j` | 监视变量 |

## 6. 动画质量要求

- 每次比较/交换/写入/访问/选择都要有对应的 `@kind` 或 `@note`，让人不看代码也能跟上思路。
- 避免“一步一刷屏”：只在**关键行**挂 note（不是每一行都挂）；循环体里的 note 应描述该次迭代发生了什么。
- 树/图/链表类必须在关键指针变化处挂 note（例如“把 node 接到 tail 之后”）。
- DP/贪心额外要求：能看到表格填充顺序、依赖来源（文字说明即可）、最终答案位置；贪心要说明排序键与选择顺序。

## 7. 自检流程

```powershell
pnpm.cmd vitest run tests/content           # 全部内容一致性 + 场景 + lint
pnpm.cmd vitest run tests/content -t bubble  # 只跑某条（按标题过滤）
pnpm.cmd typecheck
```

测试会检查：
1. 真实执行代码，stdout 与 `expectedOutput` 一致；
2. 轨迹无错误、步数在 5–6000 之间、`validateTrace` 为空；
3. 每个 `@panel` 声明的数据源在该条目轨迹里至少有一个步骤可解析；
4. 指令可解析、`@note` 数量与 `@focus` 覆盖达到下限；
5. 场景构建无 NaN、坐标在画布内、边端点存在。

## 8. 版权与风格

- 全部代码、讲解、样例输入为原创；不复制教材原文、题面或第三方代码。
- 中文标点；专有名词首次出现可附英文（如 广度优先搜索 BFS）。
