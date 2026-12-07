# CodeVerse 1.4 S3 实施状态

S2 已于 `3ae418f` 通过（C1/C2 关闭）；本文件记录 S3 目标包验收的执行证据。

## S3-01 目标包身份（Windows）

### 1. 产物与构建身份

- 提交：`b040745`（工作区干净；证据脚本 `scripts/s3-01-package.mjs` 记录 `dirty=false`）
- 构建命令：`node scripts/build.mjs` → `node node_modules/electron-builder/cli.js --win nsis portable`
- 工具链：Node `v24.18.0`、Electron `45.5.0`、electron-builder `26.18.0`
- 平台：Windows `10.0.26100.7171`、x64
- 应用版本：`1.4.0`（`package.json` = 1.4.0；About/Settings 通过 `app.getVersion()` 显示 1.4.0）

| 产物 | 文件 | 大小 | SHA256 |
|---|---|---|---|
| NSIS 安装包 | `release/CodeVerse-Setup-1.4.0.exe` | 146,346,810 | `be2597f5322c174b3b11d49097ec8fb6dcb4f9713221eba111d3b82590a6a129` |
| 便携包 | `release/CodeVerse-1.4.0-portable.exe` | 129,924,602 | `32ea56bea34cf9f4270641c4f0a85c9978fa5aeeadd2bb7557d1ab2c54c67181` |

校验和文件：`docs/s3-package/SHA256SUMS-1.4.0.txt`。

### 2. 验收结果（隔离 profile + 临时安装目录）

| 项 | 结果 | 证据 |
|---|---|---|
| NSIS 静默安装 | exit 0；安装目录出现 `星码 CodeVerse.exe` | `docs/s3-package/install.json` |
| 安装版启动 + 版本页 | 通过；Settings 页显示 `1.4.0` | `s3-01-installed-version.png/.json` |
| 旧数据（v1 扁平工程）迁移 | 通过：工程名「旧工程 2025」保留、`workspaces.c` 生成、文件数 ≥2、stdin `7 8` 保留 | `s3-01-installed-legacy.png/.json` |
| 重启保存 | 通过：同一 profile 新进程读回工程名/2 个文件 | `s3-01-installed-restart.png/.json` |
| 便携包启动 | 通过（首页渲染、版本 1.4.0） | `s3-01-portable-home.png/.json` |
| 静默卸载 | exit 0，8s 内完成；安装目录删除，残留 **0** | `install.json` |

### 3. 限制与未测

- 无代码签名证书：安装包/便携包均未签名（electron-builder 日志 `signing is skipped`）；SmartScreen 可能提示。
- macOS 本轮未测（无 macOS 测试机）；不继承 1.3 结论。
- Linux 不在 1.4 支持范围。
- 安装路径为自定义临时目录（`/D=`），未验证默认安装路径下的快捷方式/开始菜单行为；后续 S3-01 补默认路径一次。
- 安装包体积约 146 MB（含 Python 运行时/资源），未做瘦身；S3-04 记录产物体积口径。

### 4. 下一步

S3-02：Native 隔离与普通 g++ 保留（默认包无原生入口、`language=native` gate 拒绝、g++ 六类场景）。
