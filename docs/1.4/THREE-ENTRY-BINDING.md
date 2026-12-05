# G0 三入口 Graph/TreeBinding 首批证据

日期：2026-12-04  
分支：`feat/1.4-g0`  
范围：第一张三入口图 + 第一棵三入口指针树；不宣称 G0 产品门槛通过。

> 2026-12-06 补充：本文件的 `docs/g0-binding-*.png` 是首批（1.3 期）截图。用 `eaf5379` 重新构建后
> 已重拍三入口证据：`docs/s1-entry-course-graph4.png`、`s1-entry-problem-graph4.png`、
> `s1-entry-editor-graph4.png`（step 126/118/126）与 `s1-entry-course-tree3.png`、
> `s1-entry-problem-tree3.png`、`s1-entry-editor-tree3.png`（step 108/116/108），
> 逐项量测见 `docs/1.4/S1-EVIDENCE-SUPPLEMENT-2026-12-06.md`。旧截图保留作历史对照。

## 共同契约

`shared/binding.ts` 定义：

- `BindingSource { entry, origin, runId, stepId, bindingId }`
- `GraphBinding { representation, variable, n, directed, zeroIsEdge, noEdge, selfLoops, snapshot }`
- `TreeBinding { variable, leftField, rightField, rootId, snapshot }`
- 所有场景由 `bindingScene()` 统一调用 `graphScene` / `treeScene`

`runId` 来自各入口真实请求；`stepId` 为 `runId:stepIndex`，播放前进/后退时同步变化。

## 图：4 点 3 边 + 孤立点

数据：

```text
4 3
0 1 1
1 2 1
0 2 1
```

结点 `3` 是孤立点。

| 入口 | 来源 | runId/step | 证据 |
|---|---|---|---|
| 课程 | `graph/adj-matrix` 课程 preset `4-node triangle + isolated vertex` | `course` 请求 + 第 126 步 | `docs/g0-binding-course-graph4.png` |
| 题库 | `eoj-1816` 本题参考代码 + 三入口自造孤立点样例（原题 4 6 连通样例保留为第二组） | `problem-code-*` + 第 118 步 | `docs/g0-binding-problem-graph4.png` |
| 编辑器 | 同一课程源码，工程内运行 + 已保存配置 | `edit-*` + 第 126 步 | `docs/g0-binding-editor-graph4.png` |

一致性：

- 节点：`0 / 1 / 2 / 3`
- 边：`0-1:1`、`1-2:1`、`0-2:1`
- 方向：无向
- 结点 3 无关联边（孤立点）

## 树：3 节点指针树

数据形状：

```text
root 1
  left  ∅
  right 2
         left 3
         right ∅
```

课程输入：

```text
1 -1 2 3 -1 -1 -1
```

题库 `lc-94` 动画输入：

```text
3
1 -1 2 3 -1 -1 -1
```

| 入口 | 来源 | runId/step | 证据 |
|---|---|---|---|
| 课程 | `tree/inorder` 课程 preset `3-node empty-left` | `course` 请求 + 第 108 步 | `docs/g0-binding-course-tree3.png` |
| 题库 | `lc-94` 本题代码 + 动画输入 | `problem-code-*` + 第 116 步 | `docs/g0-binding-problem-tree3.png` |
| 编辑器 | 同一课程源码，工程内运行 | `edit-*` + 第 108 步 | `docs/g0-binding-editor-tree3.png` |

一致性：

- 3 个节点，根标签 1
- 根左孩子为空
- 根右孩子为 2
- 节点 2 左孩子为 3，右孩子为空

## 前进/后退记录

课程图：

- step 80 → `3 点 · 3 边 · 无向`，stepId `...:80`
- step 85 → 同一拓扑，stepId `...:85`
- 回到 step 80 → stepId `...:80`，拓扑一致

课程树：

- step 100 → stepId `...:100`
- step 108 → stepId `...:108`
- 回到 step 100 → stepId `...:100`

## 渲染层检查

- 无向边 `shape='edge'` 不渲染 `marker-end`；有向边 `shape='arrow'` 保留箭头。
- 图边权通过 `scene-edge-label` 直接显示文字，不只放 `<title>`；带权 10/15/30 证据见 `docs/g0-binding-course-graph3-weighted.png`。
- `tests/viz/scene-svg.test.ts` 覆盖：无向无箭头、有向有箭头、`0/1/-3/9007199254740993` 权重文字。
- 编辑器绑定卡已修为 `flex: 0 0 auto`，截图可完整显示。

## 自动化测试

- `tests/shared/binding-course.test.ts`
- `tests/shared/three-entry-binding.test.ts`
  - 图：三入口 4 节点/3 边/方向/孤立点/runId/stepId
  - 图：同一 run 前进/后退 stepId 稳定，拓扑不变时 Scene 序列化一致
  - 树：三入口根/左右/空位
- `tests/content/problem-graph-binding.test.ts`
- `tests/content/problem-tree-binding.test.ts`
- `tests/content/problem-isolate-binding.test.ts`

## 编辑器配置保存

编辑器“保存结构配置”会写入：

```text
codeverse:binding:<project>:<file>
{ kind, variable, n, directed, start }  // graph
{ kind, variable, leftField, rightField } // tree
```

刷新 / 重新打开编辑器后再次运行，binding 会优先使用保存配置。已用 9553 实例验证：保存后重载，图仍为 `4 点 · 3 边`。

## 未完成

- 三入口布局漂移没有自动截图 diff；目前只有 Scene 序列化稳定测试与人工 DOM 记录。
- 三入口前进/后退只做了课程页 DOM 记录，题库/编辑器没有自动化 UI 回归。
- 图的三入口只覆盖无向矩阵；有向/邻接表/边表未三入口覆盖。
- 题库树只新增了 `lc-94` 一个样例。
- 课程新增两个 preset：`3-node triangle`、`3-node empty-left`、`4-node triangle + isolated vertex`。
