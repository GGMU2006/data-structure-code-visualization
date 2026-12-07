# S2 实施与自测状态

进入条件：S1 通过（`ce7a411` / tag `s1-pass-ce7a411`，含两条条件）  
性质：开发自测；S2 未验收

## 1. 本轮改动（D.1）
问题（S1 D.1）：`codeverse:binding:*` 只存变量名。两个同名变量跨调用帧共存时，
保存配置后重跑按名字解析会报 `第 N 步变量 root 在多个调用帧中出现，请指定 bindingId`。

实现：

- `shared/binding.ts`：`GraphBinding` / `TreeBinding` 新增 `variableBindingId`，
  值为实际解析到的 `FrameVar.bindingId`（当前、历史、空根三种状态都带上），
  供保存配置时持久化；历史回退与“空根无对象”不再丢身份。
- `src/editor/bindingConfig.ts`：配置 schema 增加可选 `variableBindingId`；
  读回时只有字符串才保留（脏值丢弃），旧配置（无该字段）照旧可用。
- `src/editor/bindingResolve.ts`（新）：读回配置的解析器。
  优先按 `variableBindingId` 解析；只有“身份本身失效”才降级：
  名字唯一 → 按名回退并返回提示 `FALLBACK_NOTICE`；
  同名歧义 → 返回原歧义错误并追加“请重新选择结构后保存配置”；
  与身份无关的失败（对象不可读取/不是树指针）不降级，避免静默错绑。
- `src/pages/EditorPage.tsx`：保存时写入 `variableBindingId`；读回走解析器；
  回退提示经 `BindingEvidence` 的 `hint` 显示在结构绑定卡片底部。
- `src/player/BindingEvidence.tsx`：新增可选 `hint`（复用 warning 行样式）。

## 2. 本轮第二项：运行输入归属与持久化（S2-01 剩余项之输入）

问题：
- stdin 存在窗口级 `sessionStorage`，应用重启（新窗口）后丢失，也不随工程切换隔离；
- 运行后再改 stdin，界面不提示“结果已过期”（源码改动才提示）；
- 图绑定用的 `n` 取输入框当前文字，改输入后会用新 n 解释旧轨迹，可能画出与本次运行不符的图。

实现：
- `src/state/project.ts`：`Project` 增加可选 `stdin`，`projectFromTemplate` 带上模板 stdin，
  新增 `updateStdin`；工程保存/切换/重启时 stdin 随工程走。
- `src/pages/EditorPage.tsx`：stdin 直接读 `project.stdin`（不再用 sessionStorage）；
  新增 `lastRunInput` 快照，成功运行时记录本次实际输入；
  `stale` 拆成“源码改动 / 输入改动”两半，芯片分别显示“代码已修改 · 请重新运行”“输入已修改 · 请重新运行”
  （两者同时改动时显示“代码与输入已修改”）；
  图/树绑定改用 `lastRunInput ?? stdin`。
- `src/editor/bindingResolve.ts`：图绑定的 `n` 优先级改为 **`options.n ?? config.n`**
  （本次运行输入优先，保存的旧 n 只在输入无数字时兜底），修掉“保存过 n 就盖掉新输入”的残留。
- `src/editor/runInput.ts`（新）：`firstInputNumber` / `inputChangedSinceRun` 两个纯函数。

测试：
- `tests/editor/run-input.test.ts`（2 例）：第一段数字解析（空/非法→undefined）、输入过期判定。
- `tests/editor/binding-resolve.test.ts` 增 1 例：图的 `n` 以本次运行输入为准，输入无数字时才用保存值。

UI 证据：
- `s2-01-stdin-stale.png`：输入 `4 3` 运行得 7；改输入为 `10 20` 后，芯片“输入已修改 · 请重新运行”，
  OUTPUT 仍是 7（沿用本次运行输入），`codeverse:project` 里 stdin 已存为 `10 20`。
- `s2-01-stdin-restart.png`：同一 profile 的**新进程**（无注入）直接运行，输入框恢复 `10 20`、
  OUTPUT 为 30 —— 证明源码与 stdin 都跨重启恢复。
- `s2-01-graph-n-runtime.png`：保存过的图配置 `n=4`，把输入从 `4 3…` 改成 `10 3…` 重跑后，
  绑定为 **10 点 · 3 边**（stepId 242），配置 JSON 里仍是 `n=4` —— 运行输入覆盖保存值。

未覆盖：无（切离/重挂载、深链导入恢复、仅消费一次均已有 UI 或单测断言）。
历史说明：本轮之前只有 `consumedAlgoRef` 实现、无断言，见 §3.1。


## 3. 本轮第三项：切离返回/重挂载、深链导入恢复（S2-01 剩余项）

代码路径已存在（`routeKey` 保持 editor 不重挂载、`consumedAlgoRef` 防重复消费、`importBackup` 恢复按钮），
本轮补 UI 证据时发现并修掉一个**取证链路缺陷**（不是产品缺陷，但会让证据失真）：

- 现象：`?route=editor&algo=…` 的深链导入用例里，“恢复导入前工程”点完后工程没变。
- 原因：smoke 注入发生在页面 `did-finish-load` 之后。带 `?algo=` 的首屏已经跑过导入副作用，
  把算法工程写回 localStorage；随后注入的工程被覆盖，重启后读回的是算法工程，
  于是 `importBackup` 记成了算法工程本身。
- 修法（`electron/main.ts`，仅 `--smoke` 路径）：带 `--smoke-project` 时首屏先停在无参数 home，
  注入 localStorage/sessionStorage 后 `loadURL` 到目标深链；证据脚本把目标 query 写进注入 payload。
  这样“注入 → 深链副作用”顺序确定，其它用例也不再受首屏副作用影响。

UI 证据：

- `s2-01-editor-remount.png`：编辑器中 stdin `6 7`、工程名“S2-01 重挂载工程” → 点导航“算法库” →
  再点“编辑器” → 工程名与 stdin 都恢复（`routeKey` 变化触发卸载/重挂载，工程状态来自 store）。
- `s2-01-editor-import-backup.png`：注入“S2-01 导入前工程”（stdin `8 9`）→ 深链导入 `dp/lcs`
  （标题变“最长公共子序列”）→ 点“恢复导入前工程” → 标题与 stdin 都回到导入前。

### 3.1 “仅消费一次”的断言与刷新语义（本轮补齐）

原实现只有 `consumedAlgoRef` 的代码，没有断言；本轮补三层，并把口径写清：

- **单元级**：把闸门抽成 `src/editor/importGate.ts`（`createImportGate().consume(key)`），
  编辑器算法导入与模板导入都改用它。`tests/editor/import-gate.test.ts`（3 例）断言：
  同一 key 第二次 `false`、不同 `algo:variant` 各自一次、模板同 key 不重复、消费记录不重复。
