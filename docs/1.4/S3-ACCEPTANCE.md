# CodeVerse 1.4 S3 阶段验收汇总（供验收方签字）

日期：2026-12-08
状态：**汇总，不是验收通过报告**；最终结论由验收方给出。

## 0. 快照

- 产品源码：`b04f629`（安装包构建所用源码）；S3-02 之后新增 `tests/perf/*` 与文档，最新全量 128 文件 / 1448 通过 / 3 跳过。
- 产物：`CodeVerse-Setup-1.4.0.exe`（`f8132129…42575e5d`，146,346,708B）；`CodeVerse-1.4.0-portable.exe`（`c5344e6a…418b6c344`，129,939,395B）。
- 工具链：Node 24.18.0、Electron 45.5.0、electron-builder 26.18.0；Windows 10.0.26100.7171 x64。
- typecheck 0；BOM 0；全量 128/1448/3。

## 1. 逐项结论

| 项 | 结论 | 关键证据 | 备注 |
|---|---|---|---|
| S3-01 目标包身份 | 通过 | `docs/s3-package/`（install.json、SHA256SUMS、安装/版本/迁移/重启/默认路径/卸载截图） | 无签名、仅当前用户安装、macOS 未测 |
| S3-02 Native 隔离与 g++ | 通过 | `docs/s3-02/`（native gate 拒绝、无原生入口、钩子惰性、成功/编译错误/运行错误/停止/缺工具链） | 缺工具链为临时移走 g++ 的正式包证据 |
| S3-03 支持矩阵与测试分母 | 通过 | `docs/1.4/SUPPORT-MATRIX-1.4.md`、`s1-31/50/deep` 当前构建重拍、分母 §11 | 127/>50/>40 不声明；UI 分母与测试分母分开 |
| S3-04 性能 | 通过（附已知问题） | `docs/s3-04/`（perf.json、rounds.json、rounds-session.json、trace-size.txt） | 阈值全过；同进程 RSS +208MB（utility +173MB）列已知问题 |
| S3-05 用户任务可读性 | **豁免**（非通过） | `docs/s3-05/results.json`（verdict=豁免，0 参与者） | 验收方书面豁免；外部记录：`F:/Projects/DataStructureCodeVisible/CODEVERSE_1_4_S3-05_S3-06_RECHECK_1655afb_2026-12-08.txt` |
| S3-06 外部 OJ 与发布说明 | 通过 | `docs/s3-06/oj-coverage.json`、`tests/perf/oj-coverage.test.ts`、`RELEASE-NOTES-1.4.0.md` | 15 样本：可动画 3、仅编译 10、拒绝 1、错误 1（stack-brackets） |
| S3-07 U4 运行方式徽章 | **豁免**（不实现） | `docs/1.4/S3-07-U4-DECISION.md`；发布说明“不提供运行方式徽章” | 不改产品代码、不重建产物 |

## 2. 支持矩阵与分母

- 平台：Windows x64 已验证；macOS 未测；Linux 未声明。
- 规模：≤31 节点树 / ≤50 点图（50×50 矩阵）/ ≤40 层深链；127 节点树、>50 点图、>40 层深树**不声明**。
- 测试分母：稳定版 = 全量减 Native；S3-03 记录 126/1446/3（Native 10/17），新增 perf 测试后当前 128/1448/3；Native 单独 10/17 不并入。
- UI 分母只算有当前构建截图的矩阵行；仅实现级不计。

## 3. 已知问题（随 1.4.0 发布）

1. 同进程 10 轮 RSS 459→667MB（+208MB，utility 46→219MB）；JS heap 可回落、RSS 不回落（进程级缓存，非 JS 泄漏）。
2. 多文件编译不支持：只编译入口文件，其他文件错误可能表现为链接错误。
3. 外部 OJ：`modern/stack-brackets` 期望 `YES/NO/YES`，实际 `NO/NO/NO`；可动画≠结果正确。
4. trace 体积为引擎级测量（UI 不暴露）；性能计时含 CDP 往返。
5. 安装包无签名、约 146MB、仅验证当前用户安装；macOS 未测；Linux 不支持。
6. S3-05 用户可读性未实测（豁免）；U4 不提供运行方式徽章（豁免）。

## 4. 建议结论

**可发布候选**：S3-01/02/03/04/06 有当前构建证据，S3-05/U4 为验收方书面豁免，发布说明与支持矩阵一致；已知问题已列入发布说明。

不宣称“S3 完整通过”或“可发布”；最终意见见 `F:/Projects/DataStructureCodeVisible/CODEVERSE_1_4_S3_FINAL_ACCEPTANCE_6886ce8_2026-12-08.txt`（可发布候选，附两项待签字豁免）。若改产品代码或重建产物，本结论失效。
