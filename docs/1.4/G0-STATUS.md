# G0 进度记录（1.4 原型）

日期：2026-12-04
分支：`feat/1.4-g0`
基线：v1.3.0 / `722d1df`
状态：**G0 受限原型已接受并冻结；G0 产品门槛未通过**
回归基线：99 个稳定版测试文件、1335 通过、3 跳过（1338 项）；含 Native 全量 111/1354/3（1357）；`pnpm typecheck` 通过。

## 已完成

### 1. 引擎 IPC 预算与取消

- `electron/engine-host.ts` 现在把 `maxTraceBytes` 传入 C/C++ 引擎。
- C/C++ 执行移入独立 Worker，取消时终止 Worker，不再等待同步 `runC` 返回。
- 实际 Electron 应用验证：
  - 30×30 `vector<vector<int>>`，`maxTraceBytes=64 KiB`：输出 `58`，`truncated=true`，`limitsHit=traceBytes`；
  - 50×50 运行中调用 `cancelEngine`：收到“已取消执行”；
  - 取消后立即重跑小整数程序：输出 `7`。
- 新增 `electron/cinterp-worker.ts`，构建产物 `dist/main/cinterp-worker.cjs`。

### 2. 原生 GDB 快照原型

- `engine/native/gdb.ts`：g++ `-O0 -g` 编译、GDB Python 批量断点、JSONL 快照、stdout 对照。
- `engine/native/gdb_snapshot.py`：读取调用帧、作用域变量、pretty printer children、嵌套类型与精确标量文本。
- `tests/engine/native-gdb-probe.test.ts`：
  - 标量、vector、嵌套 vector、pair、map、9007199254740993 连续快照通过；
  - 批量 stdin 与真实 stdout 通过。
- `tests/engine/native-seed-probes.test.ts`：
  - 种子 A：double 滚动 DP，`dp` 5 行，输出 `0.2000000000`；
  - 种子 B：string + vector<long long> + 超 2^53 精确值；
  - 种子 C：vector<string> + 比较器，简单函数 `cmp` 实参可见，输出 `343331`。
  - GDB 初始化前未定义 vector 会显示原始结构/异常长度；测试以有效初始化后的快照为准。

### 3. 60 份程序执行基线

- `tests/oj-compat/probes.ts`：48 份课程程序（按 11 个分类配额抽取）+ 12 份现代 STL/lambda/struct 最小程序，共 60 份。
- `tests/oj-compat/course-probes.test.ts`：g++ 17 编译、真实 stdin、逐行比较默认输出，全部通过；断言覆盖 linear/stack-queue/array-string/tree/graph/search/sort/dp/greedy/backtracking/advanced，且 DP/排序/查找均纳入。
- 现代探针覆盖 pair、map<string,vector>、set、stack、queue、priority_queue、struct 比较器、stable_sort、tuple、bitset、stringstream、array。
- 注意：这 60 份不是最终 300 份常见 OJ 程序；没有独立留出集，每组仍只跑默认输入。
- `linear/static-list` 已把 `data`/`next` 改名为 `values`/`nxt`，同步修正 `meta.ts`/`explain.md`；新增 `tests/content/static-list-naming.test.ts` 防止讲解与代码再次脱节。

### 3.1 原生快照到 Trace

