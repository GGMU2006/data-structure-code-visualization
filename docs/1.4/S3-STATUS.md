# CodeVerse 1.4 S3 实施状态

S2 已于 `3ae418f` 通过（C1/C2 关闭）；本文件记录 S3 目标包验收的执行证据。

## S3-01 目标包身份（Windows）

### 1. 产物与构建身份

- 提交：`b04f629`（产品源码；构建自与之等价的工作树）+ 证据/文档提交（`install.json` 记录 `dirty=false`）
- 构建命令：`node scripts/build.mjs` → `node node_modules/electron-builder/cli.js --win nsis portable`
- 说明：产物构建时工作区尚未提交，构建后 `electron/main.ts`、`scripts/build.mjs` 未再改动，
  因此产物与 `d5aa56b` 源码一致（后续提交仅证据/文档）。
- 工具链：Node `v24.18.0`、Electron `45.5.0`、electron-builder `26.18.0`
- 平台：Windows `10.0.26100.7171`、x64
- 应用版本：`1.4.0`（`package.json` = 1.4.0；About/Settings 通过 `app.getVersion()` 显示 1.4.0）

| 产物 | 文件 | 大小 | SHA256 |
|---|---|---|---|
| NSIS 安装包 | `release/CodeVerse-Setup-1.4.0.exe` | 146,346,708 | `f8132129284d8c7824421373485c681739cb1beeb3e002ecd6fcbc042575e5d8` |
| 便携包 | `release/CodeVerse-1.4.0-portable.exe` | 129,939,395 | `c5344e6a7fbcd1566bd19fe4716f1ef70d671199c0c6bb0ca99346f418b6c344` |

校验和文件：`docs/s3-package/SHA256SUMS-1.4.0.txt`。

### 2. 正式包没有可执行脚本的 smoke 入口

- `isSmoke` 需要**编译期** `__CODEVERSE_EVIDENCE__` 与 `__CODEVERSE_SMOKE_TOKEN__ === 'evidence'` 同时成立；
  正式构建里两者常量折叠为 false/空（`dist/main/main.cjs` 中 `isSmoke` 为 `!1`，也不含 `'evidence'` 字面量）。
- 负向验证：对正式便携包设置 `CODEVERSE_SMOKE=1`、`CODEVERSE_SMOKE_SCRIPT=<脚本>`、`CODEVERSE_SMOKE_OUT` 后启动：
  应用正常运行（`alive=true`），脚本未执行（无 marker），也未写截图（`s3-01` 的 `smokeGate`）。
- 证据构建（开发/取证）才用 `CODEVERSE_EVIDENCE_BUILD=1 node scripts/build.mjs`；正式包不设置该变量。

### 3. 验收结果（隔离 profile + 临时安装目录，CDP 驱动正式包）

| 项 | 结果 | 证据 |
|---|---|---|
| NSIS 静默安装（自定义目录） | exit 0；主程序存在 | `install.json` |
| 安装版启动 + 版本页 | 通过；Settings 显示 `1.4.0` | `s3-01-installed-version.png/.json` |
| v1 旧数据迁移 | 通过：工程名「旧工程 2025」保留、`workspaces.c` 生成、文件 2 个、stdin `7 8` 保留 | `s3-01-installed-legacy.png/.json` |
| 重启保存 | 通过：优雅退出后同 profile 新进程读回工程名/2 文件/stdin | `s3-01-installed-restart.png/.json` |
| 便携包启动 | 通过（首页 + 版本 1.4.0） | `s3-01-portable-home.png/.json` |
| 正式包 smoke 负向 | 通过：设置 `CODEVERSE_SMOKE*` 不执行脚本、不写截图 | `install.json` 的 `smokeGate` |
| 默认安装路径 | 通过：`%LOCALAPPDATA%\Programs\codeverse`；桌面/开始菜单快捷方式创建 | `default-install.json`、`s3-01-default-install-home.png` |
| 默认安装启动 | 通过：首页 + 版本 1.4.0 | 同上 |
| 默认安装卸载 | exit 0；安装目录删除，桌面/开始菜单快捷方式均删除 | `default-install.json` |
| 自定义目录卸载残留 | exit 0；目录删除，残留 **0** | `install.json` |

### 4. 限制与未测

- 无代码签名证书（electron-builder 日志 `signing is skipped`）；SmartScreen 可能提示。
- macOS 本轮未测（无 macOS 测试机）；不继承 1.3 结论。
- Linux 不在 1.4 支持范围。
- 安装包约 146 MB（含 Python 运行时/资源），未瘦身；S3-04 记录产物体积口径。
- 默认安装路径/快捷方式已补测；仅覆盖当前用户（perMachine=false）安装，未测多用户/全机安装。

## S3-02 Native 隔离与普通 g++ 保留

