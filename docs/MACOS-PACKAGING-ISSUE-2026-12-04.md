# macOS 测试包「已损坏，无法打开」问题报告

- 报告日期：2026-12-04
- 影响版本：v1.1.2（macOS arm64 / x64，DMG + ZIP 共 4 个产物）
- 修复版本：1.1.2-test02（本地测试分支 `test/mac-1.1.2-test02`，提交 `fc0cd53`）
- 结论：**已修复，M5 / macOS 26 真机安装与启动通过**
- 严重级别：高（macOS 平台对外产物 100% 无法安装，阻塞全部 Mac 端验收）

---

## 1. 摘要

v1.1.2 的 macOS 安装包在测试者机器上双击后弹出系统级提示：

> “星码 CodeVerse”已损坏，无法打开。你应该将它移到废纸篓。
> “Chrome”于今天 23:51 下载了此文件。

该提示并非文件损坏，而是**整个 `.app` 没有任何代码签名**：electron-builder 配置 `mac.identity: null` 时不会签任何东西，浏览器下载又给文件打上隔离标记（`com.apple.quarantine`），Gatekeeper 首次校验发现签名缺失，统一报成“已损坏”。

修复方式是在打包后补一道 ad-hoc 自签（新增 `afterPack` 钩子），并在 CI 增加签名门禁；真机复测已能正常安装启动。

---

## 2. 影响范围

| 项目 | 影响 |
| --- | --- |
| macOS arm64 DMG / ZIP | 全部不可用，浏览器下载后必然弹「已损坏」 |
| macOS x64 DMG / ZIP | 同上 |
| Windows 安装版 / 便携版 | 不受影响（Windows 不校验 macOS 代码签名） |
| 文档 | `README.md` 第 42 行、第 50 行的“首次右键打开”指引对本问题无效，会误导测试者 |
| 发布渠道 | GitHub Release v1.1.2 的 4 个 macOS 产物仍在线，新用户继续会踩 |

---

## 3. 现象与复现

**复现步骤（macOS 15 / 26）**

1. 用 Chrome / Safari 下载 `CodeVerse-1.1.2-mac-arm64.dmg`（浏览器会给文件打 `com.apple.quarantine`）；
2. 双击挂载，把「星码 CodeVerse」拖入 `/Applications`；
3. 双击启动 → 弹出「已损坏，无法打开」对话框，只有「取消 / 移到废纸篓」两个按钮，右上角一个 `?` 帮助入口。

**关键点**

- 对话框**没有**「仍要打开」，进「系统设置 → 隐私与安全性」也找不到该 App 的放行条目——那是“未验证开发者”才有的路径，“已损坏”不走这条。
- 因此 README 里写的“右键 → 打开”在此场景下必然失败，测试者会误以为包本身打包失败或传输损坏。
- 若照对话框点「移到废纸篓」，应用会被直接删除，需要重新下载。

---

## 4. 根因分析

### 4.1 直接原因：整包无签名

拆开 v1.1.2 的两个 ZIP 检查签名封条：

```
CodeVerse-1.1.2-mac-arm64.zip → _CodeSignature 条目数：0
CodeVerse-1.1.2-mac-x64.zip   → _CodeSignature 条目数：0
```

即 `.app` 内既没有 `Contents/_CodeSignature/CodeResources`，也没有任何嵌套签名——不是“签名过期/无效”，而是**从未签过**。

### 4.2 为什么没签

1. `electron-builder.yml` 中 `mac.identity: null`。该值在 app-builder-lib 里走 `MacTargetHelper.handleNullIdentity()`：只打一行 `skipped macOS code signing` 然后 `return false`，一个二进制都不签。
2. `.github/workflows/build-macos.yml` 又设置了 `CSC_IDENTITY_AUTO_DISCOVERY: 'false'`，连自动查找证书都关闭。
3. 结论：CI 产物先天就是裸包，与测试者的网络、解压工具无关。