- `engine/native/trace.ts`：把 GDB snapshots 转成现有 `Trace`/`Step`/`Obj`/`FrameVar` 契约。
- `createTraceView` 可读取；vector 映射为 array/matrix，标量保留精确文本。
- 增量修正：只把内容真正变化的变量放入 `dirty`，变量消失进入 `removed`；`completed` 由原生进程状态传入，不再恒真。
- 编辑器新增“原生快照”按钮：`EngineRequest.language='native'` -> native Worker -> `probeNative` -> `traceFromNativeSnapshots` -> 现有播放器。浏览器实测默认 C 单链表生成 27 步，head 面板画出 3 个节点 `10/20/30` 和 `next` 边，前进/后退可回放；截图 `docs/g0-native-list.png`。
- 默认 C 二叉树生成 12 步，TreePanel 画出根 1、左 2、右 3，共 3 个节点；截图 `docs/g0-native-tree.png`。
- GDB 快照现在跳过 `symbol.line > 当前停点行` 的未进入作用域变量；种子 C 测试改为构造并读入后的 3 字符串集合，连续 3 次稳定通过。
- `native-unavailable.test.ts` 验证 vector 声明行 unavailable、构造后 1000 个可读 child；标量错误值也计入不可读判断。
- 原生指针边界：`maxDepth` 可配，深度截断返回 `truncated` 标记并让列表/树面板显示“已截断”，截断点的标量字段仍可读、不再多画伪节点；指针对象只在内容变化时 dirty；共享指针按地址复用同一对象 id，不再误报环。
- 已知限制 N-05：真实 C 的 `free(p)` 后悬垂 `p` 仍持有地址时，`malloc` 复用同址会被当前可达性判断合并；合成用例“地址先消失再出现”可通过，G1 需引入分配代次（观测 free/malloc 或地址生命周期），G0 不宣称已解决。
- N-06 已修：深度截断不再生成两个伪节点，截断点仍保留真实节点和标量字段，面板只追加“已截断”；N-07 测试名限定为“默认 C 链表模板”。
- 仍是最小适配：单帧、无完整调用链、树/图到面板的映射未接；种子 A/C 的编辑器 UI 完整验收未完成。
- `engine/native/function-driver.ts`：为 `class Solution` + 标量/string/vector/二维 vector 生成独立 main 驱动；2 项 g++ 回归通过。ListNode/TreeNode、多方法与设计类入口未覆盖。

### 4. 图/树共享逻辑模型与场景

- `shared/semantic.ts`：邻接矩阵、邻接表、边表 -> `GraphSnapshot`；指针记录、节点池数组 -> `TreeSnapshot`。
- `shared/semanticScene.ts`：图圆环布局、树分层布局，三表示生成同一最小场景。
- `tests/shared/semantic-graph-tree.test.ts`：11 项通过（含树插入后的结构变化、重复值、1 起点、自环/零权/负权）。
- 生产图面板 `src/viz/panels/graph.ts` 已改用 semantic 适配；图/树场景共用 `SceneSvg`。
- `G0LabPage`（`?route=g0lab`）：编辑器/教学/题库三个上下文切换，展示同一图/树模型；截图 `docs/g0-lab-0.png` 至 `g0-lab-2.png`。
- 三入口首批真实 GraphBinding：课程 `graph/adj-matrix`（4 点 3 边含孤立点）、题库 `eoj-1816`（本题代码+原题样例，4 点 3 边含孤立点）、编辑器同一课程源码并使用已保存配置（4 点 3 边含孤立点）均从真实 trace 生成，`tests/shared/three-entry-binding.test.ts` 断言节点/边/方向/孤立点一致，并验证同一 run 前进/后退 stepId 稳定、Scene 不漂移。
- 证据截图：`docs/g0-binding-course-graph3.png`、`docs/g0-binding-problem-graph.png`、`docs/g0-binding-editor-graph3.png`。
- 课程树 `tree/inorder` 3 节点/根 1 截图 `docs/g0-binding-course-tree3.png`；题库新增 `lc-94` 真实题解，3 节点 TreeBinding 截图 `docs/g0-binding-problem-tree3.png`；编辑器同源码 3 节点 TreeBinding 截图 `docs/g0-binding-editor-tree3.png`。
- `tests/shared/three-entry-binding.test.ts` 同时覆盖图与树：三入口节点/边/方向、根/左右一致，runId 不同，binding 带 stepId。
- 首批证据汇总：`docs/1.4/THREE-ENTRY-BINDING.md`（数据来源、stepId、前进/后退记录、未完成项）。
- F-01/F-02 已修：无向图边不再画箭头，边权以文字直接显示；`tests/viz/scene-svg.test.ts` 覆盖 0/1/负数/大整数权重。
- F-03/F-04：编辑器绑定卡可见性修复，证据截图已带卡；`eoj-1816` 原题 4 6 样例保留为第二组，第一组标注为三入口自造样例；`EditorPage` bindingResult 已补 `savedBinding` 依赖。
- `BindingEvidence` 已接课程/题库/编辑器三入口；原算法/题库主面板仍各自构建，未全部改为读取同一 Binding。

