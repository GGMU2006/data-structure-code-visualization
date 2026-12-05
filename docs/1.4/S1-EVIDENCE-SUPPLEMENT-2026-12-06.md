# S1 证据补充轮（复验方 5 项要求）

日期：2026-12-06  
基线：`eaf5379`（`39c6515` 修复 + 文档回填），本轮**重新构建**后采集  
性质：开发侧补证，不构成 S1 独立验收通过

本轮只做复验方要求的 5 件事，不改产品实现（除证据脚本），不扩展 STL、不进入 S2/S3、未推送/发布。

## 1. 三入口重拍（同构建、同程序、同输入）

构建：`node scripts/build.mjs`（主进程 + renderer），隔离 `--user-data-dir` 每次运行独立临时目录。
采集脚本：`scripts/s1-entry-shots.mjs`；每张截图配同名 `.json`（含操作与量测）。

图：`graph/adj-matrix` + 输入 `4 3 / 0 1 1 / 1 2 1 / 0 2 1`（0 起编号，点 3 孤立）。
树：`tree/inorder` + 输入 `1 -1 2 3 -1 -1 -1`。

| 入口 | 截图 | runId:step | 结构一致性 |
|---|---|---|---|
| 课程 | `docs/s1-entry-course-graph4.png` | `req-…:126` | 4 点 / 3 边 / 无向 / 孤立点 3 |
| 题库 | `docs/s1-entry-problem-graph4.png` | `problem-code-…:118` | 同上 |
| 编辑器 | `docs/s1-entry-editor-graph4.png` | `edit-…:126` | 同上 |
| 课程 | `docs/s1-entry-course-tree3.png` | `req-…:108` | 3 节点 / 根 1 / 根左空 / 根右 2 / 2 左 3 |
| 题库 | `docs/s1-entry-problem-tree3.png` | `problem-code-…:116` | 同上 |
| 编辑器 | `docs/s1-entry-editor-tree3.png` | `edit-…:108` | 同上 |

三入口的 `runId` 前缀分别来自真实请求（`course` / `problem-code` / `edit`），`stepId` 后缀是
**原始 trace 下标**，与上一批 `THREE-ENTRY-BINDING.md` 记录的 126/118/126、108/116/108 一致。
三入口的节点/边/标签/方向/孤立点/根与左右关系逐项相同；节点 `sub`（对象 id）因运行实例不同而不同，
这是符号化 id，不是结构差异。

采集细节（可复核）：
- 课程页在挂载时立刻请求引擎，若引擎宿主尚未就绪会报“引擎正忙”；脚本在页面出现“运行”按钮后
  重新点击一次运行，再等待轨迹（截图里的报错框不是最终状态）。
- 题库入口走真实点击：`题库 → eoj-1816 / lc-94 抽屉 → 用本题代码生成动画`。
- 编辑器入口用 `?route=editor&algo=…&autorun=1` 导入同一份课程源码与同一输入。

## 2. 长字符串重拍（S1-05-03）

`docs/s1-strings-long.png` + `.json`：`vector<string>` 两个元素，长度 63 / 45 字符。

- 面板标题：`a · 2 个字符串 · 最长 63 字符`
- 分段渲染：`[0.0]` 48 字符、`[0.1]` 15 字符、`[1]` 45 字符
- 结构绑定 DOM 里 `…` 计数为 `0`（`.json` 的 `chipClipped`），即最终文本没有被二次截断

说明：教学子集的 string 槽是 64 字节（最多 63 字节），所以这里不用 100 字符样例；
更长的字符串属于“超槽容量”明确报错路径，不是本项要证明的显示能力。

## 3. 保存配置的同名重绑（实测结论：已知限制）

证据：`docs/s1-saved-binding-samename.png` + `.json`。

程序：`main` 与 `walk` 各有一个 `root`（`walk` 里 `Node *root = p;`），调用 `walk(root)` 时两帧同时存在。

