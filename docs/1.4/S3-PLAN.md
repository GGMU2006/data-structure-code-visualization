# CodeVerse 1.4 S3 目标包验收计划

依据：`F:/Projects/DataStructureCodeVisible/CODEVERSE_1_4_S3_ACCEPTANCE_PROMPT_2026-12-05.txt`。
S2 已于 `3ae418f` 通过（C1/C2 关闭）；本计划只覆盖 S3，不扩 STL、不开启 Native 产品化。

编号说明：本计划采用**提示词编号 S3-01…S3-06**。`ACCEPTANCE-S1-S3.md` 的阶段内编号
（S3-01…S3-10）与之不是一一对应，核对时以本计划的“对应验收框架项”列为准；U4 不占 S3 编号，列附录 S3-07。

## 0. 通用约束

- 每项证据分层记录：测试/夹具、引擎执行、Electron UI、安装包、用户观察，互不替代。
- 只在临时目录或隔离 `--user-data-dir` 运行；既有数据用副本，不修改真实用户数据。
- 记录实际提交、工作区状态、构建命令、依赖/应用版本、产物 SHA256、OS/架构/测试机配置。
- 未测项标“未验证”并写缺口；不编造截图或数字；失败项不得移出清单。
- 稳定版测试与 Native 研究测试分开报告，Native 不并入稳定版分母。

## 1. S3-01 目标包身份

**目标**：用真实安装产物在隔离环境验收，而不是源码运行/网页截图。

- 平台：Windows 优先；macOS 明确“本次验证内容/未测项”，不继承 1.3 结论；Linux 不在本轮范围。
- 身份记录：提交（短 SHA）、工作区、构建命令、electron/依赖版本、应用版本、产物文件名与 SHA256、OS/架构/测试机。
- 产物清单（本轮都出，分别记录 SHA256 与安装路径）。命名以 `electron-builder.yml` 的
  **target 级 `artifactName`** 为准（顶层 `CodeVerse-${version}-${arch}-${target}.${ext}` 会被覆盖）：
  1. **Windows NSIS 安装包**：`CodeVerse-Setup-<version>.exe`（`nsis.artifactName: CodeVerse-Setup-${version}.${ext}`）→
     安装器允许改目录，**记录实际安装路径**，不写死 `%LOCALAPPDATA%\Programs\CodeVerse`；
  2. **Windows 便携包**：`CodeVerse-<version>-portable.exe`（`portable.artifactName: CodeVerse-${version}-portable.${ext}`）→
     放置路径记录到临时目录；
  3. 若构建配置只产出其中一种，写明缺哪种及原因，不把源码运行当替代。
- 版本：`package.json.version` 已定为 **1.4.0**；应用内版本来自 `app.getVersion()`（About/Settings/状态栏），
  `CODEVERSE_TEST_LABEL` 仅在证据脚本里覆盖显示；`productName` 在 `electron-builder.yml`（不在 package.json）。
  S3-01 需核对 `package.json.version`、产物文件名、About/Settings 显示三处一致。
- 产物内启动：隔离 `--user-data-dir` 启动**实际安装产物**，验证安装、启动、旧数据副本读取与迁移、重启保存、卸载残留。
- 证据：安装/启动/版本页截图 + 产物校验和 + `install.json` 操作记录。
- 对应验收框架项：S3-01、S3-09。

## 2. S3-02 Native 隔离与普通 g++ 保留

**目标**：正式包默认无 Native 入口；普通真实 g++ 路径照常可用。

- 默认正式包无“原生快照”入口；直接发 `language=native` 请求按默认 gate 拒绝（截图/日志）。
- 检查前端构建与主进程开关；说明显式研究开关的可用范围；确认正式产物不误带研究开关。
- 普通 g++：输入/输出/编译错误/运行错误/停止/缺工具链提示六类各一例；真实编译成功仅显示输出，不冒充动画完成。
- 不需要执行研究分支全部 Native 验收；门禁 + 正常路径即本项证据。
- 对应验收框架项：S3-03、S3-04。

## 3. S3-03 支持矩阵与测试分母

**目标**：支持声明与真实能力一致，分母透明。

- 必验清单内程序/输入/边界全部通过；列出跳过项及原因；支持矩阵实体 `docs/1.4/SUPPORT-MATRIX-1.4.md` 更新。
- 规模上限写入矩阵：≤31 节点指针树、≤50 点图、≤40 层单链深树；**127 节点树 / >50 点图 / >40 层深树不得声明为支持**。
- 测试分母：报告全量配置是否包含 Native、两类分母与重叠；单独跑的 Native 项不重复加总；资源竞争首次失败保留原始日志，重跑成功不抹掉失败。
- 分层报告：typecheck、相关回归、全量、UI、产物测试分别列。
- 旧课程、题库、图树三入口接线、1.3 工程兼容做必要发布回归；不能只验证新样例。
- 对应验收框架项：S3-02、S3-05、S3-06、S3-07。

## 4. S3-04 性能：必须真实 UI

**目标**：在主方案冻结指标下测真实 UI，不测完后调口径。

