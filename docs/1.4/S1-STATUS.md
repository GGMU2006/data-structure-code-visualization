# S1 实施与自测状态

日期：2026-12-05（2026-12-06 补证据轮 + 独立验收）  
复验基线：`95edd90`（独立复验未通过：S1-R05-F1 / S1-R09-F1 / S1-05-05-F1）  
本轮修复提交：`39c6515`；证据构建提交：`eaf5379`；验收快照：`ce7a411`（tag `s1-pass-ce7a411`）  
阶段：S1 数据与展示正确 —— **独立验收通过（含两条条件，见第 7 节）**  
性质：开发自测 + 独立验收记录；S2/S3 未验收

## 0. 2026-12-06 补证据轮（复验方 5 项要求）

详见 `docs/1.4/S1-EVIDENCE-SUPPLEMENT-2026-12-06.md`。摘要：

- 用 `eaf5379` **重新构建**后重拍三入口：`docs/s1-entry-{course,problem,editor}-{graph4,tree3}.png`
  （图 4 点/3 边/孤立点 3，step 126/118/126；树 3 节点·根 1，step 108/116/108）。
- 重拍长字符串：`docs/s1-strings-long.png`（63+45 字符分 3 段，`chipClipped=0`）。
- 保存配置的同名重绑做了实测：面板身份可绑；保存配置只存变量名，跨帧同名歧义报错
  （`第 15 步变量 root 在多个调用帧中出现，请指定 bindingId`），归 S2-01 已知限制，
  证据 `docs/s1-saved-binding-samename.png`。
- 文档口径：补“播放条 visibleIndex ≠ Binding stepId”的映射说明；S1-R05 的 UI 行区分
  “自动消歧截图”与“API 显式 ID 单测”。
- S1-05-09 处置：在范围冻结里声明可读性规模上限（≤31 节点树 / ≤50 点图 / ≤40 层深链），
  该行由 UNVERIFIED 改为 **N/A（范围冻结）**，不再吊着未验证。

## 1. 本轮修复（复验三项）

详细报告：`docs/1.4/S1-RECHECK-FIXES-2026-12-05.md`

- **S1-R05-F1 变量身份传播**：`variableBindingId` 贯穿当前对象查找与历史回退；
  指定身份后不再按名字重新解析，身份不存在时明确失败而不是回退到同名变量；
  编辑器/题库推断绑定改为传 `variableName + variableBindingId`。
  测试 `tests/shared/binding-identity.test.ts`（7 例，断言 rootId/label/status/stepId）。
- **S1-R09-F1 字符串容器识别**：降级器产出 `{file,line,name,logicalType,sizeName}`
  转换元数据，执行器按声明位置绑定到具体容器（`FrameVar.logicalType` + 对象 `tag=stringVector`
  + 长度伴随绑定 `sizeBindingId`）；`inferPanels` 删除 `*_size` 名字扫描；
  strings 面板优先按绑定身份取长度。测试 `tests/viz/infer-panels-container-type.test.ts`（6 例）。
- **S1-05-05-F1 大结构可读性**：`treeScene` 改为按子树宽度分配槽位（最小 22px 间距、
  画布按包围盒扩张、单侧孩子保留左右），`graphScene` 半径按节点数扩张（相邻弧长 ≥54px）；
  `SceneSvg` 对大场景按 1:1 输出（`scene--fixed`，不再被 `max-height:320px` 压扁）；
  结构绑定卡片新增 `−/当前%/+/全览` 与“画布 W×H · 观察 N%”。测试 `tests/viz/s1-observation.test.ts`。

R01–R04、R06–R08、R10 的实现与证据不变，本轮随定向回归一起重跑。

## 2. S1 清单结果

完整清单：`docs/1.4/S1-CHECKLIST.md`（实现/测试证据与 UI 证据分列）。

- 33 行
- PASS：31
- N/A：2（节点池数组树；更大规模 127 节点树 / >50 点图 / >40 层深树，均因范围冻结排除）
- UNVERIFIED：0
- FAIL：0

## 3. 五个需要说明的判定

- S1-05-05 保留 PASS，但证据已从“节点数 + caption”升级为“几何不重叠 + 真实 UI 量测”；
  更大规模另立 S1-05-09，按 2026-12-06 的范围冻结声明改为 N/A，不并入 PASS。