### 5. G0 测量

`tests/oj-compat/g0-measurements.test.ts`（Windows，GCC 13.2.0 / GDB 11.2）：

| 指标 | 结果 |
|---|---:|
| 种子 A/B/C 单次原生采集 | 约 1.8–2.9 s |
| 100 次循环停点（5 次） | min/median/max 297/315/328 ms，104 snapshots |
| 1000 元素 vector（5 次） | min/median/max 369/382/384 ms，初始化后 1000 个可读 children，truncatedChildren=false |
| 200 点 / 200 边图布局（5 次） | 0/0/1 ms |
| 127 节点树布局（5 次） | 0/1/1 ms |
| 60 份程序 g++ 编译+运行 | 约 39–74 s（机器负载相关） |
| 50×50 取消（发起后 10 ms 取消） | 约 90 ms 收到“已取消执行” |

这些是原型测量，不是完整应用首帧、RSS、取消延迟或 1000 停点验收。

## G0 阶段结论（2026-12-04）

**受限原型接受并冻结；G0 产品门槛不通过（no-go）。**

完整收口报告：`docs/1.4/G0-FINAL.md`。

- 执行路线可行：60 份程序、种子 A/B/C、函数式驱动、真实 stdout。
- 结构化观察部分可行：GDB 连续快照、精确值、基础 STL；但未接入生产 NativeTraceProvider。
- 动画清晰已有图/树三入口真实 Binding 首批证据；种子 A/C 的代码/数据/调用同源回放仍未验收。
- 性能已有 5 次重复原型数字，不是完整应用首帧/RSS/1000 停点/大图性能。
- 编辑器已出现原生按钮，默认 C 链表/二叉树均能画出结构；图/树三入口 Binding 首批已接，种子 A/C 编辑器 UI 仍未验收。
- 图/树三入口 Binding 首批已接；树前进/后退专项、种子 A/C UI 和跨平台仍未完成。

复核后已修：

- `static-list` 的 `data/next` -> `values/nxt` 已同步到 meta/explain，并加防回归测试。
- G-1：GDB 快照跳过未进入作用域变量；种子 C 改为构造并读入后的 `{31,33,34}`，连续 3 次通过。
- G-2：不可读判断同时检查 value/display，长度 >1e7/<0、null storage、初始化前声明行都标 unavailable；1000-int 声明行 unavailable、构造后 1000 readable 有测试。
- G-3：原生指针按 `@panel` 最小解引用，默认 C 链表 head 面板显示 3 节点和 next 边，播放器前进/后退正常；默认 C 二叉树 TreePanel 显示根/左右 3 节点。
- 原生边界：深度截断有 `truncated` 标记，指针只在变化时 dirty，共享指针按地址复用不误报环；同址复用的悬垂指针场景仍是 N-05 已知限制。
- 新增 `tests/oj-compat/native-toolchain.test.ts`：g++/gdb 缺失时直接失败，避免原生批次被静默 skip 后套件仍绿。
- `maxSnapshots` 与 `maxChildren` 已拆开，1000 元素不再被 300 上限截断；编码器把初始化前/不可读容器标为 `unavailable`，不再返回 N 个错误占位。
- Native Trace 只把变化对象标 dirty，变量消失进入 removed，completed 不再恒真。
- 生产图面板支持 `loops`/`n` 选项；边表无 n 时仍保留最大编号+1 兼容推断。

G0 收尾建议：以“受限原型”保留 Native 路线；进入 G1 前先完成树前进/后退专项、种子 A/C 编辑器 UI 和跨平台固定条件性能表。