- **接线守卫**：`tests/editor/import-gate-wiring.test.ts`（3 例）断言 `EditorPage` 的两个 effect
  确实调用 `consumedAlgoGate.current.consume(importKey)` / `consumedTemplateGate.current.consume(template)`，
  且不再存在旧的 `consumedAlgoRef`/`consumedTemplateRef` 手写比较。
- **UI 级**：`s2-01-import-once.png` —— 深链导入 `dp/lcs`（标题“最长公共子序列”、有恢复按钮）
  → 恢复导入前工程 → 切到“算法库”再回“编辑器”（卸载/重挂载、闸门重置）→ 标题仍是导入前工程、
  恢复按钮不再出现。原因是导入后编辑器把**路由** `replace` 成不带 `algo` 的 `{name:'editor'}`，
  之后的重挂载拿不到参数，因此不会重放导入。

口径修正（2026-12-06 复验）：**不能用“浏览器 URL 仍带 `algo`”当消费证据**——`router.tsx` 的
`navigate`/`replace` 只改内存栈、从不写 URL，URL 残留与是否消费无关。

**刷新语义（已声明）**：刷新/新页面加载 = 路由重新从 URL 读取参数，**允许重新消费深链**。
证据 `s2-01-import-refresh.png`：同一 URL `?route=editor&algo=dp/lcs` 新页面加载后，
标题再次变成“最长公共子序列”，恢复按钮重新出现。若产品以后要求“刷新也不重复导入”，
需要在导入后 `history.replaceState` 清掉 `algo`，或改用会话级 gate；这是 **S2-02 前**的产品决定，
不影响本轮“一次导航会话内只消费一次”的 S2-01 语义。

## 4. 同批关闭的 S1 遗留

- **D.3 文案**：找不到变量时的错误从“第 N 步找不到树根 root”改为
  “第 N 步找不到树根 root（可能尚未声明或已退出作用域）”，与 `nullptr` 空树（0 节点）区分更清楚。
  已验证：`s1-post-d3-root-not-found.png`（`第 0 步找不到树根 root（可能尚未声明或已退出作用域）`）。
- **D.2 补拍（S1-02-02）**：`s1-post-02-02-weighted-undirected.png`，当前构建、带权无向 3 点 3 边，
  权重文字 `10/15/30`、`marker-end` 计数 0（无箭头）。
- **D.2 说明（S1-02-01）**：邻接表当时**没有 UI 表示法入口**（课程 `graph/adj-list` 绑定 edgeList，
  编辑器保存配置不含 representation），该说明在 S2-01 阶段成立；**S2-03 已补测试类型与表示法**，
  并新增 `s2-03-adj-list.png`（5 点 5 边）作为 UI 证据，此限制已在 §10 关闭。
- **D.2 说明（S1-01-03）**：>2^53 的权重无法由真实程序产生（引擎按 S1-01-02 明确拒绝），
  精确文本展示只能由夹具轨迹验证；UI 侧只能取证“拒绝”行为，不能造一张 9007199254740993 权重图。

## 5. 测试

新增/更新：

- `tests/editor/binding-resolve.test.ts`（7 例）：身份有效同名跨帧各取各的容器；身份失效+名字唯一回退带提示；
  身份失效+同名歧义报错并提示重选；旧配置无身份且歧义报错；对象失效不降级；图配置同样按身份解析。
- `tests/editor/binding-config-schema.test.ts`（4 例）：保存含身份字段并可读回；旧配置兼容；
  脏身份字段丢弃；损坏 JSON/缺变量返回 null。
- `tests/shared/binding-identity.test.ts`（9 例）：Binding 暴露 `variableBindingId`（当前/历史/空根）；未找到变量时的文案含“尚未声明或已退出作用域”。
- `tests/editor/run-input.test.ts`（2 例）：第一段数字解析；输入过期判定。`tests/editor/project.test.ts` 增 2 例：stdin 随工程、切换语言隔离、模板 stdin。
- `tests/editor/import-gate.test.ts`（3 例）：同一 `algo:variant` 第二次触发返回 false、不同 key 各自消费、模板导入同 key 不重复。
命令行结果（本机，`node node_modules/...` 直调以避免 shell 包装）：

```text
定向（binding-resolve 7 + binding-config-schema 4 + binding-identity 9 + import-gate 3 + import-gate-wiring 3 + run-input 2 + project 6）：全部通过
全量：117 files / 1390 passed / 3 skipped (1393)
Native 串行：10 files / 17 passed
tsc --noEmit：0
```

## 6. UI 证据（本批同一构建）

脚本：`scripts/s2-01-shots.mjs`（隔离 `--user-data-dir` + 注入工程/配置 + 真实点击与拖动）。

| 证据 | 内容 |
|---|---|
| `docs/s2-01-config-bindingid.png` | 同名 `root`（main/walk）在第 15 步两帧共存：保存前 2 节点·根 1；点“保存结构配置”后配置 JSON 为 `{"kind":"tree","variable":"root","variableBindingId":"b1",…}`；点“运行”重跑后同一 `stepId=15` 仍是 2 节点·根 1、无错误 |
| `docs/s2-01-config-fallback.png` | 注入失效身份 `b-stale` + 名字唯一：绑定成功 2 节点，卡片提示“配置里的绑定身份已失效，本次按变量名唯一回退；建议重新保存结构配置。” |
| `docs/s2-01-config-ambiguous.png` | 注入失效身份 + 两帧同名：明确报错“第 15 步变量 root 在多个调用帧中出现，请指定 bindingId（配置里的绑定身份已失效，且同名变量无法唯一确定；请重新选择结构后保存配置。）” |
| `docs/s1-post-d3-root-not-found.png` | 第 0 步：`找不到树根 root（可能尚未声明或已退出作用域）` |
| `docs/s1-post-02-02-weighted-undirected.png` | 3 点 3 边，权重 `10/15/30`，无箭头 |
| `docs/s2-01-stdin-stale.png` | 输入 `4 3` 运行得 7；改输入为 `10 20` 后芯片“输入已修改 · 请重新运行”，OUTPUT 仍为 7，`codeverse:project.stdin` 已存 `10 20` |
| `docs/s2-01-stdin-restart.png` | 同一 profile 的**新进程**（无注入）运行：输入框恢复 `10 20`、OUTPUT 为 30，证明源码与 stdin 跨重启恢复 |
| `docs/s2-01-graph-n-runtime.png` | 保存过图配置 `n=4` 后把输入 `4 3…` 改成 `10 3…` 重跑：绑定为 **10 点 · 3 边**（stepId 242），配置 JSON 仍 `n=4`，运行输入覆盖保存值 |
| `docs/s2-01-editor-remount.png` | 切到“算法库”再回“编辑器”：工程名与 stdin（`6 7`）恢复，说明卸载/重挂载不丢工程状态 |
| `docs/s2-01-editor-import-backup.png` | 深链导入 `dp/lcs`（标题“最长公共子序列”）后点“恢复导入前工程”：标题与 stdin（`8 9`）都回到导入前 |
| `docs/s2-01-import-once.png` | 深链导入 `dp/lcs` → 恢复导入前工程；导入后路由已 `replace` 为不带 `algo` 的 editor，切到算法库再回编辑器（重挂载、闸门重置）后标题仍是导入前工程、恢复按钮不再出现 —— 一次导航会话内参数只被消费一次 |
| `docs/s2-01-vector-input.png` | 支持的 vector 程序：输入 `3 / 1 2 3` 运行得 6 → 改输入 `4 / 10 20 30 40` 重跑得 100，重跑后无“已修改”提示 |
| `docs/s2-01-import-refresh.png` | 同一 URL 新页面加载：标题再次变为“最长公共子序列”、恢复按钮重新出现 —— 声明“刷新允许重新消费深链” |
| `docs/s2-01-shots-summary.json` | 十三例汇总（操作记录 + 量测 + 隔离 profile 路径） |

