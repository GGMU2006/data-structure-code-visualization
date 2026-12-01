# 星码 CodeVerse

> 免费、开源、离线的数据结构与算法可视化桌面应用 —— 对标 [图码 totuma.cn](https://totuma.cn/) 的免费替代品，并为动态规划 / 贪心 / 回溯等专题加入常见 OJ 题目的动画讲解。

![home](docs/screenshots/00-home.png)

## 特性（目标）

- **90 条算法可视化**：线性表、栈与队列、数组与串、树、图、查找、排序，以及动态规划 12 / 贪心 8 / 回溯 4 / 进阶 3。
- **代码即动画**：每条算法都是真实可运行的 C 代码，自研 C/C++ 子集解释器逐语句录制轨迹，代码行与画面严格同步；支持前进、后退、进度条回看、倍速与断点回放。
- **代码转动画编辑器**：多文件工程，支持 C/C++（子集）与 Python 3.12，观察变量、数组、链表、树、图、调用栈与指针变化。
- **OJ 专题**：每条 DP / 贪心条目绑定 LeetCode / 洛谷原题，内置原创摘要与样例，一键用样例运行动画。
- **科幻风格**：深空 / 霓虹 / 矩阵三套主题，无边框 HUD 界面。
- **完全离线**：无账号、无广告、无遥测、无联网请求。

## 开发

```powershell
pnpm.cmd install
pnpm.cmd fetch:python     # 可选：下载 CPython 3.12 embeddable 运行时，启用 Python 引擎
pnpm.cmd dev              # Electron + Vite 开发模式
pnpm.cmd build            # 生产构建（dist/renderer、dist/main）
pnpm.cmd test             # 单元测试
pnpm.cmd test:content     # 算法内容一致性测试
pnpm.cmd smoke            # 构建产物截图（docs/screenshots）
pnpm.cmd dist             # 打包 NSIS 安装包 + 便携版
```

## 目录

```
electron/     主进程、preload、引擎宿主
engine/       cinterp（C/C++ 子集解释器）、pytracer（CPython 追踪）
shared/       轨迹 / 场景 / 指令注释等共享数据模型
content/      算法 C 源码与元数据、OJ 题库、手册
src/          React 界面（页面、组件、可视化、播放器）
scripts/      开发 / 构建 / 运行时下载 / 截图 / 打包脚本
tests/        单元、内容一致性、场景渲染测试
```

## 许可

MIT。算法代码、讲解文案、界面均为原创；OJ 题面版权归各平台所有，应用内仅提供原创摘要、样例与外链。
