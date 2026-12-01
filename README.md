# 星码 CodeVerse

**免费、开源、离线的数据结构与算法可视化桌面应用。**

把真实可运行的 C / Python 代码逐语句变成动画：数组、链表、树、图、DP 表、调用栈与指针的变化与代码行严格同步。功能对标 [图码 totuma.cn](https://totuma.cn/) 的免费能力，并新增动态规划 / 贪心 / 回溯 / 进阶专题与 OJ 题库；界面为原创科幻风（深空 / 霓虹 / 矩阵三主题），**无账号、无广告、无联网、无遥测**。

![首页](docs/screenshots/00-home.png)

## 已经完成的内容

- **90 条算法可视化**：7 个 408 核心分类 + 4 个新增专题，全部是真实可运行 C 代码，逐条通过「执行输出 + 轨迹 + 场景」一致性测试。
- **代码转动画编辑器**：C/C++ 子集与 Python 3.12 双引擎，多文件工程、运行/停止、单步/回放、错误定位、8 个示例模板。
- **播放器**：单步前进/后退、时间轴拖拽回看、0.5–4× 倍速、关键帧跳转、断点回放、代码行自动滚动高亮、输出控制台、统计面板。
- **OJ 题库**：55 道 LeetCode / 洛谷题目，原创摘要 + 样例 + 外链；DP / 贪心 / 回溯 / 进阶条目直接绑定题目。
- **离线手册**：14 章、约 2.8 万字原创讲义，与动画、题库互相跳转。
- **科幻视觉**：无边框 HUD 窗口、星野与透视网格、三套主题、`prefers-reduced-motion` 适配。

### 算法清单（90 条）

| 分类 | 数量 | 代表条目 |
|---|---|---|
| 线性表 | 12 | 顺序表插入/删除、单链表尾插/头插/反转、双链表、约瑟夫环、静态链表 |
| 栈与队列 | 9 | 顺序栈、链栈、循环队列、括号匹配、中缀转后缀、单调栈 |
| 数组与串 | 7 | 二维数组地址、对称/三角/三对角矩阵、稀疏矩阵三元组、KMP |
| 树结构 | 10 | 前/中/后/层序遍历、BST 插入/查找/删除、AVL 旋转、哈夫曼、线索树 |
| 图结构 | 12 | 邻接矩阵/表、BFS/DFS、拓扑排序、Prim/Kruskal、Dijkstra/Floyd/Bellman-Ford、关键路径、并查集 |
| 查找 | 4 | 顺序查找-哨兵、折半查找、哈希拉链、哈希开放定址 |
| 排序 | 9 | 插入/折半插入/希尔/冒泡/快速/选择/堆/归并/基数 |
| **动态规划** | **12** | 爬楼梯、打家劫舍、最大子数组、LIS、LCS、0/1 背包、完全背包、零钱兑换、编辑距离、不同路径、股票、石子合并 |
| **贪心** | **8** | 活动选择、引爆气球、分数背包、分发糖果、跳跃游戏、加油站、纸币找零反例、合并果子 |
| **回溯** | **4** | 全排列、组合总和、N 皇后、子集枚举 |
| **进阶** | **3** | 滑动窗口、三数之和、二分答案 |

![算法库](docs/screenshots/01-catalog.png)
![算法详情](docs/screenshots/08-algorithm.png)

## 语言支持矩阵

| 语言 | 状态 | 说明 |
|---|---|---|
| C | 可用 | 自研 C99 子集解释器（指针、结构体、`malloc/free`、递归、`scanf/printf`） |
| C++ | 可用（子集） | `new/delete`、`bool`、`nullptr`、`//` 注释 |
| Python | 可用 | 捆绑 CPython 3.12.10 embeddable + `sys.settrace` 本地追踪 |
| JavaScript / Java / C# / Ruby | 暂不支持 | 界面明确标注，不做静默缺失 |

## 快速开始

环境要求：Windows 10/11 x64、Node.js ≥ 22、pnpm 12。PowerShell 若禁止运行 `.ps1`，请使用 `pnpm.cmd`。

```powershell
pnpm.cmd install
pnpm.cmd fetch:python     # 可选：下载 CPython 3.12 embeddable，启用 Python 引擎
pnpm.cmd dev              # 开发模式（Electron + Vite）
pnpm.cmd typecheck
pnpm.cmd test             # 696 个用例：引擎、内容一致性、场景、Python 追踪
pnpm.cmd build            # 生产构建（dist/renderer、dist/main）
pnpm.cmd smoke            # 启动构建产物并截图到 docs/screenshots
pnpm.cmd icon             # 生成 resources/icon.ico（需要 Electron）
pnpm.cmd dist             # 打包 NSIS 安装包 + 便携版到 release/
```

打包产物：`release/CodeVerse-Setup-0.1.0.exe`（安装版）与 `release/CodeVerse-0.1.0-portable.exe`（便携版），约 130–150 MB，自带 Python 运行时。

## 技术架构

```
electron/     主进程、preload、引擎宿主（utilityProcess，隔离执行用户代码）
engine/
  cinterp/    C99 子集解释器：词法 → 预处理 → 递归下降语法 → AST 解释 → 轨迹录制
  pytracer/   CPython 追踪器：runner / protocol / valueMap / tracer.py
shared/       轨迹（Trace/Step/Obj）、场景（Scene）、指令注释（@note/@focus/@panel）契约
content/      90 条算法 C 源码 + 元数据、55 道 OJ 题库、14 章手册
src/          React 界面：8 个页面、7 类面板渲染、播放器、科幻设计系统
tests/        引擎 186 例、内容一致性 91 例、场景 / 指令 / Python 追踪
```

- **轨迹增量协议**：首帧全量 + `dirty/removed` 增量，拖动进度条回退开销与脏对象数量成正比；`TraceView` 支持任意步随机访问。
- **代码即动画**：算法库展示的 C 代码就是被解释器执行的代码，`@note/@focus/@kind` 指令与源码注释同源，不存在“演示代码”和“真实代码”两份。
- **面板体系**：array / matrix / list / tree / treeArray / graphMatrix / graphEdges / stackQueue / hashChaining / interval / forest / frames / vars，统一归一成 SVG 场景，支持无头测试。
- **进程隔离**：C 解释器与 Python 追踪器运行在 Electron `utilityProcess`，Python 再 spawn 独立 `python.exe`，有步数 / 时间 / 深度 / 内存预算，崩溃不拖垮界面。

## 内容创作

新增算法只需在 `content/algorithms/<分类>/<短名>/` 放入 `main.c` + `meta.ts`（`content/AUTHORING.md` 有完整规范与模板）。要求：真实可运行、输出与 `expectedOutput` 逐行一致、≥4 条 `@note`、≥3 处 `@focus`、关键行 `@kind`；测试会自动验证执行、轨迹、面板与讲解质量。

## 与 totuma.cn 的关系

本项目是**独立实现的功能对标作品**：算法代码、讲解文案、界面设计、题库存量摘要均为原创，不复制任何站点素材、文案或代码；OJ 题面版权归各平台所有，应用内只提供原创摘要、样例与外链。应用与其无任何关联。

## 已知限制

- Java / JavaScript / C# / Ruby 未做本地执行；不提供云 AI（以源码内教学注释 + 离线手册替代）。
- C 解释器是教学用子集：`long` 按 8 字节建模（与 Windows LLP64 不同）、超过 2^53 的整数精度受限、结构体对齐为简化规则。
- Python `sys.settrace` 只覆盖主线程；`time.sleep` 等阻塞由进程级超时兜底。
- 无账号 / 云同步 / 在线分享；全部数据保存在本机。

## 许可

MIT License。第三方组件：Electron、React、Monaco Editor、CPython（PSF）、Orbitron / JetBrains Mono（OFL）。详见 `About` 页面与 `LICENSE`。