边界：本批覆盖 S2-01 的全部子项：配置身份、输入归属/持久化、切离/重挂载、深链导入恢复、
“深链导入只消费一次（一次导航会话内）”（门控单测 + 接线守卫 + UI）；刷新语义已声明并留证。
S2 其余必验项（S2-02…S2-07）已在 §9–§14 记录，并全部通过（C1/C2 关闭）。
## 7. 限制

- S2-01 已通过；发布说明中“保存配置后同名精确重绑”已按实测更新（见发布说明）。
- 身份失效的降级是“名字唯一才回退”，需要用户看到提示后重新保存；文案已给，未做一键重存。
- 说明：本节写于 S2-01 阶段，当时保存配置不含表示法/边字段；**S2-03 已把 representation/u/v/w/zeroIsEdge/noEdge/selfLoops 加入 schema**，此段旧描述作废（详见 §10）。
- stdin 归属工程后，旧版本（会话级 sessionStorage）里的输入不会被迁移；升级后首次打开输入为空，
  需要重新填写一次。多文件工程共用同一份 stdin（与运行时行为一致）。
- 深链导入的“仅消费一次”只声明**一次导航会话内**；刷新/新页面加载会重新消费深链（已用
  `s2-01-import-refresh.png` 记录），若产品要求刷新也不重复导入，需在 S2-02 前决定 replaceState/会话 gate。
- 未做“同一挂载内二次触发”的注入式负向实验（正常交互产生不了该触发），由接线守卫 + 单测覆盖。

## 8. 结论

S2-01 的全部子项（配置身份、输入归属/持久化、切离/重挂载、深链导入恢复、一次导航会话内只消费一次）
实现、单测与 UI 证据完成，可随 S2 一并独立验收；S2-02…S2-07 未开始，S2 整体未验收。

## 9. S2-02 运行快照与模式（进行中）

### 9.1 本轮改动

- **结果归属**（`src/editor/runResult.ts`）：新增 `RunResultMeta` 与 `describeRunResult`，
  输出区固定显示一行「运行方式 · runId · 输入字符数 · 步数」——
  动画为 `动画 edit-… · 输入 4 字符 · 7 步`，真实编译为 `真实 g++ compile-… · 无输入 · 无动画`。
  runId 每次运行新生成（动画 `edit-`、编译 `compile-`），同一屏幕能区分两次运行。
- **过期原因合并**：`describeStaleReason` 把“代码 / 输入 / 结构配置”按固定顺序合并
  （如「代码与输入已修改」「结构配置已修改」），编辑器用它替换原来的三段 if 嵌套。
  新增“结构配置改过”判定：运行时记录配置签名，运行后保存了不同配置则旧结果标过期。
- **真实编译分支**：编译结果写入 `resultMeta`（mode=real、无步数），
  控制台标题切到 `REAL C++ / stdout + stderr`；编译开始时清掉“已改用真实编译”的重复提示；
  动画重新运行成功时清空 `compileOutput`，避免输出区仍显示上一次编译结果。
  已有动画轨迹时另加灰 chip「动画面板仍属于上次运行」。
- **输出区布局**：归属性独立一行、错误提示独立一行（`.editor-console__meta` / `__errorline`），
  不再和「复制输出」按钮挤在一行。
- **统一清结果**（修复验方指出的 P2）：新增 `clearResult()`（轨迹 + 动画归属 + 编译归属 + 编译输出 +
  配置签名 + 运行输入快照），切换语言、载入模板、导入算法、恢复导入前工程、运行失败等 7 处
  原本只 `setTrace(null)` 的路径全部改走它 —— 旧结果的归属行不会再残留在新工程上。
- **归属与显示内容对齐**：动画/编译的归属分开存（`traceMeta` / `compileMeta`），
- **P3 收口**：过期原因合并文案改为「代码、输入与结构配置已修改」（不再两个“与”）；
  「动画面板仍属于上次运行」在编译进行中（`compileBusy`）不显示，编译进行中也不显示上一次 compileMeta；
  真实编译不写配置签名，“结构配置已修改”只针对动画轨迹判定。

### 9.2 测试

- `tests/editor/run-result.test.ts`（5 例）：动画/真实两种归属文案、无输入/无步数、过期原因单项与多项合并。
- `tests/editor/run-mode.test.ts`（5 例）：三种运行方式徽章（动画子集/真实 g++ · 无动画/需要 g++）、Python 文案、缺 g++ 提示语。

命令行：`tsc 0`；全量 **120 files / 1403 passed / 3 skipped**。

### 9.3 UI 证据（同一构建）

| 证据 | 内容 |
|---|---|
| `docs/s2-02-run-attribution.png` | 动画运行：`动画 edit-… · 输入 4 字符 · 7 步`；再点运行，runId 变为新值（JSON 里 `first.runId !== second.runId`） |
| `docs/s2-02-stale-config.png` | 运行后点“保存结构配置”：chip 变「结构配置已修改 · 请重新运行」，归属行仍指向原 runId |
| `docs/s2-02-clear-on-switch.png` | 动画运行（`动画 edit-… · 输入 4 字符 · 7 步`）后点语言“C”：工程切到 C 的 `main.c`，**归属行消失**、chip 无「已生成」、播放器 `0001 / 0000`，不再残留上一次运行 |
| `docs/s2-02-mode-real.png` | `class` 程序：徽章「真实 g++ · 无动画」；点“编译运行”后归属行 `真实 g++ compile-… · 输入 3 字符 · 无动画`，输出「编译并运行成功 / 42」，没有轨迹步数 |
| `docs/s2-02-compile-error.png` | 语法错误：输出 `编译失败 main.cpp:5:11 error: expected primary-expression before ';' token`，chip「语法问题 1」，归属行仍标「无动画」，编辑器行 5 有错误标记 |