- S1-05-06/07/08 是新增的规模专项（31 节点宽树 / 40 层单链 / 50 点图），各自有几何断言与 UI 证据。
- S1-R05-F1、S1-R09-F1 作为独立行计入，避免把复验缺陷混进原 R05/R09 行而看不出关闭情况；
  S1-R05 行把“UI 自动消歧截图”和“API 显式 ID 单测”分开写，两者不能互相替代。
- UI 证据分“本轮”与“前批次”：本轮已重拍三入口与长字符串，其余（S1-01-03、S1-02-01/02、
  S1-04-04）仍是前批次，独立复验应重新构建后重拍。
- 播放条位置与 `stepId` 不是同一编号（可见步 vs 原始 trace 下标），清单“证据口径”已写明，
  `*.json` 同时记录两者，跨报告对照以 `stepId` 为准。

## 4. 测试

定向 S1 回归（29 文件，含本轮新增 2 个文件）：

```text
29 files / 149 tests passed
```

全量（含 Native 研究测试，不作为稳定版分母）：

```text
113 files / 1370 passed / 3 skipped (1373)
node node_modules/typescript/bin/tsc --noEmit 通过
```

Native 串行单独执行：

```text
10 files / 17 tests passed
```

2026-12-06 补证据轮未改产品代码，仍重跑 typecheck 与定向/全量测试，结果同上。

本轮重新构建：`node scripts/build.mjs`（主进程 + renderer），UI 证据全部来自该构建。

## 5. UI 证据（本轮）

采集脚本：`scripts/s1-shots.mjs`（11 张）、`scripts/s1-entry-shots.mjs`（7 张）；
隔离 `--user-data-dir`、注入式工程、渲染进程操作记录。

- 31 节点宽树：`docs/s1-31-node-tree.png` + `.json`（1:1，31 节点/0 重叠/44×28.7px/12px/无省略号）
- 31 节点宽树全览：`docs/s1-31-node-tree-fit.png` + `.json`（43%）
- 单链深树 40 层：`docs/s1-deep-chain-tree.png` + `.json`（794×3510，纵向滚动）
- 单链深树全览：`docs/s1-deep-chain-tree-fit.png` + `.json`（12%）
- 50 点图：`docs/s1-50-node-graph.png` + `.json`（50 点 50 边，0 重叠）
- 50 点图全览：`docs/s1-50-node-graph-fit.png` + `.json`（46%）
- 同名树身份绑定：`docs/s1-r05-identity-binding.png` + `.json`（2 节点·根 1，无错误框，自动消歧）
- 整数矩阵 + 用户 `a_size`：`docs/s1-r09-int-matrix.png` + `.json`（`a · 2×2`，4 格）
- 字符串容器：`docs/s1-r09-string-vector.png` + `.json`（`2 个字符串`，`[0] alpha`、`[1] ""`）
- 跨作用域同名：`docs/s1-r09-cross-scope.png` + `.json`（strings 1 项 + matrix 2×2 并存）
- 长字符串：`docs/s1-strings-long.png` + `.json`（63+45 字符分 3 段，`chipClipped=0`）
- 三入口图：`docs/s1-entry-course-graph4.png`、`-problem-graph4.png`、`-editor-graph4.png` + `.json`
  （4 点/3 边/孤立点 3，step 126/118/126）
- 三入口树：`docs/s1-entry-course-tree3.png`、`-problem-tree3.png`、`-editor-tree3.png` + `.json`
  （3 节点·根 1，step 108/116/108）
- 保存配置同名重绑实测：`docs/s1-saved-binding-samename.png` + `.json`（面板身份可绑；
  保存配置后报“多个调用帧中出现，请指定 bindingId”）
- 汇总：`docs/s1-shots-summary.json`、`docs/s1-entry-shots-summary.json`

前批次证据（未重拍）：`docs/g0-binding-*.png`、`docs/g0-s1-strings-*.png`。

## 6. 限制

- 节点池树、父数组、多叉树、森林未实现，N/A。
- 长字符串是完整多行显示（分段），不是可点击展开/比较器视图。
- 更大规模（127 节点树等）按范围冻结不在本版声明内（N/A）；布局仍不会互相覆盖，但无承诺与证据。
- 深树“全览”只有形状可辨（12%）；阅读需 1:1 + 滚动。
- 节点标签超过约 4 字符仍会被 `clip()` 截断；本轮样例为 1–2 字符。
- 编辑器无手动 `bindingId` 入口；**保存的结构配置不含 bindingId**，同名跨帧时会歧义报错，
  归 S2-01 处理（证据见限制与补充轮文档）。