- 指标（**本阶段最终口径，先冻结后测**；以主方案 2026-12-05 建议为基准）：操作可见反馈 P95≤200ms；暖首帧 P95≤3s、冷首帧≤8s；跳步 P95≤150ms；停止到可重跑 P95≤1s。测完不得改口径；未达标如实报告。
- 采样：暖测≥20 次、冷测≥5 次；保留原始值、P50/P95/最大值与失败；进程清理与峰值资源另记。
- 场景：点击运行→首个可交互帧、首次远跳、缓存命中跳步、停止反馈、实际释放资源。
- 固定对象（不得替换）：1000 元素 vector、20×20 全表写、长字符串排序/比较、20/50 节点图、31/127 节点树、深链树。
- 超观察窗口另测明确降级（不得静默裁剪换性能通过）。
- 完整录制与截断分别测 stdout/完成状态、trace 体积、渲染耗时、应用进程峰值内存。
- 10 轮运行/取消/重跑观察残留增长，按任务/worker/子进程分别列。
- JS heap、trace JSON、整应用 RSS 不得混称；Node `objectAt` 只作附录，不替代 UI 首帧。
- 工具取不到的指标标“未验证”，不凭肉眼写毫秒。
- 对应验收框架项：S3-08（首帧/跳步/停止）、S3-07（观察窗口降级）。

## 5. S3-05 用户任务可读性

**目标**：非实现者用正式候选包独立完成四类任务。

- 参与者：≥3 名非本轮实现者；独立完成 A/B/C/D：
  - A 粘贴支持程序→输入→运行→修改重跑，说明动画输入来源；
  - B 找到容器变化、读长字符串、说明比较/排序结果（不能只看终态 stdout）；
  - C 找到图中指定边与孤立点、树根与左右孩子；
  - D 理解截断/不支持提示并选正确后续操作。
- 门槛（**冻结**）：≥10/12 项无需开发者代操作完成；这是小样本可用性门槛，不证明总体满意度。
- 记录：完成/失败、耗时、求助、误读、原话；缺参与者则整项“未验证”。
- 权重/方向/当前帧/运行模式的误读属需修复问题，不能用平均成功数抵消。
- 对应验收框架项：S3-08（用户可读性部分）。

## 6. S3-06 外部 OJ 改善与发布说明

**目标**：固定外部样本的可动画/可执行边界如实报告；发布说明只承诺已验证组合。

- 固定外部 OJ 样本：用户三份代码取 `CODEVERSE_1_4_OJ_BASELINE_2026-12-04.txt` 的样例 A（概率滚动 DP）/ B（循环与前缀和）/ C（字符串拼接排序）；非种子样本固定为 `tests/oj-compat/probes.ts` 的 12 个 modern probes：`modern/pair-sort`、`modern/map-vector`、`modern/set-unique`、`modern/stack-brackets`、`modern/queue-rotate`、`modern/priority-queue`、`modern/struct-sort`、`modern/stable-string`、`modern/tuple`、`modern/bitset`、`modern/stringstream`、`modern/array-max`；执行前把实际 id 写进证据，输入与基线一致。
- 不把三个种子全通过写成“绝大部分常见 OJ 已支持”；拒绝不计入动画成功率；无题面约束只对照实际样本。
- 发布说明：只承诺本轮清单实际验证组合；图树表示法与三入口一致；普通 g++ 与 Native 动画区别写清；修正 macOS/Linux 研究顺序旧文；同步平台、限制、未实现能力、观察窗口、预算、开关、已知问题。
- 不得承诺“保存结构配置后同名变量仍精确重绑”，以 S2-01 结果为准。
- G0 no-go 保留；S1/S2/S3 状态分别明确；通用 OJ 目标仍延期。
- 对应验收框架项：S3-10。

## 7. 附录 S3-07（U4 决策，不占 S3 编号）

- 课程页/题库页是否加“运行方式徽章”：实现 + UI 证据，或写入发布说明/`S2-UNVERIFIED.md` U4 的豁免文案。
- 决策需说明理由与影响范围。

## 8. 关闭标准

- 同一最终提交/产物下，S3-01…S3-06 必验项通过；支持声明与真实能力一致。
- 不允许：关键跳过、用户可见错数据、数据损坏、无法取消重跑、正式包意外开启 Native。
- 性能或用户任务门槛未达必须报告，不得用措辞自动豁免。
- 输出报告与证据索引，结论三选一：**可发布候选 / 不建议发布 / 证据不足**；报告通过不授权执行发布动作。

## 9. 证据与命令约定

- 脚本：`scripts/s3-*.mjs`（隔离 profile + 注入副本 + 截图 + 同名 JSON）；安装包证据单独目录 `docs/s3-package/`（产物校验和、安装记录）。
- 正式包构建：`node scripts/build.mjs`（无 smoke 入口）；开发/取证需要 dev smoke 时用 `CODEVERSE_EVIDENCE_BUILD=1 node scripts/build.mjs`，正式包不设置该变量。
- S3-01 安装包证据用 Chrome DevTools Protocol 驱动正式安装产物（`scripts/s3-01-package.mjs` → `scripts/s3-01-default-install.mjs`），不依赖内置 smoke。
- 报告：`CODEVERSE_1_4_S3_ACCEPTANCE_REPORT_<短SHA>_<YYYYMMDD-HHmm>.txt` 写到仓库父目录。

## 10. 已知限制（随包发布）

- 旧版本 sessionStorage 的 stdin 不迁移，升级后需重填一次。
- 教学分镜只在课程/题库/Playground 的 PlayerView 入口提供，编辑器页没有分镜。
- 默认编译临时目录可能落在 `%TEMP%`（C:），可用 `CODEVERSE_COMPILE_TMP` 改；每轮 finally 清理。
- Native 采集/调试仅为 Windows 原型 R&D，不在 1.4 支持清单；G0 no-go 保留。
