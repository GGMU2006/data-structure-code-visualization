# CodeVerse 1.4 G0 收口报告

日期：2026-12-04  
分支：`feat/1.4-g0`  
结论：**G0 受限原型通过；G0 产品门槛不通过（no-go）。不进入 G1 生产实现。**

## 1. 范围

本报告收口 G0 的执行、观察、结构绑定、渲染、预算/取消、三入口证据和性能测量，不把原型结论外推到正式 OJ。

## 2. 通过项

### 2.1 原生执行与观察

- g++ 17 + GDB 11.2 连续快照。
- 种子 A/B/C 精确值通过。
- string、map、set、tuple、pair、vector<Edge> 可读。
- vector 声明行标 `unavailable`，构造后可读 1000 元素。
- 函数式驱动支持标量/string/vector/二维 vector。
- 工具链缺失时预检失败，不静默 skip。

### 2.2 预算与取消

- C/C++ Worker 执行，取消终止 Worker。
- 50×50 取消约 90 ms 收到“已取消执行”。
- 取消后重跑正常。

### 2.3 一次执行、多入口回放

- Native Trace 只把变化对象标 dirty；变量消失进入 removed。
- 默认 C 链表：27 步、head 3 节点/next 边，前进后退正常。
- 默认 C 二叉树：3 节点，根/左右正确。
- 深度截断有 `truncated` 标记，不再多画伪节点。

### 2.4 三入口真实 Graph/TreeBinding

共同契约：`shared/binding.ts`，带 `entry/origin/runId/stepId/bindingId`。

图：4 点 3 边，结点 3 孤立。

| 入口 | 数据来源 | 证据 |
|---|---|---|
| 课程 | `graph/adj-matrix` 课程 preset + 真实 trace | `docs/g0-binding-course-graph4.png` |
| 题库 | `eoj-1816` 本题代码 + 三入口自造孤立点样例 | `docs/g0-binding-problem-graph4.png` |
| 编辑器 | 同一课程源码 + 持久化配置 | `docs/g0-binding-editor-graph4.png` |

树：3 节点，根 1、根左空、根右 2、节点 2 左 3。

| 入口 | 数据来源 | 证据 |
|---|---|---|
| 课程 | `tree/inorder` 课程 preset + 真实 trace | `docs/g0-binding-course-tree3.png` |
| 题库 | `lc-94` 本题代码 + 动画输入 | `docs/g0-binding-problem-tree3.png` |
| 编辑器 | 同一课程源码 + 持久化配置 | `docs/g0-binding-editor-tree3.png` |

验证：

- 三入口节点/边/方向/根/左右/孤立点/空位一致。
- 同一 run 前进/后退 stepId 稳定，拓扑不变时 Scene JSON 不漂移。
- 编辑器保存 `codeverse:binding:<project>:<file>` 后重载重跑仍生效。
- 课程 Binding 已从 `meta.id` 特判改为 `AlgorithmMeta.binding` 配置。
- 课程 `graph/adj-list` 边表、`graph/dijkstra` 有向矩阵均有 Binding 测试与页面证据。

### 2.5 渲染

- 无向边 `shape='edge'` 不画箭头。
- 有向边 `shape='arrow'` 保留箭头。
- 边权直接显示文字，包括 0/1/负数/大整数。
- 编辑器绑定卡可见。

### 2.6 性能

5 次固定条件：

- 100 停点：min/median/max 约 297/315/328 ms，104 snapshots。
- 1000 元素 vector：约 369/382/384 ms，1000 readable children。
- 200 点图布局：0/0/1 ms。
- 127 节点树布局：0/1/1 ms。
- 60 份程序：约 39–74 s（机器负载相关）。

## 3. 不通过项