`docs/s2-02-shots-summary.json` 记录 5 例的操作与量测，并带隔离 profile 路径。

### 9.4 未覆盖 / 限制

- **“未安装 g++”分支无法在本机取 UI 证据**：`candidateCompilers()` 把 `C:\mingw64\bin\g++.exe`
  作为硬编码候选（本机 g++ 正好在那里），屏蔽 `PATH` 不会让它消失，也不应改系统文件。
  改为把三种徽章文案抽成 `src/editor/runMode.ts`（`describeModeChip` / `noToolchainMessage`），
  用 `tests/editor/run-mode.test.ts`（5 例）锁定：动画子集、真实 g++（有 g++）、需要 g++（无 g++）、
  Python、缺 g++ 提示语。UI 截图留到干净环境补拍。
- **课程/题库没有独立的“模式徽章”**：`AlgorithmPage` 只在混合 vector/旧 STL 时拒绝执行，
  `ProblemCodeAnimation` 在需要真实编译器时给错误文案（“请用编辑器里的「编译运行」”），
  两处都没有像编辑器那样的徽章，因此“徽章一致”无对象可验；若要给这两个入口加徽章属新增 UI，
  记到 S3 前决策，不计入 S2-02 通过条件。
- 取消/中断、回放检查点、预算截断属于 S2-03/S2-04 范围，未开始。
- 真实编译的 runId 用时间戳生成（`compile-<base36>-<rand>`），不是全局递增序号。
- `clearResult()` 覆盖：切换语言、载入模板、导入算法、恢复导入前工程、运行失败、重启（重启是整页
  新加载，状态天然为空）；“删除文件/改入口”这类不切工程的路径不重置结果，只把源码标脏。

### 9.5 结论

S2-02 的“运行归属 + 三种运行分支（动画 / 真实编译成功 / 真实编译失败）+ 切换场景清空归属”
已完成实现、单测与 UI 证据（P2 已修）；缺 g++ 的文案由单测锁定、无 UI 截图，
课程/题库无徽章可比对 —— 两项都如实记录，S2-02 随 S2 一并验收。

## 10. S2-03 绑定配置与三入口（进行中）

### 10.1 本轮改动

- **配置 schema**（`src/editor/bindingConfig.ts`）：图配置新增 `representation`（matrix/adjList/edgeList）、`uField`/`vField`/`wField`（权重字段）、`zeroIsEdge`/`noEdge`/`selfLoops`；读回时表示法按白名单校验（非法值丢弃、回退矩阵），字段名去空白后为空则丢弃。
- **解析透传**（`src/editor/bindingResolve.ts`）：把上述字段传给 `graphBindingFromTrace`，边表按 u/v/w 取端点与权重。
- **候选变量**（`src/editor/bindingCandidates.ts`，新）：从当前步的调用帧里列出“可绑定的引用对象”（matrix/array/vector/struct/node/heapobj/pyobj），带 `bindingId`、对象种类与类型；同名不同身份各列一条。
- **手动绑定表单**（`src/editor/BindingForm.tsx`，新）：变量 / 类型（图·树）/ 表示法 / 节点数 n / 有向 / u·v·w 字段（边表）/ 左·右字段（树）/「应用并保存」「清除配置」；保存时写入 `variableBindingId`，并同步 `runConfigKey`，避免刚保存就显示“配置已修改”。

### 10.2 测试

- `tests/editor/binding-candidates.test.ts`（4 例）：只列可绑定引用对象、同名按身份分列去重、空步/空对象返回空、`candidateKey/findCandidate` 按 `name#bindingId` 取（选 b4 不会落回 b1）。
- `tests/editor/binding-config-representation.test.ts`（3 例）：边表配置读写回；非法表示法与空字段丢弃；旧配置无表示法可读。
- `tests/editor/binding-resolve.test.ts` 增 2 例：边表按 u/v/w 绑定并带权重（0->1:5 / 1->2:7 / 2->0:9）；缺省字段回退 u/v 且无权重。

命令行：`tsc 0`；全量 **124 files / 1425 passed / 3 skipped**。

### 10.3 UI 证据（同一构建）

| 证据 | 内容 |
|---|---|
| `docs/s2-03-edge-list.png` | 程序 `Edge edges[4]` → 打开「手动结构绑定」选变量 `edges`、表示法「边表」、字段 u/v/w → 应用并保存：配置 JSON 为 `{"kind":"graph","variable":"edges","variableBindingId":"b1","representation":"edgeList","uField":"u","vField":"v","wField":"w"}`，绑定卡片显示 **4 点 · 4 边 · 无向**，边权 5/7/9/11 |
| `docs/s2-03-binding-fail.png` | 同样对象但配置成「邻接矩阵」：卡片显示 **第 16 步 edges 不是矩阵**，`hasScene=false`（没有拿上一次成功的图顶替） |
| `docs/s2-03-s1-entry-*.png`（7 张，当前构建） | 三入口图/树播放回归：课程/题库/编辑器各 4 点图与 3 节点树，`nodeCount`/`edgeCount` 与 S1 一致（图 4/3、树 3/2），`historical=false`、`overlaps=0`、标签无裁剪；另含 `s2-03-s1-saved-binding-samename.png`（保存配置后同名变量按身份绑定） |

`docs/s2-03-shots-summary.json` 与 `docs/s2-03-playback-shots-summary.json` 分别记录绑定用例（4 例）与三入口播放交互（3 例），均带隔离 profile。
| `docs/s2-03-binding-identity.png` | 同名 `root` 跨帧（main#b1 / pick#b5）：选第二个候选保存后配置 `variableBindingId=b5`，绑定卡片为 **1 节点 · 根 9**（不是 main 的 3 节点树） |
| `docs/s2-03-adj-list.png` | 邻接表邻居行：`int adj[5][2]` 手动绑定「邻接表」→ 配置 `representation=adjList`，卡片 **5 点 · 5 边 · 无向**（U2 关闭） |
| `docs/s2-03-old-config-ambiguous.png` | 旧配置只存 `variable=root`（无 bindingId）+ 当前步两个同名 root：表单**不预选**（value 为空、显示“请选择变量（同名候选按身份区分）”）、应用按钮禁用，避免静默绑错 |
| `docs/s2-03-binding-clear.png` | 已保存 `root#b1` 的工程点「清除配置」：summary 变「（未保存）」、变量选择回到空（当前步同名多候选，不预选） |
| `docs/s2-03-binding-switch.png` | 工程 A（树 root#b1）切到模板工程「C++：iostream 冒泡排序」并运行：表单按新配置显示「已保存 图「A」」、选中 `A#b1`，不再残留上一工程的选择 |
| `docs/s2-03-play-course.png` / `-problem.png` / `-editor.png` | 三入口播放交互：下一步 ×3（+1/+2/+3）、上一步（-1）、下一个关键帧、回到开头 0001、拖到末步 = total、面板切到 `G`；课程 128 步、题库 98 步、编辑器 128 步 |

