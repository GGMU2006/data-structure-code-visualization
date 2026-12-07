# AGENTS.md — CodeVerse 仓库工作约定

面向在本仓库工作的 AI/自动化代理。人类贡献者可参考，但不强制。

## 项目与命令

- 产品：星码 CodeVerse，Electron + React + TypeScript；解释器教学子集在 `engine/`，共享数据契约在 `shared/`。
- 依赖安装：`pnpm install`；构建：`node scripts/build.mjs`（主进程 + renderer，产物在 `dist/`）。
- 类型检查：`node node_modules/typescript/bin/tsc --noEmit`（或 `pnpm typecheck`）。
- 测试：`node node_modules/vitest/vitest.mjs run`（全量，含 Native 研究测试）；
  Native 单独跑：`node node_modules/vitest/vitest.mjs run --config vitest.native.config.ts`，
  数字单独列，不并入稳定版分母。
- 本机 PowerShell 可能禁止 `pnpm.ps1`/脚本执行策略；用 `pnpm.cmd` 或直接用 `node node_modules/...`。
- **C: 盘长期紧张**：证据脚本（s1/s2 系列）与 smoke-screens/check-variant-e2e/test-preview 的临时目录/Electron profile 默认写到仓库同级 `_codeverse-evidence-tmp/`（F:），进程退出自动清理；fetch-python 的下载包放 `_codeverse-deps/`；不要用 `%TEMP%`（C:）。可用 `CV_EVIDENCE_TMP` 改根目录。

## 硬约束

- 不推送、不合并 main、不发布、不打正式 tag，除非用户明确要求。
- 不操作真实用户数据：UI 证据必须用隔离 `--user-data-dir`，工程/输入用注入副本。
- 不扩 STL、不恢复 Native 产品化、不进入下一阶段（S2/S3）除非用户明确授权。
- 范围外能力只能“明确拒绝/仅真实编译运行”，不得用展示层修复推导解释器支持。

## 证据与口径

- 证据分两层记录：实现/测试证据 + UI 证据（截图 + 同名 `.json` 操作记录），不互相替代。
- 构建默认不含 smoke 入口；取 dev smoke/UI 证据前用 `CODEVERSE_EVIDENCE_BUILD=1 node scripts/build.mjs`，正式包构建不要设置该变量（正式包设置 `CODEVERSE_SMOKE*` 也不会执行脚本）。
- 当前构建 UI 证据脚本：`scripts/s1-shots.mjs`（S1 结构/面板）、`scripts/s1-entry-shots.mjs`（三入口）、
  `scripts/s2-01-shots.mjs`（配置身份/降级/D.3/D.2）；均通过 `electron . --smoke --smoke-project=… --smoke-script=…` 注入
  （`--smoke` 仅在 `CODEVERSE_EVIDENCE_BUILD=1` 的构建中可用）。
- 播放条显示的是过滤后可见步序号（`visibleIndex`）；Binding 的 `stepId` 后缀是原始 trace 下标，两者不同。
  跨报告对照以 `stepId` 为准。
- 可读性规模上限（S1 冻结，S3 必须延续）：≤31 节点指针树、≤50 点图、≤40 层单链深树；
  更大规模为不声明项，不得计入分母。

## 文档地图

- 阶段状态：`docs/1.4/S1-STATUS.md`、`docs/1.4/S2-STATUS.md`、`docs/1.4/S2-UNVERIFIED.md`（S2 未取证登记表，总验收逐条关闭或豁免）。
- 清单/矩阵：`docs/1.4/S1-CHECKLIST.md`、`docs/1.4/SUPPORT-MATRIX-1.4.md`。
- 验收框架与发布说明：`docs/1.4/ACCEPTANCE-S1-S3.md`、`docs/1.4/RELEASE-NOTES-1.4.0.md`。
- 修复/补证记录：`docs/1.4/S1-RECHECK-FIXES-2026-12-05.md`、`docs/1.4/S1-EVIDENCE-SUPPLEMENT-2026-12-06.md`。

## 交付习惯

- 每轮结束：跑 typecheck + 相关测试（全量若改动面大），重建后再取 UI 证据，提交写清范围与未做项。
- 未验证项明确写“未验证/不声明”，不提前标 PASS；不把“测试全绿”当成阶段通过。
