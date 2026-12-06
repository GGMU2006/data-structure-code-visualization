# S1 三项收尾修复与自测（95edd90 复验反馈）

日期：2026-12-05  
输入：`CODEVERSE_1_4_S1_RECHECK_95edd90_2026-12-05.txt` 与同目录 `..._PROBES_...`  
基线：`95edd90`（本轮改动前的 HEAD，工作区干净）  
性质：开发自测；不是独立复验，也不构成 S1 通过结论

本轮只处理复验留下的三项：S1-R05-F1（变量身份）、S1-R09-F1（字符串容器识别）、S1-05-05-F1（大结构观察）。
未扩展 STL、未恢复 Native 产品化、未进入 S2/S3、未推送/合并/发布、未操作真实用户数据。

> 后续（2026-12-06）：本报告之后又做了补证据轮（`docs/1.4/S1-EVIDENCE-SUPPLEMENT-2026-12-06.md`），
> 并在 `ce7a411` 通过独立验收（tag `s1-pass-ce7a411`，见 `S1-STATUS.md` 第 7 节）。
> 本文件第 5、6 节的“未验证/不宣称通过”只描述当时状态，保留作审计记录。

## 1. S1-R05-F1 变量身份传播

复验现象：`variableBindingId` 只用于首轮检查，`latestVariableObject()` 又按名字解析，
调用 `treeBindingFromTrace(..., {variable:'root', variableBindingId:'inner'})` 仍报“存在多个同名绑定”。

位置与原因：`shared/binding.ts` 的 `variableAt()` 接受 `bindingId`，但 `variableObject()` /
`latestVariableObject()` 不带该参数；`graphBindingFromTrace` 与 `treeBindingFromTrace` 都用
`latestVariableObject(trace, index, variable)` 收口，身份在第二步被丢弃。

修复：
- `variableAt()` 在指定 `bindingId` 时只按身份过滤：命中即返回，不再按名字消歧；
  若该 `bindingId` 对应的变量名与请求名不一致，明确失败（防止把同帧另一个变量当目标）。
- `variableObject()` / `latestVariableObject()` 增加 `bindingId` 参数，历史回退只按**同一身份**向前找。
- 两个 Binding 改为：当前步按身份命中且引用有效时直接取该对象（`resolveRequestedObject`）；
  只有当前步没有该身份时才回退历史；指定身份在整条轨迹都不存在时抛出
  “找不到 bindingId=… 的树根/图变量（指定身份不存在，不回退到同名变量）”。
- 编辑器/题库的推断绑定改为传 `variableName + variableBindingId`（此前传 `panel.id`，
  同名面板的 id 带 `#bindingId` 后缀，必然解析失败）。

覆盖与断言（`tests/shared/binding-identity.test.ts`，7 例，全部断言最终对象 id 与内容）：
| 场景 | 断言 |
|---|---|
| 同帧同名树 | `inner` → `rootId=2`、label=20；`outer` → `rootId=1`、label=10；status=current |
| 同帧同名图 | `ga` → 2 条边；`gb` → 0 条边、2 点 |
| 跨帧同名 + 历史跳步 | 在第 2 步请求第 0 步的 `keep` → `rootId=5`、label=100、status=historical、stepId=`jump:0`；同一 trace 请求 `fresh` → `rootId=6`、current |
| 指定 ID 不存在 | 树/图都抛 `bindingId=missing`，绝不回退到同名对象 |
| bindingId 与名字不一致 | 抛“对应变量 root，与请求的 other 不一致” |
| 当前引用失效 | 抛“不可读取或已失效”，不回退历史 |
| 未指定身份 | 仍按作用域消歧；同帧歧义仍报“多个同名绑定” |

## 2. S1-R09-F1 字符串容器识别

复验现象：`int a[2][2]` + 用户 `int a_size=2` 被判成 `kind=strings`。