### 10.4 未覆盖 / 限制

- **三入口播放回归已用当前构建重跑**：`s2-03-s1-entry-*.png` 7 张（课程/题库/编辑器 图 4 点 3 边、树 3 节点 2 边，`historical=false`、`overlaps=0`、无裁剪标签；另含保存配置后同名变量按身份绑定）。S1 的 `s1-entry-*` 快照未覆盖，仍指 `ce7a411`。
- **播放交互已逐步点击取证**：`s2-03-play-course/problem/editor.png` —— 连点三次“下一步”（计数 +1/+2/+3）、一次“上一步”、一次“下一个关键帧”、回到开头（0001）、拖到末步（=total）、切换面板（`G`），三入口均通过；U3 已在 `S2-UNVERIFIED.md` 关闭。
- **换工程/清除配置后选择跟随**（复核 P2）：`saved` effect 移到候选 effect 之前，并在其中显式 `setVariableKey(initialCandidateKey(...))`；换工程后新配置的选择立即生效，清除配置回到“未选择”。
- **同名跨帧身份**（复核 P2）：候选 option 的 value 改为 `name#bindingId`、提交按 key 取候选，`s2-03-binding-identity.png` 证明选第二个 root（b5）保存后 bindingId=b5、绑定到 1 节点·根 9；`candidateKey/findCandidate` 有单测。
- **换工程/换配置时重置手选状态**：`saved` 变化时 `touchedRef=false`，新配置的候选重新走 `initialCandidateKey`（否则上一工程的手选会影响新工程的预选）。
- **旧配置无身份 + 同名多候选**（复核 P2 接线）：候选 effect 不再回落“第一个候选”，改为按 `initialCandidateKey` 重算（唯一才回退、歧义留空）；用户手动选择后不再被候选变化覆盖。`s2-03-old-config-ambiguous.png` 证明表单打开时 value 为空、应用按钮禁用。
- 树的左右字段表单已支持，本轮未单独出证据（S2-01 的树配置默认 left/right 已覆盖）。
- **邻接表表示法已验证**（U2 关闭）：`s2-03-adj-list.png` 用 `int adj[5][2]` 邻居行绑定为邻接表，5 点 5 边；课程/题库仍无 adjList 入口（S3 决策）。
- **zeroIsEdge / noEdge / selfLoops** 只在 schema 与解析层支持，表单没有暴露（S2-03 提示词只要求表示法/节点数/方向/权重字段，故不计必验）。
- 权重目前只支持“字段名”映射，字段是字符串时按文本展示；不支持一字段多义（如矩阵值兼作权重以外的含义）。

### 10.5 结论

S2-03 的编辑器侧（手动绑定变量/表示法/节点数/方向/权重字段、保存重载、绑定失败不沿用旧图）；
同名跨帧按身份绑定（复核 P2 已修）；三入口播放回归与逐步交互（7 + 3 例，当前构建）均已完成实现与证据。
旧配置歧义不预选（接线已修）、邻接表表示法（U2 关闭）均已完成；S2-03 随 S2 一并验收。

## 11. S2-04 预算与完成状态（进行中）

> 未取证条目统一登记在 [`S2-UNVERIFIED.md`](S2-UNVERIFIED.md)：U1 缺 g++ UI（环境受限）、U4 课程/题库徽章、U5 深链刷新语义；U2（adjList）与 U3（三入口逐步交互）已关闭。S2 总验收逐条关闭或豁免。

### 11.1 本轮改动

- **状态条补“最后录制步”**（`src/player/TraceStatus.tsx`）：截断/未完成时显示「已录制 N 步 · 最后录制步 #k」，与“查看完整输出”入口同一行。
- **截断不再显示成“已生成轨迹”**（`EditorPage`）：`meta.truncated` 时 chip 改琥珀色「已录制 N 步 · 截断」，完整录制才是绿色「已生成 N 步轨迹」。
- **编译进行中隐藏归属**（S2-02 复核 P3）：`compileBusy` 期间不显示 `compileMeta`，避免“正在调用 g++…”时挂着上一次编译 runId。
- **运行失败清编译输出**：保持“运行失败即清结果”的行为（`clearResult()`），代码注释与本文写明是有意为之，不是漏保留。
- **输出截断文案修正**（复核 P3）：`describeTraceStatus` 抽成纯函数——只有 stdout 被 `maxOutputBytes` 截断时显示「输出截断」；按钮文案按“是否存在完整输出”判定：`outputTruncated` 或 `!completed` 时为「查看保留输出」，只有“轨迹截断但 stdout 完整”才是「查看完整输出」；两者同时截断时 message 点明“stdout 也已截断”。 未跑完时标题显示「OUTPUT · 已保留输出（未跑完）」。

### 11.2 测试
`tests/player/trace-status-text.test.ts`（6 例）：完整执行不显示；轨迹截断但 stdout 完整 →「查看完整输出」；仅 stdout 截断 →「查看保留输出」；轨迹与 stdout 同时截断 →「查看保留输出」；超时未完成 →「查看保留输出」；运行错误未完成 →「查看保留输出」。


`tests/engine/s2-04-budgets.test.ts`（7 例）：

- 同一有限程序三轮对照：完整录制（未截断、completed=true、stdout 120 行）；小步数预算（`limitsHit=traceSteps`、只录 25 步、最后录制步 #24、stdout 与完整一致）；小字节预算（`limitsHit=traceBytes`、步数更少、stdout 与完整一致）。
- 输出量较大：`outputTruncated=true`、stdout 长度受限、仍标记 completed。
- 超时：`limitsHit=time`、truncated 且不标完整执行。
- 运行错误：带 `error`，不冒充完整执行。

命令行：`tsc 0`；全量 **124 files / 1425 passed / 3 skipped**。

### 11.3 UI 证据（同一构建）

