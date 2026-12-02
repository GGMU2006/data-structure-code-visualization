# 星码 CodeVerse v1.0.5

C++ 编辑器与题库学习体验修复版。

## 下载

| 版本 | 文件 | 说明 |
|---|---|---|
| 安装版 | `CodeVerse-Setup-1.0.5.exe` | 安装到本机，开始菜单启动，可卸载 |
| 便携版 | `CodeVerse-1.0.5-portable.exe` | 放到有写权限的目录，双击启动 |

系统要求：Windows 10/11 64 位，4 GB 内存以上。安装包未购买代码签名证书，SmartScreen 提示时选择「更多信息 → 仍要运行」。

## 修复

- **C++ string/STL 不再显示“缺少类型说明符”**：编辑器检测到 `string`、`vector`、`class`、`template` 等动画子集不支持的 C++ 特性时，直接切换真实 g++ 编译运行，并明确提示“动画子集无法生成轨迹”。
- **算法页移除「修改输入」**：统一为「去编辑器改输入」，点击后保存当前 stdin 并打开编辑器；编辑器加载算法时优先读取保存的输入。
- 题库详情支持参考代码、行号、重难点高亮和逐行讲解；类与对象讲义加入 BankAccount 项目代码。
- 题库详情抽屉可滚动、所有样例答案非空、无动画题必须有代码。
- 四门课每一讲至少一道配套练习/项目题。

## 验证

- `pnpm typecheck` 通过。
- **42 个测试文件、1074 个测试全部通过**。
- 新增/保留测试：无动画题必须有参考代码；每讲至少一道配套题；样例答案非空；自定义函数可执行。
- 真实 g++ 编译路径验证：`string`/STL 代码可使用「编译运行」执行；动画解释器遇到这些特性会自动回退并提示。

## 已知限制

- 动画解释器仍是 C++ 教学子集；`string`/STL/class/template 只能真实编译运行，不能生成逐行动画。
- 题库样例答案已做结构校验，除手工补齐题外未逐题重新提交 OJ。
- 数据结构/暑期短学期原始 OJ 题号丢失，用 EOJ 公开题与 728/1040 题单替代。

完整说明：[README](https://github.com/GGMU2006/data-structure-code-visualization#readme) · [使用手册](https://github.com/GGMU2006/data-structure-code-visualization/blob/main/docs/USER-GUIDE.md)

MIT License.
