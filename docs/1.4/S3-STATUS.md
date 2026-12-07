# CodeVerse 1.4 S3 实施状态

S2 已于 `3ae418f` 通过（C1/C2 关闭）；本文件记录 S3 目标包验收的执行证据。

## S3-01 目标包身份（Windows）

### 1. 产物与构建身份

- 提交：`d5aa56b`（产品源码；构建自与之等价的工作树）+ 证据/文档提交 `978ebe0`（`install.json` 记录 `dirty=false`）
- 构建命令：`node scripts/build.mjs` → `node node_modules/electron-builder/cli.js --win nsis portable`
- 说明：产物构建时工作区尚未提交，构建后 `electron/main.ts`、`scripts/build.mjs` 未再改动，
  因此产物与 `d5aa56b` 源码一致（后续提交仅证据/文档）。
- 工具链：Node `v24.18.0`、Electron `45.5.0`、electron-builder `26.18.0`
- 平台：Windows `10.0.26100.7171`、x64
- 应用版本：`1.4.0`（`package.json` = 1.4.0；About/Settings 通过 `app.getVersion()` 显示 1.4.0）

| 产物 | 文件 | 大小 | SHA256 |
|---|---|---|---|
| NSIS 安装包 | `release/CodeVerse-Setup-1.4.0.exe` | 146,346,671 | `70c4fb87ed6fb95d5a378658472bfe762ae3889d52d3341065e140ab730a914d` |
| 便携包 | `release/CodeVerse-1.4.0-portable.exe` | 129,931,919 | `8d24105840848dafafaba4bf2f121c535a95064b4e515920d5d774e4e7841bfc` |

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

### 5. 下一步

S3-02：Native 隔离与普通 g++ 保留（默认包无原生入口、`language=native` gate 拒绝、g++ 六类场景）。