| 证据 | 内容 |
|---|---|
| `docs/s2-04-truncated.png` | 5000 次循环超过编辑器动画录制预算：状态条「轨迹截断 · 步骤录制预算 · 完整执行已结束 · 已录制 5000 步 · 最后录制步 #4999」，chip「已录制 5000 步 · 截断」；点“查看完整输出”后 OUTPUT 头变「OUTPUT · 完整执行」并显示完整 `12502500`，按钮变“返回逐步输出” |
| `docs/s2-04-output-truncated.png` | 程序输出 2MB（引擎默认 1MB stdout 预算）：状态条「轨迹截断（输出字节预算）· 完整执行已结束；stdout 也已截断 · 已录制 3005 步 · 最后录制步 #3004」，按钮「查看保留输出」；点开后标题变「OUTPUT · 已保留输出（截断）」，保留 1,000,000 字节 |
| `docs/s2-04-time-limit.png` | 证据脚本临时把时间预算调到 200ms（smoke 证据钩子；产品默认 6s 不变）：状态条「轨迹截断 · 运行时间预算 · 执行未结束 · 已录制 51383 步」，点“查看保留输出”后标题变「OUTPUT · 已保留输出（未跑完）」 |
| `docs/s2-04-run-error.png` | **运行时错误**（`int a[2]={1,2}; int x=a[2];`）：错误卡「运行出错 · main.cpp:3 · 数组下标越界（下标 2，长度 2）」+ hint；状态条「执行未完成 · **运行错误** · 已录制 4 步」；点“查看保留输出”后标题「OUTPUT · 已保留输出（未跑完）」 |

`docs/s2-04-shots-summary.json` 记录状态条文本、切换前后标题与输出、隔离 profile。

### 11.4 未覆盖 / 限制

- 轨迹字节预算的 UI（16 MiB 级轨迹）未取，改用引擎级三轮对照；但 **stdout 字节预算已取 UI 证据**（引擎默认 1MB，见 `s2-04-output-truncated.png`）。
- 注：命中 stdout 预算时引擎也会停止录制，因此 UI 上只会出现“轨迹截断 + stdout 也已截断”，`describeTraceStatus` 的“仅 stdout 截断”分支只对 API 级轨迹可达（有单测，编辑器到不了）。
- 超时/运行错误都已补 UI：`s2-04-time-limit.png`（200ms 时间预算 → 「运行时间预算 · 执行未结束」）与 `s2-04-run-error.png`（数组下标越界 → 错误卡 + 状态条原因「运行错误」+ 已保留输出（未跑完））。
- 预算仍不可从正式 UI 调整（产品默认 5000 步 / 16 MiB / 200000 执行步 / 6s）；证据脚本通过 smoke-only 钩子临时调整，正式版不生效。

### 11.5 结论

S2-04 的“三轮预算对照 + 截断状态可见 + 完整输出入口准确 + 非完整执行的三种情况”完成实现、单测与 UI 证据；
输出截断的按钮文案已按复核意见改为“查看保留输出”；未跑完（超时/错误或旧轨迹缺 completed）时标题显示「OUTPUT · 已保留输出（未跑完）」。
UI 覆盖步数预算与 stdout 预算两种截断，其余（轨迹字节预算、超时、运行错误）为引擎级证据；S2-04 随 S2 一并验收。

## 12. S2-05 取消与重复运行（进行中）

### 12.1 本轮改动

- **编译运行可取消**：`CompileRequest` 增加 `reqId`；`electron/cpp-compiler.ts` 维护 `reqId → child` 表，
  `cancelCompile(reqId)` 在 Windows 用 `taskkill /pid <pid> /T /F` 结束 g++ 或被测程序（含子进程树），
  并保留“编译刚结束、程序还没起”间隙的取消标记（`cancelledBeforeSpawn`），由 `compileCpp` 在启动程序前消费。
- **主进程接线**：`engine:cancel` 同时取消引擎任务与编译子进程；preload 仍是 `cancelEngine(reqId)`，编辑器
  为每次编译生成 `compile-…` 并存入 `compileReqRef`，`stop()` 同时取消动画与编译。
- **停止按钮覆盖编译**：原来只有 `running` 时显示「停止」，现在 `running || compileBusy` 都显示；
  取消后编译输出显示「已取消运行」，不再是“编译失败”。
- **编译临时目录**：支持 `CODEVERSE_COMPILE_TMP`（证据脚本指到 F:），默认仍走系统临时目录；每次 finally 清理，
  不再依赖成功路径。
- **复核 P3 收口**：取消标记只对活跃编译 reqId 记录（`knownCompiles`），动画 runId 不再撑大 Set；
- **迟到结果守卫（复核 P2）**：`realCompile` 在 `await` 之后先比较 `compileReqRef.current === compileRunId`，不一致直接返回；<br>  `finally` 只有仍是本次编译才清 `compileReqRef`/`setCompileBusy(false)`，A 被取代时不会污染 B 的按钮与输出。
- **守卫允许“被停止”写回（复核 P1 回归）**：`compileReqRef` 为 `null`（用户点了停止）时，本次结果仍允许写取消文案；<br>  只有被另一个编译 id 取代才丢弃。动画 `run()`/`runNative` 改为在 `finally` 里“仍是本次 id”才清 `requestRef` 并复位 `running`，<br>  避免清理过早导致按钮卡在“停止”。
- **预算覆盖加门禁**：`readEditorLimitsOverride()` 只有 `window.__CODEVERSE_EVIDENCE__ === true`（证据脚本设置）才生效，产品页面无法随手改预算。
  `compileCpp` 的 finally 清 `knownCompiles` / `cancelledBeforeSpawn`；编辑器编译结束清 `compileReqRef`；
  `killTree` 改为异步 `spawn('taskkill')`，取消不再同步阻塞主进程；超时与输出超限分支也改用 `killTree`，
  避免被测程序自己 fork 的子进程残留。

### 12.2 证据（同一构建）

| 证据 | 内容 |
|---|---|---|
| `docs/s2-05-cancel-compile.png` | 死循环程序（先输出一行再 `while(1)`）编译运行中，脚本等 1.5s 后点「停止」：<br>主进程日志 `[compile] taskkill pid=… status=0`，取消耗时 **985ms**（未等 8s 超时），输出区显示「已取消运行」；<br>退出后 `tasklist` 查 `program.exe` / `g++.exe` 均为 **0** |
| `docs/s2-05-cancel-gxx.png` | 6000 个函数的大源码，编译阶段（开始后 400ms）点「停止」：取消耗时 **1103ms**，输出「已取消编译/运行」，<br>`[compile] taskkill pid=… status=0` —— 证明被杀的是 **g++** 而不是等超时 |
| `docs/s2-05-double-run.png` | 连续两次点「运行」（每次等按钮恢复后立刻再点）：最终只有一份轨迹（`metas=1`）、11 步、无错误；进程表无残留 |
| `docs/s2-05-cancel-then-run.png` | 编译运行中取消（`已取消运行`）→ 立刻载入模板工程「C++：iostream 冒泡排序」并运行：138 步轨迹、无错误、进程 0/0 —— 旧任务没污染新结果 |
| `docs/s2-05-fail-then-rerun.png` | 先让真实编译失败（`main.cpp:5:11 error: expected primary-expression before ';' token`）→ 载入模板并运行：138 步、无错误 |
| `docs/s2-05-rounds-summary.json` + `s2-05-rounds.png` | **10 轮**独立进程：前 7 轮程序阶段取消、后 3 轮编译阶段取消；每轮 `taskkill status=0`、耗时 811–923ms、程序/g++/engine-host 进程 before/after 全 0，10/10 通过 |
| `docs/s2-05-cancel-animation.png` | 慢动画（300 万次写入，证据脚本临时把预算调到 2000 万步，本应约 8s）运行中点「停止」：<br>**584ms** 回到可运行态、控制台「已取消执行」、旧轨迹清空；`engineHostLog` 记录 `cancel → terminate → exit code=1 cancelled=true`；随后重跑 5000 步 |