位置与原因：`src/viz/inferPanels.ts` 扫描**任意帧任意步**里形如 `*_size` 的变量名，
把它当作 `vector<string>` 的类型证明。名字既不是类型证据，也不绑定到具体容器。

修复（改为可追溯的转换元数据 + 容器身份）：
- `engine/cinterp/cppstl.ts`：新增 `transformCppStlDetailed()`，在把 `vector<string>` 降级成
  `char x[128][64]; int x_size` 的同时产出 `{file,line,name,logicalType,sizeName}` 记录；
  `transformCppStl()` 保留为只取源码的包装（旧调用方不变）。
- `engine/cinterp/index.ts`：把记录按文件 id 补全后交给执行器（`logicalTypes`）。
- `engine/cinterp/exec.ts`：按 `file:line:name`（声明的源码位置，不是名字）把逻辑类型绑定到
  该次声明的 Cell，并给降级数组打 `tag=stringVector`；`int x_size` 声明处建立
  `容器 Cell ↔ 长度 Cell` 的直接引用。
- `shared/trace.ts`：`FrameVar` 增加可选 `logicalType` 与 `sizeBindingId`（同作用域成对声明，
  因此天然区分同名变量）。
- `src/viz/inferPanels.ts`：只用 `FrameVar.logicalType` 或对象 `tag` 判定 strings；
  删除 `*_size` 名字扫描。
- `src/viz/panels/strings.ts`：优先按 `sizeBindingId` 取逻辑长度；旧轨迹没有该字段时，
  退回“容器所在栈帧里的同名 `_size`”，不再跨帧按名字猜。

覆盖（`tests/viz/infer-panels-container-type.test.ts`，6 例）：
- `int[2][2]` + 用户 `a_size` → matrix，且轨迹里没有任何 `stringVector` tag；
- `char[2][2]` + 用户 `a_size` → matrix（仅加 char 判断不足以区分）；
- 真实 `vector<string>` → strings，`sizeBindingId` 存在，空字符串保留为 `[1] ""`；
- `pop_back` 后仍按逻辑长度隐藏旧槽（1 项、`[0] x`）；
- 跨作用域同名：只有 `vector<string>` 那个是 strings，`int[2][2]` 保持 matrix，两个面板 id 不同；
- 别的作用域声明同名 `a_size=5`，字符串面板仍显示真实 2 项。

## 3. S1-05-05-F1 大结构可读性

复验现象：31 节点完全二叉树 `overlappingPairs=15`（叶子间距 32.5 < 节点宽 44）；
5 层样例也不是单链深树；测试只数节点和层数。

修复（不重写可视化系统，只换布局与观察方式）：
- `shared/semanticScene.ts` `treeScene()`：改为按子树宽度分配槽位（Reingold–Tilford 简化版），
  相邻节点至少留 22px；画布宽度按节点包围盒扩张；单侧孩子保留左右偏移（只右不左仍可区分）；
  高度按层数增长；caption 追加真实画布尺寸。
- `shared/semanticScene.ts` `graphScene()`：圆环半径按节点数扩张，保证相邻弧长 ≥54px
  （50 点图半径 ~430，画布 952×936），caption 追加画布尺寸。
- `src/viz/SceneSvg.tsx`：超过 720×340 的场景按 1:1 尺寸输出（`scene--fixed`，不再被
  `max-height:320px` 压扁），由容器滚动查看；`scale` 参数参与尺寸。
- `src/player/BindingEvidence.tsx`：结构绑定卡片新增 `−/当前%/+/全览` 与
  “画布 W×H · 观察 N%”提示；`全览` 同时按宽高适配，`100%` 保持 1:1 可读。