| 观测点 | 结果 |
|---|---|
| 未保存配置（用面板身份 `bindingId`） | 绑定成功：2 节点 / 根 1，无错误 |
| 点击“保存结构配置”后 | 立刻报错：`第 15 步变量 root 在多个调用帧中出现，请指定 bindingId` |
| 点击“运行”重跑后（仍在同一步） | 同一报错，未恢复 |

原因：`codeverse:binding:*` 只存 `{kind, variable, leftField, rightField}`（实测存储值见 `.json` 的
`savedConfig`），不含 `bindingId`；读回后按变量名解析，两帧同名即歧义。

处置：**不在 S1 修改配置结构**（属 S2-01 工程状态/配置持久化范围），在清单限制中记为
“保存配置不含绑定身份，同名跨帧时按名字解析会歧义；S2-01 需带 bindingId 或提供选择”。
本轮没有把它算作 S1 通过项。

## 4. 文档口径修正

**① 播放条位置与 stepId 不是同一编号。**
播放条显示的是“过滤后可见步序号”（`visibleIndex + 1 / totalVisible`，`skipNoChange` 会过滤无变化步），
Binding 的 `stepId` 后缀是**原始 trace 下标**。两者一般不等，例如 31 节点树截图里播放条是
`0256 / 0257`，而同一步的 `stepId` 是 `…:316`。本清单与新增证据都同时记录两者：
`*.json` 里有 `visibleIndex`（操作记录）与 `header/footer` 里的 `stepId`；跨报告对照请以 `stepId` 为准。

**② S1-R05 的 UI 证据与 API 证据分开写。**
- UI（本轮 `s1-r05-identity-binding.png`）：**自动消歧**——面板自带 `variableName + bindingId`，
  同名 `root`（main / makeRoot）各自成面板，结构绑定取到 main 的 root（2 节点·根 1），不再报错。
- 单测（`tests/shared/binding-identity.test.ts`）：**API 显式 ID**——同一帧两个同名 `root` 分别用
  `outer` / `inner`，断言最终 `rootId` 与 label；另覆盖跨帧同名、历史跳步、ID 不存在、名字不一致。
- 两者不能互相替代：UI 没有手动输入 `bindingId` 的入口，API 用例也不证明面板自动消歧。

## 5. S1-05-09 处置：改为范围排除（N/A）

复验方建议不在清单里吊着 UNVERIFIED；本轮采纳并**在范围冻结里先声明规模上限**：

> 本版可读性只对 ≤31 节点指针树、≤50 点图、≤40 层单链深树声明；更大规模（如 127 节点树、
> >50 点图、>40 层深树）不在本版声明内，也不作为 S1 分母。

对应地 S1-05-09 由 UNVERIFIED 改为 **N/A（范围冻结）**，并保留说明：布局仍带最小间距保护
（不会互相覆盖），但本版不为该规模的可读性、缩放体验给承诺或证据；若后续要声明，需补同规模 UI 证据。

## 6. 本轮验证

- 产品代码与上轮一致（本提交只改证据脚本与文档），仍重跑：`tsc --noEmit` 通过；
  定向 S1 回归与全量见 `docs/1.4/S1-STATUS.md` 的本轮记录。
- 证据脚本：`scripts/s1-shots.mjs`（11 张）、`scripts/s1-entry-shots.mjs`（7 张），
  汇总 `docs/s1-shots-summary.json`、`docs/s1-entry-shots-summary.json`。

## 7. 仍未覆盖

- 三入口只覆盖无向矩阵图与指针树；有向/邻接表/边表未三入口覆盖（沿用旧限制）。
- 三入口前进/后退仍只有课程页 DOM 记录，题库/编辑器没有自动化 UI 回归。
- 保存配置缺 `bindingId`（见第 3 节），归 S2-01。
- 更大规模可读性不在本版声明内（见第 5 节）。
