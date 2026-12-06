# S1 验收清单（1.4 无 Native 稳定版）

冻结日期：2026-12-05（2026-12-06 补证据与口径，未改必验范围）  
基线：`95edd90` 复验反馈后的修复提交 `39c6515`，证据来自 `eaf5379` 构建（逐提交见 `docs/1.4/S1-STATUS.md`）  
性质：逐项 PASS 为开发自测结论；整体已于 `ce7a411` 独立验收通过（含两条条件，见“结论”）  
证据分列：`实现/测试证据` 为代码级与自动化测试；`UI 证据` 为实际构建里的截图/操作记录。

## 范围冻结

1.4 只承诺：

- 解释器教学子集：C/C++ 基础类型、字符串、vector、简单 struct/指针、已支持的控制流。
- 图：邻接矩阵、无权邻居 ID 邻接表、带 u/v/w 的边表。
- 树：指针/对象式二叉树（left/right 或 lchild/rchild）。
- 三入口：课程、题库、编辑器。
- **可读性规模上限（2026-12-06 声明）**：≤31 节点指针树、≤50 点图、≤40 层单链深树。
  更大规模（127 节点树、>50 点图、>40 层深树）不在本版声明内，也不作为 S1 分母。

明确不承诺/不在 S1 分母：

- 完整 int64、BigInt、任意常见 OJ C++。
- 节点池数组树、父数组、多叉树、森林。
- 前向星、复杂嵌套带权邻接表。
- 超出上面可读性规模上限的大结构（布局仍有最小间距保护，但无本版承诺与证据）。
- Native 动画采集、跨平台采集。
- 完整 IDE 流程（S2）、打包/性能/用户测试（S3）。

## 证据口径

- `UI（本轮）`：`eaf5379` 重新 `node scripts/build.mjs` 后，用隔离 `--user-data-dir` 采集的
  `docs/s1-*.png`、`docs/s1-entry-*.png` 与同名 `docs/s1-*.json` 操作记录
  （脚本 `scripts/s1-shots.mjs`、`scripts/s1-entry-shots.mjs`）。
- `UI（前批次）`：`95edd90` 及更早批次截图，尚未重拍；独立复验应重新构建后重拍。
- `不适用`：该项是引擎/数据层结论，或已由范围冻结排除。
- 截图只能证明显示存在，不能单独证明“动画有帮助”；大结构项另附几何量测。
- **播放条位置 ≠ stepId**：播放条显示过滤后的可见步序号（`visibleIndex+1 / totalVisible`），
  Binding 的 `stepId` 后缀是原始 trace 下标，两者一般不等（例：31 节点树播放条 `0256 / 0257`，
  同一步 `stepId=…:316`）。`*.json` 同时记录 `visibleIndex` 与 `stepId`，对照请以 `stepId` 为准。

## 用例与状态

状态：PASS / FAIL / UNVERIFIED / N/A。统计：33 行，PASS 31，N/A 2，UNVERIFIED 0，FAIL 0。  
`N/A` 仅因上面冻结范围，不因失败移出。