| `docs/s2-05-cancel-then-compile.png` | 取消编译 A 后**立即再编译 B**：B 完成「编译并运行成功」、归属 `compile-…`；等 A 的迟到结果 3s 后，B 的 runId/输出/归属**未被覆盖**（final 与 B 的 meta 完全一致，控制台无「已取消」） |
| `docs/s2-05-cancel-compile-clean.png` | **干净会话**（`route=editor`，无 autorun 动画残留）单独编译→停止：776ms 拿到「已取消运行」（若取消落在编译阶段则为「已取消编译/运行」），<br>meta 为本次 `compile-…` 归属、停止按钮消失，**不再卡在「正在调用 g++…」** |

`docs/s2-05-shots-summary.json` 记录七例的取消耗时、主进程 `[compile]` 日志、`engineHostLog`（cancel/terminate/exit cancelled）、进程计数与轨迹归属；`docs/s2-05-rounds-summary.json` 记录 10 轮压力观察（含 mode 与 engine-host 计数）。

### 12.3 未覆盖 / 限制

- 五类场景已覆盖：程序阶段取消、编译阶段取消、取消后换工程运行、连续两次运行、失败后再跑；
- 动画取消的慢夹具通过证据脚本里的测试钩子实现：`window.__CODEVERSE_EDITOR_LIMITS__`（`src/editor/limits.ts`）可临时调大执行预算，产品默认预算不变（5000 步 / 20 万执行步 / 6s）。
- 该钩子有 3 个单测（`tests/editor/limits.test.ts`）锁定“只接受正整数、其余沿用默认”。
- 默认编译临时目录仍可能是 C:（`os.tmpdir()`），可用 `CODEVERSE_COMPILE_TMP` 改到其它盘；每轮 finally 清理。

### 12.4 结论

S2-05 第七增量：修掉守卫引入的 P1 回归（干净会话单独取消编译会一直停在「正在调用 g++…」）；守卫改为允许 ref=null 写回取消结果，
动画 run/runNative 在 finally 里复位 running 并清 ref；新增干净会话证据七例之外的第 8 例 `s2-05-cancel-compile-clean`（776ms、已取消运行、meta 归属本次）。


## 13. S2-06 回放与检查点（已封版）

### 13.1 本轮证据

| 证据 | 内容 |
|---|---|
| `docs/s2-06-steps-checkpoints.png` | 1206 可见步（多行 while 程序）；63/64/65、127/128/129 **每一步都记录 panels 与源码行文本**（63→`a[i % 8] = i;`、64/127→`i = i + 1;`、65/128→`while (i < 400) {`，共 2 个面板）；重访 64/128 快照逐字段一致；127 起前进 `0128→0129→0130→0131` |
| `docs/s2-06-far-jump.png` | 40 个关键帧刻度；连点 6 次「下一个关键帧」距离 `[1,10,10,11,10,10]`（**不再卡在原地**），最后「上一步」回退到 11 |
| `docs/s2-06-truncated.png` | 20000 次循环 → 录制 5000 步截断（可见 2501）；63/64/65、127/128 逐点记录 lineText+panels；127 起前进 `0128→0131`；<br>**截断轨迹的关键帧跳转**：40 个刻度，从开头连点 6 次「下一个关键帧」距离 `[1,64,64,64,64,64]`，再「上一个关键帧」回到 0258；重访 64 与末步/中段来回跳快照一致、截断 chip 保留 |
| `docs/s2-06-object-lifecycle.png` | 数组程序逐步扫描 9 个可见步：容器值 `00010203 → 10010203 → 10213203 → 10213243 → 10913243`（创建/修改 4 个元素、`a[1]=9`），最后 `return` 步面板变为「· 暂无数据 ·」（对象离开作用域清空）；共 8 个不同帧 |
| `docs/s2-06-delete-recreate.png` | **元素级**：vector 程序 9 步逐帧，`push_back(1/2/3)` 后 `123`（帧 4）、`pop_back` 后 `12`（帧 5）、`push_back(9)` 后 `129`（帧 6）；marks 命名为 beforePop/afterPop/afterPush；<br>面板值编码为“值+下标”交替拼接（`102132` = 1,0,2,1,3,2），解码取每两位首位 |
| `docs/s2-06-object-recreate.png` | **对象级**：`struct Node` 链表 16 步——两个节点（帧 7：head1 + Node2）→ `delete head->next` 后只剩 head1（帧 8，Node2 消失）→ `new Node()` 后出现 Node0（帧 12）→ 赋值后 Node9（帧 13）→ 离开作用域后面板「· 暂无数据 ·」（帧 15）；<br>覆盖“对象删除 + 重新创建 + 清空”，不是元素级 pop |
| `docs/s2-06-multidim-clear.png` | `vector<vector<int>>`：两行有数据（帧 5）→ `g[0].clear()` 后第 0 行清空、外层仍有行（帧 6）→ `g.clear()` 后「g · 0 行」（帧 7）→ 离开作用域「尚未声明」（帧 9） |
| `docs/s2-06-tree-empty.png` | 树 22 步：左右子节点齐全（帧 9：LL…RR）→ 删左子（帧 11，LL 消失）→ 删右子（帧 14，只剩 1node）→ 删根（帧 17，「· 暂无数据 ·」） |
| `docs/s2-06-stdout-steps.png` | `cout` 三行输出：控制台按步增长 `"" → alpha → alpha/beta → alpha/beta/gamma`（第 2、4、6 步），共 4 种输出快照 |
| `docs/s2-06-storyboard.png` | 算法页 9 个阶段：起点 0049/active2 → 点最后一个 → 0061/active8；再逐个点击 **0/4/7/8**：`0004/active0`、`0053/active4`、`0060/active7`、`0061/active8`（中间边界高亮均归属正确）；下一步 0062、上一步 0061 |

`docs/s2-06-shots-summary.json` 记录十例的 total/关键帧刻度/操作序列。

### 13.2 观察与未覆盖

