# 端到端验收记录（2026-12-04）

> 基线：`feat/vector-stl-local`，`f02f287` + 本轮 E2E 修复。
> 范围：本地构建、桌面应用启动、49 张 smoke 截图、关键算法页面、编辑器 vector 链路、打包后的未安装目录启动。
> 未推送、未合并、未发布、未替换用户安装包。

## 环境

- Windows 11 26100
- Intel i7-14650HX（16C/24T），32 GiB RAM
- Node v24.18.0，Electron 45.5.0
- 应用标签：`1.3.0-e2e`；包版本仍为 `1.1.2`

## 自动化

- `pnpm typecheck`：通过
- `pnpm test`：79 个测试文件，1272 通过，3 跳过（1275 项）
- `node scripts/build.mjs`：通过
- `pnpm smoke`：**49 / 49 张截图完成**
- `electron-builder --win --dir --x64 --publish never`：通过
- 打包后 `release-e2e/win-unpacked/星码 CodeVerse.exe` 启动成功，算法页、Python 模板页可运行

## 关键链路

| 链路 | 结果 |
|---|---|
| 总览 | 显示 98 条算法 |
| 算法库 | `已上线 98 / 98`，计数排序、逆序对、矩阵转置可见 |
| 计数排序 | 4 个分镜，4 个面板，最终输出 `1 1 2 3 3 3 4 4` |
| 逆序对 | 16 个分镜，最终输出 `4`，末分镜 L45，阶段高亮延续 |
| 矩阵转置 | 原矩阵/转置矩阵面板，最终输出 `1 4 / 2 5 / 3 6` |
| 编辑器自定义 vector | 14 步轨迹，最终输出 `3132`；矩阵面板与单个 `row` 面板 |
| 打包应用 | 首页、计数排序、Python LCS 模板运行正常 |

## 教学样例边界

| 算法 | 合法 | 有意拒绝 |
|---|---|---|
| 计数排序 | n=64，值 0..63 | n<0、n>64、A[i]<0、A[i]>63 |
| 逆序对 | n=64 | n<0、n>64 |
| 矩阵转置 | 1≤n,m≤8 | 0 或 >8 |

非法输入输出明确诊断并结束，合法默认输出与 g++ 一致。

## 预算与性能

- 50×50 `vector<vector<int>>` 全表写入，`maxTraceBytes=16 MiB`：
  - 输出 `98`
  - `completed=true`
  - `truncated=true`
  - `limitsHit=traceBytes`
  - TraceView 首次远跳/检查点命中：10000 步/300 对象约 2 ms / <1 ms
- 这是引擎与 TraceView 测量；未完成浏览器首帧、峰值内存、完整应用链路性能采集。

## 验收结论

**核心桌面端链路通过，完整 1.3 发布尚未就绪。**

已关闭：

- E2E 本地构建、桌面启动、49 张 smoke
- 关键算法页与编辑器 vector 链路
- 打包未安装目录启动与 Python 资源
- 16 MiB 引擎预算截断

仍未关闭：

- 五份教学样例的 `vector` 写法端到端验收（矩阵 `vector-teaching-e2e` 仍为 ⚪）
- 浏览器首帧、峰值内存、完整应用链路性能测量
- 版本号仍为 1.1.2；1.3 版本升级、release notes、安装包/发布和用户确认均未执行

## 证据

- `docs/screenshots/`：49 张
- `docs/screenshots/46-algo-count-sort.png`
- `docs/screenshots/47-algo-inversion.png`
- `docs/screenshots/48-algo-transpose.png`
- `docs/f-count-storyboard.png`
- `docs/f-inversion-storyboard.png`