| ID | 用例 | 预期 | 实现/测试证据 | UI 证据 | 状态 |
|---|---|---|---|---|---|
| S1-01-01 | 已支持 vector 程序输出/中间值对照 | 与解释器/编译器一致 | `tests/engine/cpp-vector-subset.test.ts`、`vector-variants.test.ts` | 不适用（引擎数值层） | PASS |
| S1-01-02 | 超 2^53 整数范围外 | 明确拒绝，不生成伪动画 | `tests/engine/d01-integer-range.test.ts` | 不适用 | PASS |
| S1-01-03 | 展示层精确权重文本 | `9007199254740993` 不舍入 | `binding-correctness.test.ts`、`scene-svg.test.ts` | UI（前批次）：`docs/g0-binding-course-graph3-weighted.png` 只覆盖 10/15/30；超 2^53 仅夹具 | PASS |
| S1-01-04 | 浮点格式/容差 | 固定精度、明确容差 | `s1-float.test.ts`：0.333333，容差 5e-7 | 不适用 | PASS |
| S1-02-01 | 无权邻接表 `[[2],[],[]]` | 0→2，保留 1/2 孤立点 | `binding-correctness.test.ts`、`adj-list-real.test.ts` | UI（前批次）：`docs/g0-binding-editor-graph3.png` | PASS |
| S1-02-02 | 无向 3 点权重 10/30/15 | 无箭头、权重文字可见 | `scene-svg.test.ts` | UI（前批次）：`docs/g0-binding-course-graph3-weighted.png` | PASS |
| S1-02-03 | 有向矩阵 zero/negative/noEdge | 方向、0 权、负权、哨兵正确 | `s1-graph-combo.test.ts` 最终 SVG | 不适用（夹具 SVG） | PASS |
| S1-02-04 | 边表 u/v/w + 显式 n | 字段映射、孤立点保留 | `binding-course.test.ts`、`problem-isolate-binding.test.ts` | UI（本轮）：`s1-entry-*-graph4.png` 覆盖孤立点 3；边表见前批次 | PASS |
| S1-02-05 | 有向平行边 | 每条边保留，不按端点覆盖 | `semantic-graph-tree.test.ts` | 不适用 | PASS |
| S1-02-06 | 空图/自环/无效端点 | 明确诊断，不静默丢 | `semantic-graph-tree.test.ts` | 不适用 | PASS |
| S1-03-01 | 指针树根/左右/单侧/重复值/0 | 结构正确，值 0 不作空 | `semantic-graph-tree.test.ts`、`binding-course.test.ts` | UI（本轮）：`s1-entry-course-tree3.png`（根 1、根左空、根右 2、2 左 3）；`s1-r05-identity-binding.png` | PASS |
| S1-03-02 | 节点池数组树 | 1.4 未声明支持 | 范围冻结 | 范围冻结 | N/A |
| S1-03-03 | 当前空根 | 0 节点，source 当前步 | `binding-correctness.test.ts` | 不适用 | PASS |
| S1-03-04 | 变量退出作用域/无效引用/不可读 | 历史参考显式；无效失败，不冒充当前 | `binding-correctness.test.ts`、`binding-identity.test.ts` | UI（本轮）：`*.json` 记录 `historical=false`、请求步/来源步；历史态见前批次 | PASS |
| S1-03-05 | 环/共享子节点 | 诊断，不无限递归/伪装树 | `semantic-graph-tree.test.ts` | 不适用 | PASS |
| S1-04-01 | 63/64、127/128 检查点跳步 | 与逐步重建一致 | `tests/shared/trace-checkpoints.test.ts` | 不适用 | PASS |
| S1-04-02 | 删除/重建、旧矩阵快照 | 删除后不可见，旧快照不被改写 | `trace-checkpoints.test.ts` | 不适用 | PASS |
| S1-04-03 | 同一 run 前进/后退 stepId | 回到同一步 stepId 一致，Scene 不漂移 | `three-entry-binding.test.ts` | UI（本轮）：`*.json` 记录拖动后的 `visibleIndex` 与 `stepId`（两者编号不同，见证据口径） | PASS |
| S1-04-04 | 同名块变量/嵌套调用身份 | 绑定到 main 帧，不串内层 | `binding-correctness.test.ts` | UI（前批次）：`docs/g0-binding-*-tree3.png` | PASS |
| S1-05-01 | vector/string 逻辑值 | 不默认显示字符槽/实现字段 | `string-panel.test.ts`、`infer-panels-container-type.test.ts` | UI（本轮）：`docs/s1-r09-string-vector.png`（`[0] alpha`、`[1] ""`） | PASS |
| S1-05-02 | 矩阵空行/不规则行/坐标 | 保留空行、缺失格不补零 | `matrix-dimensions.test.ts`、`vector-d1/d3` | UI（本轮）：`docs/s1-r09-int-matrix.png`（2×2 坐标 0/1 表头） | PASS |
| S1-05-03 | 长字符串可读 | 多行完整显示，最终 SVG 无省略号 | `string-panel.test.ts`（63 字符分段） | UI（本轮）：`docs/s1-strings-long.png`（63+45 字符分 3 段，`chipClipped=0`） | PASS |
| S1-05-04 | 图方向/权重、树层次左右 | 方向正确、权重可见、左右准确 | `semantic-graph-tree.test.ts`、最终树 SVG | UI（本轮）：`s1-entry-*-graph4.png`（箭头/边）、`s1-entry-*-tree3.png`（L/R） | PASS |
| S1-05-05 | 大结构观察范围提示 | 总量与观察范围明确 | `s1-observation.test.ts`（caption 含“画布 W×H”） | UI（本轮）：三个规模的“画布 … · 观察 …%”头 + `全览` | PASS |
| S1-05-06 | 31 节点宽树不重叠且可读 | 0 矩形相交、最小间距≥60、标签不被截断 | `s1-observation.test.ts`（几何断言 + `scene--fixed`） | UI（本轮）：`s1-31-node-tree.png`（44×28.7、0 重叠、12px、无省略号）、`s1-31-node-tree-fit.png`（43% 全览） | PASS |
| S1-05-07 | 真正的单链深树（40 层） | 0 相交、无负坐标、纵向可滚动/可全览 | `s1-observation.test.ts`（60 层几何断言） | UI（本轮）：`s1-deep-chain-tree.png`（794×3510，滚动区 3530）、`-fit.png`（12%） | PASS |
| S1-05-08 | 50 点图不重叠 | 0 相交、50 点 50 边、相邻中心距>44 | `s1-observation.test.ts` | UI（本轮）：`s1-50-node-graph.png`、`-fit.png`（46% 全览） | PASS |
| S1-05-09 | 更大规模（127 节点树 / >50 点图 / >40 层深树） | 本版不声明该规模 | 范围冻结第 5 条；布局仍有最小间距保护 | 未采集（不在声明内） | N/A |
| S1-R05-F1 | 变量身份传播（自动消歧 + 显式 ID） | 自动：同名面板各自绑定；显式：按 ID 精确命中，不回退 | 单测/API：`tests/shared/binding-identity.test.ts`（7 例，断言 rootId/label/status/stepId） | UI（本轮，**自动消歧**）：`s1-r05-identity-binding.png`（同名 root，取 main 的 root，2 节点·根 1）；UI 无手动输入 bindingId 的入口 | PASS |
| S1-R09-F1 | 字符串容器识别改用转换元数据 + 容器身份 | `int[][]`/`char[][]` 配用户 `_size` 仍为矩阵；跨作用域同名各自正确 | `tests/viz/infer-panels-container-type.test.ts`（6 例） | UI（本轮）：`s1-r09-int-matrix.png`、`s1-r09-string-vector.png`、`s1-r09-cross-scope.png` | PASS |
| S1-06-01 | 图三入口真实点击 | 课程/题库/编辑器同结构 | `three-entry-binding.test.ts`、`problem-*-binding.test.ts` | UI（本轮）：`s1-entry-course-graph4.png`、`s1-entry-problem-graph4.png`、`s1-entry-editor-graph4.png`（4 点/3 边/孤立点 3，step 126/118/126） | PASS |
| S1-06-02 | 树三入口真实点击 | 课程/题库/编辑器同结构 | 同上（树） | UI（本轮）：`s1-entry-course-tree3.png`、`s1-entry-problem-tree3.png`、`s1-entry-editor-tree3.png`（3 节点·根 1，step 108/116/108） | PASS |
| S1-06-03 | 表示法三入口矩阵 | 仅声明实际有证据的组合 | 图：矩阵；树：指针树；节点池 N/A | 同 S1-06-01/02 本轮截图 | PASS |