- 三入口只覆盖无向矩阵图与指针树；有向/邻接表/边表未三入口覆盖。
- 前批次截图（S1-01-03、S1-02-01/02、S1-04-04）独立复验仍应重新构建并重拍。
- S2 IDE 全流程、S3 打包/性能/用户任务未做。

## 7. 独立验收结果（2026-12-06）

**S1 通过**（在冻结范围与两条条件下）。快照 `ce7a411`，tag `s1-pass-ce7a411`。

- 报告：`CODEVERSE_1_4_S1_ACCEPTANCE_REPORT_ce7a411_20261206-0316.txt`（仓库父目录，未入库）
- 独立复跑：定向 11 文件 / 60 测试、全量 113 / 1370 / 3、Native 串行 10 / 17、`tsc --noEmit` 0；
  三入口 stepId 126/118/126、108/116/108 与开发记录逐字一致。
- 两条通过条件（必须延续）：
  1. **范围冻结延续到 S3**：本版可读性只声明 ≤31 节点指针树、≤50 点图、≤40 层单链深树；
     127 节点等为 N/A。S3 发布说明/支持矩阵若对外声明更大规模，本 tag 的 S1 证据不覆盖。
  2. **保存配置的 bindingId 归 S2-01**：`codeverse:binding:*` 只存变量名，同名跨帧保存后会报
     “第 N 步变量 root 在多个调用帧中出现，请指定 bindingId”，重跑不恢复。
     1.4 发布说明不得承诺“保存结构配置后同名变量仍精确重绑”。
- 本 tag 只覆盖 S1；S2（IDE 全流程）、S3（打包/性能/用户任务）未验收，不据此宣布可发布。

## 8. 验收遗留（不阻塞 S1，登记在案）

| 项 | 级别 | 处置 |
|---|---|---|
| 保存结构配置不含 bindingId（D.1） | P2 | 归 S2-01：保存时带 bindingId 或提供同名选择；发布说明先写限制 |
| S1-01-03 超 2^53 权重、S1-02-01/02 邻接表/带权无向的 UI 仍是前批次（D.2） | P3 | S3 前用当前构建补拍；数据/测试已被独立复现 |
| 未声明/退出作用域的树根报错文案“第 N 步找不到树根 root”（D.3） | P3 | 建议改为“尚未声明/已退出作用域”；需同步 `binding-identity` 等断言 |
| 三入口仅覆盖无向矩阵图与指针树（D.5） | P3 | 清单已按“仅声明有证据的组合”处理 |
| 节点标签 >4 字符仍被 `clip()` 截断（D.6） | P3 | 与长标签样例一起在 S3 前评估 |

## 9. 结论

**S1 通过（独立验收，ce7a411 / tag `s1-pass-ce7a411`，含上述两条条件）。**

S2 另行启动；S2-01 首先处理保存配置的 bindingId。不得据 S1 通过宣布 1.4 可发布。

## 10. 结案后补记（2026-12-06，tag 之后）

本节是 tag 之后的进展，不修改上面的验收记录：

- **D.1 已实现**（S2-01 第一项）：配置保存 `variableBindingId`，读回优先按身份解析；
  身份失效时名字唯一则按名回退并在 UI 标注，同名歧义明确报错并提示重选。
  测试 `tests/editor/binding-resolve.test.ts`、`tests/editor/binding-config-schema.test.ts`；
  UI `docs/s2-01-config-bindingid.png`、`-fallback.png`、`-ambiguous.png`。待 S2 独立验收。
- **D.3 已修**：找不到变量时改为“（可能尚未声明或已退出作用域）”，
  证据 `docs/s1-post-d3-root-not-found.png`。
- **D.2 部分补拍**：S1-02-02 带权无向图当前构建 UI 已补（`docs/s1-post-02-02-weighted-undirected.png`，
  10/15/30、无箭头）。S1-02-01（邻接表）确认**当前三入口无 adjList 表示法入口**，
  只有函数级证据；S1-01-03 的超 2^53 权重无法由真实程序产生（引擎按 S1-01-02 拒绝），
  精确文本只能夹具验证。两项都写入 `docs/1.4/SUPPORT-MATRIX-1.4.md`，不再声称有对应 UI 截图。
- 新增 `docs/1.4/SUPPORT-MATRIX-1.4.md`（S3-03 的核对实体）与 `docs/1.4/S2-STATUS.md`。