- **关键帧重复命中（已修，P2）**：`jumpKeyframe` 原先按 rawIndex 找下一个，多个 raw 关键帧映射到同一可见步时会停在原地；<br>  现改为 `nextKeyframeVisible()`（`keyframes.ts`）：先把关键帧映射到可见步并去重，再取“下一个可见步”，前后跳都跳过同一可见步。<br>  `tests/player/keyframes.test.ts` 5 例锁定映射/去重/跳过逻辑；证据里距离由 `[1,10,0,0,0,0]` 变为 `[1,10,10,11,10,10]`。
- 已覆盖：检查点边界、关键帧远跳、截断回放、对象创建/修改/离开作用域、元素级与对象级删除重建、多维数组子行/外层清空、树逐层变空、逐步 stdout、分镜高亮归属。
- 说明：对象级帧 7/8 同在 `delete head->next;` 行，是“该行执行前/执行后”两个事件，不是重复帧。
- 未覆盖（不阻塞 S2-06）：分镜只在课程/题库/Playground 入口出现，编辑器页没有分镜（证据用算法页）。
- 口径说明：截断轨迹的关键帧按 `MAX_KEYFRAMES=40` 采样（约每 64 个可见步一个刻度），后续若调整采样策略，断言里的距离/刻度需同步。
- 仓库体积：S2-06 十张截图约 600–900KB/张，后续如需控体积可统一压缩（不阻塞功能）。


### 13.3 封版结论

S2-06 封版：检查点/关键帧/截断回放（含截断轨迹的关键帧远跳 `[1,64,64,64,64,64]`）、对象生命周期（含元素级与对象级删除重建）、多维数组清空、树变空、逐步 stdout、分镜高亮归属均有当前构建 UI 证据（10 例全 ok），全量 125 文件 / 1433 通过。

- 限制声明：分镜只在课程/题库/Playground 等 PlayerView 入口出现；编辑器页没有分镜，本证据使用算法页入口，不在编辑器页声明。

## 14. S2-07 旧工程与页面回归（已封版）

### 14.1 本轮改动与证据

| 项 | 内容 |
|---|---|
| 工程迁移函数 | `migrateProjectState` 增加结构校验 `isValidProject`（语言合法、files 非空、文件字段齐全）与统一 `pickActiveId`（activeId→entryId→files[0]）；损坏数据回退默认工程，v1/v2 共用 |
| 单测 | `tests/editor/project-migrate.test.ts` **9 例**：v1 迁移、缺 activeId、无效 entryId、v2 保留、v2 双无效回退、三类损坏回退默认、坏 workspaces 丢弃、纯函数、注入 store |
| `docs/s2-07-legacy-project.png` | 注入 **v1** 存储（`{state:{project,activeId},version:1}`）打开编辑器：自动运行得到 15 步轨迹、资源管理器显示 `main.c`；读取 localStorage 已是 **version 2** 且含 `workspaces.c`；再点运行正常 |
| `docs/s2-07-routes.png` | 依次点击导航 9 项（算法库/编辑器/题库/知识点/图谱/手册/设置/关于/总览）：每页有内容（`bodyLength>200`）、导航高亮跟随（`is-active` 与所点项一致）、编辑器页出现资源管理器，无崩溃 |
| `docs/s2-07-deep-algorithm.png` | 算法深链 `route=algorithm&id=graph/adj-matrix&variant=mistake`：标题「邻接矩阵存储」、bodyLength 3176、播放条 0093/0265 |
| `docs/s2-07-deep-problem.png` | 题库深链 `route=problems&focus=eoj-1816`：标题「OJ 题库」、bodyLength 19155、点「用本题代码生成动画」得到 0035/0098 轨迹 |
| `docs/s2-07-corrupt-project.png` | version 2 存储里放坏 project（`{name:"坏工程"}`）→ merge 结构校验回退**默认工程「单链表遍历」**：资源管理器 `main.c`、自动运行 42 步、无崩溃；触发一次写入后 localStorage 也变回默认工程（2 个文件） |
| `docs/s2-07-corrupt-binding.png` | 绑定配置存成非法 JSON（`not-json{{{`）→ 编辑器正常运行 5 步，绑定表单显示「手动结构绑定（未保存）」，无错误行 |

`docs/s2-07-shots-summary.json` 记录两例的操作与结果。

### 14.2 未覆盖 / 限制

- 旧版**绑定配置**（无 `bindingId`）兼容在 S2-03 已取证（`s2-03-old-config-ambiguous` / `s2-03-binding-identity`），S2-07 不重复；
- 旧版**多语言工作区**（v1 只有单工程）迁移后其他语言使用各自默认工程，未做“旧版曾同时存在多语言”的历史数据（v1 无此结构）；
- 旧输入：v1 的 sessionStorage stdin 不迁移（S2-01 §7 已声明），升级后首次打开输入为空，需重填一次；
- 旧轨迹：没有历史轨迹的持久化入口（trace 只存在于当前会话内存），旧轨迹兼容为 **N/A**；
- 损坏数据可恢复：工程存储损坏（同版本）由 persist `merge` 回退默认工程（`s2-07-corrupt-project`），绑定配置非法 JSON 由加载器丢弃并显示「未保存」（`s2-07-corrupt-binding`）；
- 页面范围：回归覆盖 9 项主导航 + 算法/题库两条深链；其余页面（如 g0lab、manual 之外的细页）未逐页回归，属 S3 发布回归范围；
- 页面回归是“导航可点 + 页面有内容 + 高亮正确 + 深链可进入”，逐页全量交互回归属 S3 发布回归。

### 14.3 结论

S2-07 封版：v1 旧工程可迁移并运行（结构损坏/同版本损坏均回退默认工程、activeId 统一回退），损坏绑定配置可恢复；9 项页面路由与算法/题库深链均可进入；旧输入不迁移、旧轨迹 N/A 已声明。

## 15. U1 关闭：缺 g++ 界面（2026-12-07）

- 证据脚本 `scripts/s2-u1-shots.mjs` 以 `CODEVERSE_SMOKE=1` + `CODEVERSE_FORCE_NO_CXX=1`（**仅 smoke 生效**；正式版不设置这两个变量则完全不受影响）启动，
  打开需要真实编译的 class 程序：编辑器显示「未检测到 g++」「需要 g++」徽章、编译按钮禁用；
  点「运行」提示「需要真实编译器：class、class/template；请安装 g++ 后用「编译运行」」，未出现「正在调用 g++」。
- 证据：`docs/s2-u1-no-gxx.png` + `docs/s2-u1-no-gxx.json`；单测 `tests/electron/cpp-compiler.test.ts` 新增「强制无编译器门禁」1 例。
- `S2-UNVERIFIED.md` U1 已标记关闭；`S2-02` 不再以该截图作为未取证项。
