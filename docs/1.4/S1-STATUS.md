# S1 实施与自测状态

日期：2026-12-05  
复验基线：`95edd90`（独立复验未通过：S1-R05-F1 / S1-R09-F1 / S1-05-05-F1）  
本轮修复提交：`<hash>`（由后续 docs 提交回填）  
阶段：S1 数据与展示正确  
性质：开发自测，不是独立验收通过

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
- N/A：1（节点池数组树，冻结范围排除）
- UNVERIFIED：1（S1-05-09：127 节点树 / >50 点图 / >40 层深树，未取该规模证据）
- FAIL：0

## 3. 四个需要说明的判定

- S1-05-05 保留 PASS，但证据已从“节点数 + caption”升级为“几何不重叠 + 真实 UI 量测”；
  更大规模另立 S1-05-09 并保持 UNVERIFIED，不并入 PASS。
- S1-05-06/07/08 是新增的规模专项（31 节点宽树 / 40 层单链 / 50 点图），各自有几何断言与 UI 证据。
- S1-R05-F1、S1-R09-F1 作为独立行计入，避免把复验缺陷混进原 R05/R09 行而看不出关闭情况。
- UI 证据分“本轮”与“前批次”：本轮只重拍与三项修复相关的截图，其余沿用 `95edd90` 前批次，
  独立复验应重新构建后重拍。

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

本轮重新构建：`node scripts/build.mjs`（主进程 + renderer），UI 证据全部来自该构建。

## 5. UI 证据（本轮）

采集脚本：`scripts/s1-shots.mjs`（隔离 `--user-data-dir`、注入式工程、渲染进程操作记录）。

- 31 节点宽树：`docs/s1-31-node-tree.png` + `.json`（1:1，31 节点/0 重叠/44×28.7px/12px/无省略号）
- 31 节点宽树全览：`docs/s1-31-node-tree-fit.png` + `.json`（43%）
- 单链深树 40 层：`docs/s1-deep-chain-tree.png` + `.json`（794×3510，纵向滚动）
- 单链深树全览：`docs/s1-deep-chain-tree-fit.png` + `.json`（12%）
- 50 点图：`docs/s1-50-node-graph.png` + `.json`（50 点 50 边，0 重叠）
- 50 点图全览：`docs/s1-50-node-graph-fit.png` + `.json`（46%）
- 同名树身份绑定：`docs/s1-r05-identity-binding.png` + `.json`（2 节点·根 1，无错误框）
- 整数矩阵 + 用户 `a_size`：`docs/s1-r09-int-matrix.png` + `.json`（`a · 2×2`，4 格）
- 字符串容器：`docs/s1-r09-string-vector.png` + `.json`（`2 个字符串`，`[0] alpha`、`[1] ""`）
- 跨作用域同名：`docs/s1-r09-cross-scope.png` + `.json`（strings 1 项 + matrix 2×2 并存）
- 汇总：`docs/s1-shots-summary.json`

前批次证据（未重拍）：`docs/g0-binding-*.png`、`docs/g0-s1-strings-*.png`。

## 6. 限制

- 节点池树、父数组、多叉树、森林未实现，N/A。
- 长字符串是完整多行显示，不是可点击展开/比较器视图。
- 更大规模（127 节点树等）未验证，S1-05-09 保持 UNVERIFIED。
- 深树“全览”只有形状可辨（12%）；阅读需 1:1 + 滚动。
- 节点标签超过约 4 字符仍会被 `clip()` 截断；本轮样例为 1–2 字符。
- 编辑器无手动 `bindingId` 入口；保存的结构配置不含 bindingId，同名重绑未复验。
- 三入口截图沿用前批次；独立复验仍应重新构建并重拍。
- S2 IDE 全流程、S3 打包/性能/用户任务未做。

## 7. 结论

**S1 三项收尾修复与自测完成，可提交独立复验。**

不得写成“S1 独立验收通过”，不得自动进入 S2 或发布。
