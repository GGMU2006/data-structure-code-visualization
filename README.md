# 星码 CodeVerse

**免费、开源、离线的数据结构与算法可视化桌面应用。**

把真实可运行的 C++ / Python 代码逐语句变成动画：数组、链表、树、图、DP 表、调用栈与指针的变化与代码行严格同步。内置动态规划 / 贪心 / 回溯 / 进阶专题与 OJ 题库；界面为原创科幻风（深空 / 霓虹 / 矩阵三主题），**无账号、无广告、无联网、无遥测**。

> **这是一个纯 Vibe Coding 项目**：从需求拆解、架构设计、引擎与界面代码、测试用例、95 篇算法思路、55 道题库解析到使用说明书，全部由 AI 在对话中生成并迭代；人类只负责提出需求、验收与方向决策。欢迎把它当作"AI 协作开发能走到哪一步"的样本。

![首页](docs/screenshots/00-home.png)

## 已经完成的内容

- **算法库**：95 条算法可视化，每条都配「小白也能懂的思路」（一句话、生活类比、手动推演、代码映射、不变量、复杂度人话解释、新手坑）；DP / 贪心额外给出**最优子结构、重叠子问题、状态定义与转移方程怎么想出来**、**贪心选择性质与交换论证**的逐步推导，并绑定相关 OJ 题目。
- **知识点动画**：17 个纯概念专题（无代码），每个专题一套独立图解分镜，不复用算法轨迹；覆盖数组地址、链表、栈、队列、树遍历、BST、哈希、折半、排序、KMP、图遍历、最短路、MST、拓扑、DP、贪心、回溯。
- **讲义知识图谱**：已导入数据结构 9 份 PDF 与算法设计 27 份 PPTX，整理为 36 份讲义、209 个知识点、105 个例题，按课程顺序排列并自动关联动画/题库；支持搜索、学习进度、上一讲/下一讲和自学步骤；线性规划/NP/SVM/数论/摊还等理论课有独立图解。
- **真实 C++ 编译器**：检测系统中的 g++（MinGW-w64），提供真实 C++17 语法红线与「编译运行」（支持 STL/class/template，不生成动画）；**95 条算法演示源码已全部迁移为 C++**（iostream/new/delete/bool/nullptr），动画仍由教学子集解释器录制。
- **代码转动画编辑器**：C/C++ 子集与 Python 3.12 双引擎，多文件工程、运行/停止、断点调试（继续/跳过/进入/跳出）、stdin 输入、错误定位、10 个示例模板；支持 VS Code 风格自动补全、语法红线、文件重命名与按语言独立工作区。
- **时间轴关键帧**：关键帧按讲解与语义动作生成并自动映射到可见步，点击菱形刻度可直接跳转；算法详情页在代码前增加「开始之前」简介（问题、输入/输出、动画怎么看）。
- **算法与题目描述优先**：算法详情页先给问题描述与输入输出；题库存量卡片与详情抽屉先展示题目描述与样例，再给解题思路。
- **播放器**：单步前进/后退、时间轴拖拽回看、0.5–4× 倍速、关键帧跳转、代码行自动滚动高亮、输出控制台、统计面板；可视化面板可拖拽分栏、10%–400% 缩放、「全览」与面板槽位选择（只显示一个面板），数组/表格访问与修改自动高亮。
- **调试**：编辑器支持执行级断点、继续/单步跳过/进入/跳出、重启、stdin 输入，运行后生成动画。
- **使用说明**：[docs/USER-GUIDE.md](docs/USER-GUIDE.md)（约 1.4 万字），应用内「说明」页面渲染同一份内容。
- **OJ 题库**：55 道 LeetCode / 洛谷题目，原创摘要 + 样例 + 小白解题思路 + 掌握标记 + 外链；DP / 贪心 / 回溯 / 进阶条目直接绑定题目。
- **离线手册**：14 章、约 2.8 万字原创讲义，与动画、题库互相跳转。
- **科幻视觉**：无边框 HUD 窗口、星野与透视网格、三套主题、`prefers-reduced-motion` 适配。

### 算法清单（95 条）

| 分类 | 数量 | 代表条目 |
|---|---|---|
| 线性表 | 12 | 顺序表插入/删除、单链表尾插/头插/反转、双链表、约瑟夫环、静态链表 |
| 栈与队列 | 9 | 顺序栈、链栈、循环队列、括号匹配、中缀转后缀、单调栈 |
| 数组与串 | 7 | 二维数组地址、对称/三角/三对角矩阵、稀疏矩阵三元组、KMP |
| 树结构 | 10 | 前/中/后/层序遍历、BST 插入/查找/删除、AVL 旋转、哈夫曼、线索树 |
| 图结构 | 15 | 邻接矩阵/表、BFS/DFS、拓扑排序、Prim/Kruskal、Dijkstra/Floyd/Bellman-Ford、关键路径、并查集、最大流、二分图匹配、欧拉回路 |
| 查找 | 4 | 顺序查找-哨兵、折半查找、哈希拉链、哈希开放定址 |
| 排序 | 9 | 插入/折半插入/希尔/冒泡/快速/选择/堆/归并/基数 |
| **动态规划** | **14** | 爬楼梯、打家劫舍、最大子数组、LIS、LCS、0/1 背包、完全背包、零钱兑换、编辑距离、不同路径、股票、石子合并、矩阵链乘、最优二叉搜索树 |
| **贪心** | **8** | 活动选择、引爆气球、分数背包、分发糖果、跳跃游戏、加油站、纸币找零反例、合并果子 |
| **回溯** | **4** | 全排列、组合总和、N 皇后、子集枚举 |
| **进阶** | **3** | 滑动窗口、三数之和、二分答案 |