### 4.3 为什么是“已损坏”而不是“未验证开发者”

- Gatekeeper 只在文件带隔离标记时做首次评估；签名缺失/无效时，系统归为“应用损坏”，文案即「已损坏，无法打开」。
- macOS 15 起移除了「右键 → 打开」的绕过路径，“已损坏”也不提供「仍要打开」，所以没有任何 GUI 自救手段。
- 另外，Apple Silicon 上内核要求可执行代码至少有 ad-hoc 签名；即使绕过 Gatekeeper，包内未签名的内嵌 CPython（`Contents/Resources/python/bin/python3.12`、`libpython3.12.dylib`、`lib-dynload/*.so`）仍可能在“运行代码”时被拒绝加载。

### 4.4 已排除的可能

| 怀疑点 | 排查结果 |
| --- | --- |
| 下载/传输导致文件损坏 | 包结构完好：Framework 符号链接（`Versions/Current` 等）齐全，内嵌 Python 完整 |
| ZIP 解压丢失符号链接 | 解压后符号链接存在，条目数 2441，结构正常 |
| DMG 构建失败 | DMG 可正常挂载，拖拽安装无异常 |
| 测试者操作错误 | 同一文件在任何 Mac 上都会复现，属于产物问题 |

---

## 5. 修复方案

### 5.1 新增打包后自签钩子 `scripts/after-pack-mac.mjs`

在 `afterPack` 阶段完成：

1. `xattr -cr` 清理残留扩展属性（避免 `codesign` 报 “resource fork, Finder information, or similar detritus”）；
2. 递归扫描 `Contents/Resources` 下所有散装 Mach-O（按 4 字节魔数识别，跳过符号链接），逐个 `codesign --force --sign -`——`codesign --deep` 不保证覆盖这类非 bundle 的可执行文件，而 arm64 上未签名的 dylib 会被内核拒绝；
3. `codesign --force --deep --sign -` 对整个 bundle 收口（主可执行文件、Frameworks、4 个 Helper.app）；
4. `codesign --verify --deep --strict` 自检，失败只告警不阻断；
5. 检测到 `CSC_LINK` / `CSC_NAME` 时整体跳过——将来配了 Developer ID 不会被 ad-hoc 覆盖。

### 5.2 配置与流程改动

| 文件 | 改动 |
| --- | --- |
| `electron-builder.yml` | 增加 `afterPack: scripts/after-pack-mac.mjs` |
| `package.json` | 版本改为 `1.1.2-test02`，产物名带测试标识，避免与坏包混淆 |
| `.github/workflows/build-macos.yml` | ① 增加 `push: branches: test/**` 触发；② 打包后新增签名校验步骤（缺 `_CodeSignature/CodeResources` 或 `codesign -dv` 不含 `Signature=adhoc` 即失败）；③ 步骤名由 “Package unsigned” 改为 “Package ad-hoc signed” |

### 5.3 提交

- 分支：`test/mac-1.1.2-test02`（基于 `d57d19b`）
- 提交：`fc0cd53 test(mac): ad-hoc 自签 + CI 签名校验，产出 1.1.2-test02 测试包`
- 仅改动上述 4 个文件，未触碰其他在研改动，未发布任何 Release。

---

## 6. 验证结果

### 6.1 CI

