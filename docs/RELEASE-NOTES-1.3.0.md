# 星码 CodeVerse v1.3.0

> macOS 包仍是**测试版**：已做 ad-hoc 自签和 CI 签名门禁，但未做 Developer ID 签名/公证，也未完成 1.3 包在真实 Mac 上的完整人工验收。首次打开可能仍需在「系统设置 → 隐私与安全性」点「仍要打开」。

## 下载

| 平台 | 文件 | 说明 |
|---|---|---|
| Windows 安装版 | `CodeVerse-Setup-1.3.0.exe` | 安装到当前用户，可改目录，创建快捷方式 |
| Windows 便携版 | `CodeVerse-1.3.0-portable.exe` | 免安装，双击运行 |
| macOS Apple Silicon（测试版） | `CodeVerse-1.3.0-mac-arm64.dmg` | M1–M5，macOS 11+ |
| macOS Intel（测试版） | `CodeVerse-1.3.0-mac-x64.dmg` | Intel Mac，macOS 11+ |

同一 Release 还提供对应的 macOS `.zip`。

## 本版重点

- **受限 vector 动画**：`vector<int>`、`vector<vector<int>>` 的构造、访问、修改、容量、行视图、引用失效、随机回放与检查点。
- **不规则二维行对象**：外层 matrix 持有稳定 row id，每行是独立 vector；行创建、修改、删除、外层清空可随机跳步。
- **教学变体**：计数排序、逆序对、LCS、0/1 背包、矩阵转置五个算法页支持「数组版 / vector 写法」切换，vector 版保留原数组版讲法。
- **教学分镜**：从 `@note` 自动生成完整阶段列表，支持点击跳转、阶段区间高亮；不再截断第 11 个以后。
- **算法总数 98 条**：新增计数排序、归并求逆序对、矩阵转置。
- **E3 检查点**：TraceView 按需每 64 步建立对象 Map 检查点，长轨迹随机跳步不总是从 0 重放。
- **Windows / macOS 构建**：Windows 安装版和便携版；macOS arm64/x64 DMG 和 ZIP。

## macOS 安装说明

1. 按芯片下载对应 DMG（M1–M5 用 arm64，Intel 用 x64）。
2. 打开 DMG，把「星码 CodeVerse」拖入「应用程序」。
3. 首次启动如出现「Apple 无法验证…」，点「完成」或「取消」，不要点「移到废纸篓」。
4. 打开「系统设置 → 隐私与安全性」，在「安全性」区域点「仍要打开」，输入密码或 Touch ID。
5. 再次双击启动。若仍提示「已损坏」，在终端执行：
   `xattr -cr "/Applications/星码 CodeVerse.app"`，然后重开。

本版已由 `afterPack` 做 ad-hoc 自签，并增加 CI 签名校验；但未公证，不能保证完全无首次拦截。

## 验证

- `pnpm typecheck` 通过
- 81 个测试文件、1284 个测试通过、3 个跳过（1287 项）
- 54 张 smoke 截图
- `pnpm e2e:variant` 通过
- Windows 安装版/便携版构建；便携版启动、vector 页面与版本号验证
- macOS 构建在 GitHub Actions macOS runner 上完成，签名门禁通过；1.3 macOS 包未做真实机器完整人工验收

## 已知边界

- macOS 为测试版，未签名 Developer ID、未公证；无法自动更新，请从 Release 手动下载。
- macOS Intel 未做真机完整人工验收。
- 浏览器首帧、系统级峰值内存仍不是稳定的 UI 性能指标；已有 JS 堆与引擎 heap/RSS 采样。
- LCS 教学输入契约 ≤50 字符；缓冲区 1024 字节，超过 1023 字符仍不承诺安全。
- 其他 STL 容器不进入新 vector 运行时；复杂 STL 走真实 g++ / Python 或明确拒绝。
