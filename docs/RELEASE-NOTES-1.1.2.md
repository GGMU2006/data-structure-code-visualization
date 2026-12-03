# 星码 CodeVerse v1.1.2 · macOS 测试版

本版新增 macOS 测试版构建，并把 Windows 版本同步到 1.1.2。功能与 v1.1.1 一致：五套主题、图谱例题「详细讲解与代码」、本题动画/相关演示区分、例题样例数据，以及 G01–G08 复审修复。

> **macOS 是测试版**：CI 打包、包结构、架构和内置 Python 已检查，但还没有在真实 Apple Silicon / Intel 机器上完成完整人工启动验收。欢迎 Mac 用户试用并反馈；反馈会用于下一轮修正。

## 下载

| 平台 | 文件 | 说明 |
|---|---|---|
| Windows 安装版 | `CodeVerse-Setup-1.1.2.exe` | 安装到当前用户，可改目录，创建快捷方式 |
| Windows 便携版 | `CodeVerse-1.1.2-portable.exe` | 免安装，双击运行 |
| macOS Apple Silicon（测试版） | `CodeVerse-1.1.2-mac-arm64.dmg` | M1/M2/M3/M4，macOS 11+ |
| macOS Intel（测试版） | `CodeVerse-1.1.2-mac-x64.dmg` | Intel Mac，macOS 11+ |

同一 Release 还提供对应的 macOS `.zip`；解压后把应用拖入 Applications 即可。

## macOS 说明

- macOS 包是 **unsigned / 未公证** 构建。首次启动若被 Gatekeeper 拦截：Finder 右键应用 →「打开」→ 再点「打开」；或到「系统设置 → 隐私与安全性」点「仍要打开」。不要关闭 Gatekeeper，也不要在终端移除隔离属性。
- 包内自带可重定位 CPython 3.12.16，Python 代码追踪不需要另装 Python；C/C++ 动画由内置教学子集解释器生成。
- Apple Silicon 与 Intel 分别构建，不提供 universal 单包；按「关于本机 → 芯片」选择。
- macOS 包未签名，无法使用自动更新；请从 GitHub Release 手动下载新版本。

## 主要修复

- G01：本题专用动画与相关演示分离，相关映射不再自动回填算法 main.cpp。
- G02：例题样例数据与用户历史输入隔离；爬 6 阶使用输入 6、输出 13，LCS 使用完整字符串。
- G03：Huffman 显式按结点权值比较，验证首项 5、WPL=141。
- G04：非虚基类析构下 `delete` 派生对象按 C++17 未定义行为说明。
- G05：Prim 重边代码区分 `weight` 与 `adj`，补 INF 初始化与双向 min。
- G06：区分普通二分查找与 `lower_bound`；8 元素查 15 为 4 次比较。
- G07：阶乘调用链修正为 5→4→3→2→1。
- G08：车厢重排修正轨顶可用条件，补逐车厢过程与失败反例。

## 验证

- `pnpm typecheck` 通过。
- 65 个测试文件、1136 个测试通过（Windows 本地）。
- `pnpm build` 通过。
- macOS 构建在 GitHub Actions 的 macOS 运行器上完成；包内 Python 路径、`bin/python3`、tracer.py 和架构在打包后检查。
- Windows 安装版/便携版从同一提交构建，VersionInfo 为 1.1.2。

## 已知边界

- macOS 包未签名、未公证；没有 Apple Developer ID。
- 未在真实 Apple Silicon/Intel 机器上做完整人工启动验收；CI 打包与包结构检查通过，发布页会标注这一限制。
- 52 个纯理论/手算例题仍无独立可运行代码，保留详细讲解。

MIT License.