## 限制

- 节点池树、父数组、多叉树、森林未实现，N/A。
- 纯 Trace 夹具与真实 UI 证据分层记录；夹具不替代 UI。
- 大结构只验证 31 节点宽树、40 层单链、50 点图三种规模；更大规模按范围冻结不声明（N/A），
  布局仍不会互相覆盖，但本版不给可读性承诺。
- 深树“全览”会把节点缩到 12%（仅形状浏览）；1:1 时需要滚动，31 节点树可见窗约占画布 45%。
- 节点标签超过约 4 字符仍会被 `SceneSvg.clip()` 截断；本轮样例外标签为 1–2 字符。
- 编辑器 UI 不提供手动输入 `variableBindingId` 的入口，只用面板自带身份自动绑定。
- **保存的结构配置只存变量名，不含 bindingId**：两个同名变量跨帧共存时，保存配置后按名字解析会
  歧义报错（实测 `第 15 步变量 root 在多个调用帧中出现，请指定 bindingId`，
  证据 `docs/s1-saved-binding-samename.png`）。归 S2-01 处理（配置带身份或提供选择）。
- 三入口只覆盖无向矩阵图与指针树；有向/邻接表/边表未三入口覆盖。
- `UI（前批次）` 项（S1-01-03、S1-02-01/02、S1-03-01 部分、S1-04-04）独立复验时应重新构建重拍。
- S1-02-01 的 UI 截图实际是矩阵样例：邻接表（adjList）表示法当前没有三入口入口，
  该行只有函数级/测试级证据。S1-02-02 已于 2026-12-06 补拍当前构建
  （`docs/s1-post-02-02-weighted-undirected.png`）；见 `docs/1.4/SUPPORT-MATRIX-1.4.md` §4。
- S1-01-03 的 9007199254740993 权重无法由真实程序产生（引擎按 S1-01-02 明确拒绝），
  精确文本展示仅为夹具级证据，不存在对应的当前构建 UI 截图。
- 本清单逐项 PASS 是开发自测结论；整体已独立验收通过（`ce7a411` / tag `s1-pass-ce7a411`，含两条条件），
  但 S2/S3 仍未验收，不能据此宣布 1.4 可发布。

## 结论

> tag 之后另有补记：`docs/1.4/S1-STATUS.md` §10 记录 D.1/D.2/D.3 的后续进展
> （D.1 由 S2-01 实现、D.3 已修、D.2 补拍一张 + 两项确认 UI 不可达）。
> 本清单的 33 行与统计仍对应 `ce7a411` 验收快照，不随 tag 后改动作废。

**S1 通过**（独立验收，快照 `ce7a411` / tag `s1-pass-ce7a411`，含两条条件）：
`CODEVERSE_1_4_S1_ACCEPTANCE_REPORT_ce7a411_20261206-0316.txt`。

两条条件（必须延续）：

1. 范围冻结延续到 S3：本版可读性只声明 ≤31 节点指针树、≤50 点图、≤40 层单链深树；
   127 节点等为 N/A。S3 发布说明/支持矩阵若声明更大规模，本 tag 的 S1 证据不覆盖。
2. 保存配置的 bindingId 归 S2-01；1.4 发布说明不得承诺“保存结构配置后同名变量仍精确重绑”。

S2（IDE 全流程）、S3（打包/性能/用户任务）未验收，不据此宣布 1.4 可发布。