![算法库](docs/screenshots/01-catalog.png)
![算法详情](docs/screenshots/08-algorithm.png)

## 语言支持矩阵

| 语言 | 状态 | 说明 |
|---|---|---|
| C | 可用 | 自研 C99 子集解释器（指针、结构体、`malloc/free`、递归、`scanf/printf`） |
| C++ | 可用（子集 + 真实编译器） | 动画子集：`cout/cin/endl`、`using namespace std`、`new/delete`、`bool`、`nullptr`；安装 g++ 后可真实编译运行 STL/class/template（无动画） |
| Python | 可用 | 捆绑 CPython 3.12.10 embeddable + `sys.settrace` 本地追踪 |
| JavaScript / Java / C# / Ruby | 暂不支持 | 界面明确标注，不做静默缺失 |

## 快速开始

环境要求：Windows 10/11 x64、Node.js ≥ 22、pnpm 12。PowerShell 若禁止运行 `.ps1`，请使用 `pnpm.cmd`。

```powershell
pnpm.cmd install
pnpm.cmd fetch:python     # 可选：下载 CPython 3.12 embeddable，启用 Python 引擎
pnpm.cmd dev              # 开发模式（Electron + Vite）
pnpm.cmd typecheck
pnpm.cmd test             # 900+ 个用例：引擎、内容一致性、正确性交叉验证、场景、Python 追踪
pnpm.cmd build            # 生产构建（dist/renderer、dist/main）
pnpm.cmd smoke            # 启动构建产物并截图到 docs/screenshots
pnpm.cmd icon             # 生成 resources/icon.ico（需要 Electron）
pnpm.cmd dist             # 打包 NSIS 安装包 + 便携版到 release/
```

打包产物：`release/CodeVerse-Setup-0.3.0.exe`（安装版）与 `release/CodeVerse-0.3.0-portable.exe`（便携版），约 130–150 MB，自带 Python 运行时；真实 C++ 编译需要系统安装 g++（MinGW-w64）。

## 技术架构

```
electron/     主进程、preload、引擎宿主（utilityProcess，隔离执行用户代码）
engine/
  cinterp/    C99 子集解释器：词法 → 预处理 → 递归下降语法 → AST 解释 → 轨迹录制
  pytracer/   CPython 追踪器：runner / protocol / valueMap / tracer.py
shared/       轨迹（Trace/Step/Obj）、场景（Scene）、指令注释（@note/@focus/@panel）契约
content/      95 条算法 C++ 源码 + 元数据、55 道 OJ 题库、14 章手册、36 份讲义图谱
src/          React 界面：10 个页面、13 类面板渲染、播放器、科幻设计系统
tests/        引擎、内容一致性、独立 JS 参考交叉验证、场景 / 指令 / Python 追踪
```

- **轨迹增量协议**：首帧全量 + `dirty/removed` 增量，拖动进度条回退开销与脏对象数量成正比；`TraceView` 支持任意步随机访问。
- **代码即动画**：算法库展示的 C++ 代码就是被解释器执行的代码，`@note/@focus/@kind` 指令与源码注释同源，不存在“演示代码”和“真实代码”两份。
- **面板体系**：array / matrix / list / tree / treeArray / graphMatrix / graphEdges / stackQueue / hashChaining / interval / forest / frames / vars，统一归一成 SVG 场景，支持无头测试。
- **进程隔离**：C 解释器与 Python 追踪器运行在 Electron `utilityProcess`，Python 再 spawn 独立 `python.exe`，有步数 / 时间 / 深度 / 内存预算，崩溃不拖垮界面。

## 内容创作

新增算法只需在 `content/algorithms/<分类>/<短名>/` 放入 `main.cpp` + `meta.ts` + `explain.md`（`content/AUTHORING.md` 有完整规范与模板）。要求：真实可运行、输出与 `expectedOutput` 逐行一致、≥4 条 `@note`、≥3 处 `@focus`、关键行 `@kind`、附一份小白向思路；测试会自动验证执行、轨迹、面板与讲解质量。

## 关于这个项目

- **纯 Vibe Coding**：没有手写代码的传统开发过程，所有实现与内容都来自与 AI 的对话式迭代；仓库保留完整的需求演进、验证脚本与截图，方便复现。
- **可验证**：1031 个自动化测试，其中约 100 条是用独立 JS 参考实现对算法的交叉验证（随机输入、确定性种子），而不是只比对作者自己写的期望输出。
- **可离线**：安装包内置 CPython 运行时，不请求任何服务器；源码以 MIT 许可开源。

## 内容原创与版权

项目中的算法代码、讲解文案、界面设计、题库存量摘要均为原创；不复制任何第三方站点的素材、文案或代码。OJ 题面版权归各平台所有，应用内只提供原创摘要、样例与外链。本项目与任何商业在线平台无关联。

## 已知限制

- Java / JavaScript / C# / Ruby 未做本地执行；不提供云 AI（以源码内教学注释 + 离线手册替代）。
- C 解释器是教学用子集：`long` 按 8 字节建模（与 Windows LLP64 不同）、超过 2^53 的整数精度受限、结构体对齐为简化规则。
- Python `sys.settrace` 只覆盖主线程；`time.sleep` 等阻塞由进程级超时兜底。
- 无账号 / 云同步 / 在线分享；全部数据保存在本机。

## 许可

MIT License。第三方组件：Electron、React、Monaco Editor、CPython（PSF）、Orbitron / JetBrains Mono（OFL）。详见 `About` 页面与 `LICENSE`。