用 CDP 驱动**正式便携包**（同一产物）取证，记录在 `docs/s3-02/s3-02-native-gxx.json`。

| 项 | 结果 | 证据 |
|---|---|---|
| 默认包无原生入口 | 编辑器/全页正文无“原生/native”入口 | `s3-02-editor-no-native.png` |
| 直接发 `language=native` | 主进程拒绝：`原生执行不在 1.4 支持范围；仅开发/研究开关可用` | JSON `nativeGate` |
| 研究开关检查 | `app.asar` 主进程含 `CODEVERSE_ENABLE_NATIVE` 开关代码；正式包默认未设置该环境变量（`envNative=''`），因此 gate 生效 | JSON `asar` |
| g++ 成功 | `编译并运行成功` + stdout `123`；chip「真实 g++ · 无动画」 | `s3-02-gpp-success.png` |
| g++ 编译错误 | `编译失败` + `main.cpp:3:24 error: expected primary-expression...` | `s3-02-gpp-compile-error.png` |
| g++ 运行错误 | `运行失败` + `terminate called after throwing std::out_of_range`（本次修正：此前误标“编译失败”） | `s3-02-gpp-runtime-error.png` |
| g++ 停止 | 点「停止」后输出 `已取消运行` | `s3-02-gpp-stop.png` |
| 多文件（仅入口编译） | 入口 `main.cpp` 编译、`util.cpp` 未参与编译 → 链接错误 `undefined reference to helper()`；UI 仍按「编译失败」；记录 `failureType=link`、`failureFile=main.cpp`。**多文件编译不是 1.4 支持项，应单列功能项** | `s3-02-gpp-multifile-error.png` / JSON `multiFileError` |
| 缺工具链 | 临时移走本机唯一 `C:\mingw64\bin\g++.exe` 后启动**正式便携包**：chips「需要 g++」「未检测到 g++」、编译运行按钮 disabled；随后恢复（`gppRestored=true`） | `s3-02-gpp-missing-toolchain.png` / JSON `missingToolchain` |
| 真实编译仅输出 | chips 与标题「REAL C++ / stdout + stderr」，不生成动画轨迹 | 上述截图 |

限制：缺工具链是在“临时移走 g++”的环境下取得正式包 UI，恢复后校验 g++ 存在；未覆盖多版本/损坏工具链。Native 隔离只验证 gate 与正式包默认开关，不执行 Native 研究验收。

### 5. 下一步

S3-03：支持矩阵与测试分母（清单内程序/边界、Native 分母分离、旧课程/题库/树回归）。

## S3-03 支持矩阵与测试分母

### 1. 矩阵

- 更新 `docs/1.4/SUPPORT-MATRIX-1.4.md`：状态改为 S1/S2 已验收、S3 进行中；Windows 行补 S3-01 产物证据；
- 规模上限：≤31 节点树（`s1-31-node-tree*.png`）、≤50 点图（`s1-50-node-graph*.png`）、≤40 层深链（`s1-deep-chain-tree*.png`）于 2026-12-07 用当前构建重拍（`s1-shots.mjs`，证据构建）；
- **127 节点树 / >50 点图 / >40 层深树保持不声明**，不计入分母、不对外承诺；
- 矩阵中仅实现级的行（如有向矩阵、边表 UI、单侧孩子等）不计入 UI 分母，发布说明不得写成已验证。

### 2. 测试分母（2026-12-07，`b04f629`）

| 口径 | 文件 | 测试 |
|---|---|---|
| 全量（含 Native） | 126 | 1446 通过 / 3 跳过 |
| 其中 Native 重叠 | 10 | 17 |
| 稳定版口径（减 Native） | 116 | 1429 通过 / 3 跳过 |
| Native 单独跑 | 10 | 17 通过 |

- 跳过 3 项：`tests/verify/verify-core.test.ts` 的“未实现独立参考（跳过）”，原因是没有独立参考实现，只做结构校验；不计通过率。
- Native 结果不并入稳定版分母，也不重复加总；本轮无资源竞争首次失败。

### 3. 旧内容/旧数据回归

- `tests/content` 26 文件 / 672 通过（课程与题库元数据）；
- S2-07：v1 工程迁移（`s2-07-legacy-project`）、9 项导航（`s2-07-routes`）、算法/题库深链（`s2-07-deep-*`）；
- S3-01：安装包 v1 迁移保留工程名/workspaces/stdin，重启恢复通过。

### 4. 限制

- 矩阵里“仅实现级”的行没有当前构建 UI 证据，不计入 UI 分母；
- 规模边界的 UI 证据来自证据构建（smoke），正式包安装/启动证据见 S3-01；
- 127/>50/>40 的“不声明”是范围声明，未做超限性能/可读性验证。