几何与渲染断言（`tests/viz/s1-observation.test.ts`，5 例）：
- 31 节点宽树：31 节点、0 对矩形相交、16 片叶子最小间距 ≥60、画布 >520、caption 含画布尺寸；
- 40/60 层单链：0 相交、无负坐标、全部在画布内、层数=节点数、高度随层数增长、每层严格更靠左；
- 50 点图：50 点、0 相交、相邻节点中心距 >44、画布 ≥900；
- `SceneSvg` 对大场景输出 `scene--fixed` 与 1:1 尺寸，小场景保持自适应；`scale` 生效。

真实 UI 证据（隔离 profile，本轮重新构建，`pnpm build` 后由 `scripts/s1-shots.mjs` 采集，
每张截图配同名 `.json` 操作记录）：

| 用例 | 截图 | 关键量测 |
|---|---|---|
| 31 节点宽树 1:1 | `docs/s1-31-node-tree.png` | 31 节点/30 边、0 重叠、节点 44×28.7、标签 12px、无省略号、画布 1082×430、可见窗 492×450（观察 45%） |
| 31 节点宽树全览 | `docs/s1-31-node-tree-fit.png` | 观察 43%，整幅 465×185 全部可见（`observationX 1.06`） |
| 单链深树 40 层 1:1 | `docs/s1-deep-chain-tree.png` | 40 节点/39 边、0 重叠、画布 794×3510、纵向可滚动（滚动区 3530 > 可见 450） |
| 单链深树全览 | `docs/s1-deep-chain-tree-fit.png` | 观察 12%，整幅可见（节点 5.3px，仅用于看形状） |
| 50 点图 1:1 | `docs/s1-50-node-graph.png` | 50 点/50 边、0 重叠、画布 952×936、可见 482×450 |
| 50 点图全览 | `docs/s1-50-node-graph-fit.png` | 观察 46%，整幅可见 |

操作记录覆盖：拖动进度条到可观察步、横向/纵向滚动、缩小/放大/恢复 1:1/全览、
把证据卡片滚入视野、切换面板只显示一项（`*.json` 的 `operations`）。

## 4. 回归与验证

- 定向 S1 回归：29 文件 / 149 测试通过（含 R01/R02 字符串、R03 平行边、R04 环共享、
  R05 身份、R06 非法邻接点、R07 历史权重、R08 空根、R09 容器、R10 树布局）。
- 全量（含 Native 研究测试）：113 文件 / 1370 通过 / 3 跳过，退出码 0。
- Native 串行单独执行：10 文件 / 17 测试通过（不作为稳定版分母）。
- `tsc --noEmit` 通过。
- 本轮重新构建（`node scripts/build.mjs`）后再采集 UI 证据；未复用旧构建。

## 5. 限制（未验证项保持未验证）

- **更大规模未验证**：127 节点树、>50 点图、>40 层深树只有单元级几何推理，
  没有对应 UI 证据，清单中保留 UNVERIFIED，不标 PASS。
- 深树“全览”会把节点缩到不可读（12%）；这是形状浏览模式，阅读仍需 1:1 + 滚动。
- 100% 下 31 节点树 / 50 点图的可视窗口约占画布 45%/51%，需要滚动才能看全。
- 节点标签超过约 4 字符时仍会被 `SceneSvg.clip()` 截断为省略号；本轮样例标签为 1–2 字符，
  未覆盖长标签（树节点 `sub` 仍显示对象 id）。
- 编辑器 UI 只会用面板自带身份自动绑定，没有手动输入 `variableBindingId` 的入口；
  手工指定身份目前是 API 能力。
- 保存的结构配置（`codeverse:binding:*`）仍只存变量名，不含 bindingId；同名变量重跑后
  是否仍指向同一容器未做 UI 复验。
- 截图来自本修复批次构建；独立复验应重新构建，不接受本文件截图替代其自身执行。

## 6. 结论

三项修复的实现、单元测试与真实 UI 证据已补齐；S1 清单已按“实现测试 / UI 证据”分列更新。
仍有三项未验证限制（更大规模、长标签、保存配置的同名重绑），因此**不宣称 S1 独立验收通过**，
可提交独立复验。