1. **跨平台原生采集没有证据**：只在 Windows g++/GDB 验证；macOS/Linux 未接。
2. **种子 A/C 的编辑器 UI 未验收**：后端测试通过，但编辑器没有完成 A/C 的代码/数据/调用同源回放验收。
3. **三入口覆盖不足**：只有一张无向矩阵图和一棵树；有向图/邻接表/边表只有课程页 Binding 证据，没有三入口。
4. **布局漂移只有 Scene JSON 测试**，没有截图 diff。
5. **题库/编辑器前进后退没有自动化 UI 回归**，只有人工 DOM 记录。
6. **完整应用性能表缺失**：首帧、RSS、1000 停点端到端未测。
7. **题库树样例 `lc-94` 是新接入的参考代码**，不是原题库长期验证题解。
8. **G0-A06 之外的图形边界**：共享指针、同址复用已有测试，但真实 C 悬垂指针同址复用仍会合并，列为 N-05。
9. **原生测试对机器负载敏感**：全量曾出现 6 个 native/gdb 测试在并发负载下超时失败，重跑才 99/1335/3 全绿；不适合作为 1.4 发布门槛。

## 3.1 收口决策

1.4 采用“无 Native 的稳定版”：

- 正式包隐藏原生入口；主进程拒绝未授权 native 请求。
- 1.4 对外只承诺教学子集 + 稳定可视化 + 图树三入口，不再承诺任意常见 OJ 可动画。
- **OJ 通用目标保留并延期，不视为完成。**
- **G1 通过不作为稳定版关闭依据；保留 S1 数据正确、S2 IDE 全流程、S3 打包/体验三道门槛。**
- Binding 资产保留在主线。
- Native 转入 `feat/native-rnd` 研究分支，不进入 1.4 发布。
- 已有真实 g++ 编译运行（只显示输出，不生成动画）继续保留；与“原生动画采集”分开说明。

决策记录：`docs/1.4/SCOPE-DECISION-NO-NATIVE.md`。验收框架：`docs/1.4/ACCEPTANCE-S1-S3.md`。发布说明：`docs/1.4/RELEASE-NOTES-1.4.0.md`。

## 3.2 G0 no-go 事项分类

- **A 实现缺陷**：采集预算未在采集端生效、邻接表解释、空根回溯、权重精度。已定点修复，需继续回归。
- **B 产品证据缺失**：种子 A/C UI、首帧/RSS/1000 停点、部分三入口组合。补证据，不当作已通过。
- **C 平台范围**：Windows 先验证、macOS 单列。缺 macOS/Linux 不单独否定 Windows 原型，但也不能宣称跨平台。
- **D 验收方式**：人工 UI 记录不是无证据；自动化/截图 diff 是增强项，不在事后改成唯一通过路径。
- **E 新参考题解**：`lc-94` 需独立输出/结构/数据来源验证，历史长度不替代正确性证据。

## 3.3 修订复核修复

- 采集预算：`maxSnapshots` 下沉到 `gdb_snapshot.py`，编码/写日志前检查；`probeNative` 返回 `recordedSnapshots` / `recordingTruncated`。
- 邻接表：`[[2],[],[]]` 正确生成 `0->2`，不再把列号当目的节点。
- 空根：当前步 `root=nullptr` 返回 0 节点，不回退历史树；`source.stepId` 保留当前步。
- 权重精度：矩阵/边表使用原始权重文本，`9007199254740993` 不再变成 `...992`。
- Native 测试：新增 `vitest.native.config.ts` + `pnpm test:native`，文件串行、单 worker，便于区分资源竞争。
- 真实 g++ 编译运行保留，与原生动画采集分开说明。

## 4. 明确结论

- **G0 受限原型：接受并冻结。**
- **G0 产品门槛：不通过，no-go。**
- **不进入 G1 生产实现。**
- 下一阶段若继续，只能先补跨平台、种子 A/C UI、三入口覆盖和完整性能表，再重新评审 G0；不能用本报告宣布 G0 产品完成。

## 5. 复现

```powershell
pnpm typecheck
pnpm test
```

本报告对应测试基线：99 个稳定版测试文件、1335 通过、3 跳过（1338 项）；含 Native 全量 111/1354/3（1357）。

关键文档：

- `docs/1.4/G0-STATUS.md`
- `docs/1.4/THREE-ENTRY-BINDING.md`
- `docs/1.4/G0-FINAL.md`