- 运行：[Build macOS #4](https://github.com/GGMU2006/data-structure-code-visualization/actions/runs/47147351393)，`conclusion = success`（签名门禁通过才允许出包）。

### 6.2 产物

| 文件 | 大小 | SHA256 |
| --- | --- | --- |
| `CodeVerse-1.1.2-test02-mac-arm64.dmg` | 159.1 MB | `D9A1FB1721060B181A96B97C0B1B7859BA7ABFDDA4CA06EF6207CD92D33A9FA4` |
| `CodeVerse-1.1.2-test02-mac-arm64.zip` | 153.9 MB | — |
| `CodeVerse-1.1.2-test02-mac-x64.dmg` | 166.2 MB | `44F64E2467CE1D9FD52C733F39E75BB2E305A7BF1A8FC33C455444CF732B1236` |
| `CodeVerse-1.1.2-test02-mac-x64.zip` | 161.0 MB | — |

### 6.3 静态复查（解包复验）

| 指标 | v1.1.2 | 1.1.2-test02 |
| --- | --- | --- |
| `_CodeSignature` 条目数 | 0 | 18（arm64 / x64 一致） |
| 主 App `Contents/_CodeSignature/CodeResources` | 无 | 有 |
| 4 个 Helper.app 的 `CodeResources` | 无 | 有 |

### 6.4 真机验证

- 机型：MacBook Pro M5，macOS 26（Apple Silicon，使用 arm64 包）
- 安装：DMG → 拖入「应用程序」→ 首次打开被拦 →「系统设置 → 隐私与安全性 → 仍要打开」→ 输入密码 → 正常启动
- 结果：**通过**，不再出现「已损坏」
- 未覆盖：Intel 机型（x64 包）、Python / C++ 编译运行等具体功能项的分项验收

---

## 7. 测试者操作指引（修复后版本）

1. 下载对应架构的 DMG（M1–M5 用 arm64，Intel 用 x64），双击打开，将应用拖入「应用程序」，推出磁盘；
2. 双击启动，出现「Apple 无法验证…」时点「完成」或「取消」，**不要点「移到废纸篓」**；
3. 打开「系统设置 → 隐私与安全性」，在“安全性”区域点「仍要打开」，输入密码 / Touch ID；
4. 再次双击即可启动（首次启动约需 10 秒自检）；
5. 若仍提示「已损坏」：点「取消」，在终端执行 `xattr -cr "/Applications/星码 CodeVerse.app"` 后重开。

---

## 8. 遗留问题与后续行动

| # | 事项 | 优先级 | 状态 |
| --- | --- | --- | --- |
| 1 | 将签名修复合并回 `main` | P0 | 待办 |
| 2 | 处理 GitHub Release v1.1.2 的 4 个 macOS 产物（替换为已签名包，或加醒目说明，避免继续误导用户） | P0 | 待办 |
| 3 | 改写 `README.md` 第 42 行：区分「未验证开发者」与「已损坏」两条路径，后者需终端处理 | P1 | 待办 |
| 4 | `package.json` 版本去测试后缀（合并时改回 1.1.2 或递增至 1.1.3） | P1 | 待办 |
| 5 | Intel（x64）真机验收 | P2 | 未覆盖 |
| 6 | Mac 上 Python 运行、C++ 编译运行（需 `xcode-select --install`）、窗口交互分项验收 | P2 | 部分覆盖 |
| 7 | 验收完成后删除测试分支 `test/mac-1.1.2-test02` | P2 | 待办 |
| 8 | 评估购买 Apple Developer Program（$99/年）做 Developer ID 签名 + 公证，彻底消除首次打开提示 | P3 | 待决策 |

---

## 9. 经验教训

1. **“没配证书”不等于“安全地不签名”**：`identity: null` 会让 electron-builder 静默跳过签名，日志只有一行 `skipped macOS code signing`，很容易被忽略。凡是 macOS 产物，必须有“签过了没有”的自动化断言。
2. **CI 只验证“打包成功”是不够的**：v1.1.2 的流水线是绿的，产物却是废的。凡涉及平台校验（签名、公证、安装包挂载），要把校验写进流水线，让红绿反映真实可用性。
3. **错误文案会指向错误方向**：「已损坏」让人先怀疑传输/解压，实际是签名问题；文档里的开机指引必须与错误类型一一对应。
4. **Windows 无法构建 macOS 产物**（`app-builder-lib/out/packager.js:375` 直接抛错），mac 包只能依赖 macOS CI；因此 macOS 构建链路需要独立于 Windows 发布流程单独验收。
