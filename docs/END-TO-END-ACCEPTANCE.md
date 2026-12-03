# 端到端验收记录（2026-12-04）

> 基线：`feat/vector-stl-local`，`bc6084a` + 本轮 e2e:variant/文档更新。
> 范围：本地构建、桌面应用启动、54 张 smoke 截图、关键算法页面、编辑器 vector 链路、打包后的未安装目录启动。
> 补充：五个教学样例新增“数组版 / vector 写法”切换，并完成浏览器与内存采样。
> 未推送、未合并、未发布、未替换用户安装包。

## 环境

- Windows 11 26100
- Intel i7-14650HX（16C/24T），32 GiB RAM
- Node v24.18.0，Electron 45.5.0
- 应用标签：`1.3.0-e2e`；包版本仍为 `1.1.2`

## 自动化

- `pnpm typecheck`：通过
- `pnpm test`：81 个测试文件，1284 通过，3 跳过（1287 项）
- `node scripts/build.mjs`：通过
- `pnpm smoke`：**54 / 54 张截图完成**
- `pnpm e2e:variant`：点击写 URL、刷新保持、后退回数组版、非法 variant 规范化、编辑器导入 `main-vector.cpp` 全部通过
- `electron-builder --win --dir --x64 --publish never --config.directories.output=release-e2e`：通过
- 构建产物 `release-e2e/win-unpacked/星码 CodeVerse.exe` 启动成功，数组版/vector 版计数排序、Python 模板页可运行；该临时产物已在验收后删除，不进入仓库

## 关键链路

| 链路 | 结果 |
|---|---|
| 总览 | 显示 98 条算法 |
| 算法库 | `已上线 98 / 98`，计数排序、逆序对、矩阵转置可见 |
| 计数排序 | 4 个分镜，4 个面板，最终输出 `1 1 2 3 3 3 4 4` |
| 逆序对 | 16 个分镜，最终输出 `4`，末分镜 L45，阶段高亮延续 |
| 矩阵转置 | 原矩阵/转置矩阵面板，最终输出 `1 4 / 2 5 / 3 6` |
| 五个 vector 变体 | 同一页切换“数组版 / vector 写法”，最终输出与数组版一致 |
| 变体 URL | 点击写 `variant=vector`；刷新保持；浏览器后退回数组版；非法 variant 规范化删除 |
| 编辑器导入 | vector 页点“去编辑器改输入”载入 `main-vector.cpp`，不是 `main.cpp` |
| 编辑器自定义 vector | 14 步轨迹，最终输出 `3132`；矩阵面板与单个 `row` 面板 |
| 打包应用 | 首页、计数排序数组版/vector 版、Python LCS 模板运行正常 |

## 教学样例边界

| 算法 | 合法 | 有意拒绝 |
|---|---|---|
| 计数排序 | n=64，值 0..63 | n<0、n>64、A[i]<0、A[i]>63 |
| 逆序对 | n=64 | n<0、n>64 |
| 矩阵转置 | 1≤n,m≤8 | 0 或 >8 |

非法输入输出明确诊断并结束，合法默认输出与 g++ 一致。

## 预算与性能

- 50×50 `vector<vector<int>>` 全表写入，`maxTraceBytes=16 MiB`（引擎进程，不是浏览器 UI）：
  - 输出 `98`
  - `completed=true`
  - `truncated=true`
  - `limitsHit=traceBytes`
  - trace 约 16.7 MB；引擎耗时约 159 ms；进程 heap/RSS 增量约 34.7 / 58.2 MB
- TraceView 首次远跳/检查点命中：10000 步/300 对象约 2 ms / <1 ms
- 五个 vector 教学变体，渲染进程 `JSHeapUsedSize` 采样：

| 变体 | 基线 | 采样峰值 | GC 后 |
|---|---:|---:|---:|
| 计数排序 | 13.8 MB | 28.6 MB | 12.3 MB |
| 逆序对 | 12.8 MB | 25.3 MB | 12.6 MB |
| 矩阵转置 | 13.1 MB | 26.2 MB | 12.2 MB |
| LCS | 23.6 MB | 40.8 MB | 13.0 MB |
| 0/1 背包 | 24.3 MB | 44.6 MB | 13.0 MB |

测量方法：每页先 `HeapProfiler.collectGarbage`，加载 vector 变体后 3 秒内每 150 ms 采样，再 GC 读保留值。这是渲染进程 JS 堆，不是 RSS/系统峰值，采样也可能漏瞬时峰值。

## 验收结论

**核心桌面端链路通过，完整 1.3 发布尚未就绪。**

已关闭：

- E2E 本地构建、桌面启动、54 张 smoke
- 关键算法页与编辑器 vector 链路
- 打包未安装目录启动与 Python 资源
- 16 MiB 引擎预算截断
- 五份教学样例的 `vector` 写法端到端验收（同一页面切换，输出与数组版/g++ 一致）

仍未关闭：

- 浏览器首帧、峰值内存、完整应用链路性能测量
  - 已补渲染进程 JS 堆采样：五个 vector 变体峰值 25.3–44.6 MB，GC 后 12.2–13.0 MB；不是 RSS/系统峰值
- 版本号仍为 1.1.2；1.3 版本升级、release notes、安装包/发布和用户确认均未执行

## 证据

- `docs/screenshots/`：54 张
- URL/点击/刷新/后退与编辑器导入：`pnpm e2e:variant` 自动验收
- `docs/screenshots/46-algo-count-sort.png`
- `docs/screenshots/47-algo-inversion.png`
- `docs/screenshots/48-algo-transpose.png`
- `docs/screenshots/49-algo-count-vector.png` 至 `53-algo-knapsack-vector.png`
- `docs/f-count-storyboard.png`
- `docs/f-inversion-storyboard.png`
