# G0 进度记录（1.4 原型）

日期：2026-12-04
分支：`feat/1.4-g0`
基线：v1.3.0 / `722d1df`
状态：**G0 进行中，未通过**
回归基线：86 个测试文件、1299 通过、3 跳过（1302 项）；`pnpm typecheck` 通过。

## 已完成

### 1. 引擎 IPC 预算与取消

- `electron/engine-host.ts` 现在把 `maxTraceBytes` 传入 C/C++ 引擎。
- C/C++ 执行移入独立 Worker，取消时终止 Worker，不再等待同步 `runC` 返回。
- 实际 Electron 应用验证：
  - 30×30 `vector<vector<int>>`，`maxTraceBytes=64 KiB`：输出 `58`，`truncated=true`，`limitsHit=traceBytes`；
  - 50×50 运行中调用 `cancelEngine`：收到“已取消执行”；
  - 取消后立即重跑小整数程序：输出 `7`。
- 新增 `electron/cinterp-worker.ts`，构建产物 `dist/main/cinterp-worker.cjs`。

### 2. 原生 GDB 快照原型

- `engine/native/gdb.ts`：g++ `-O0 -g` 编译、GDB Python 批量断点、JSONL 快照、stdout 对照。
- `engine/native/gdb_snapshot.py`：读取调用帧、作用域变量、pretty printer children、嵌套类型与精确标量文本。
- `tests/engine/native-gdb-probe.test.ts`：
  - 标量、vector、嵌套 vector、pair、map、9007199254740993 连续快照通过；
  - 批量 stdin 与真实 stdout 通过。
- `tests/engine/native-seed-probes.test.ts`：
  - 种子 A：double 滚动 DP，`dp` 5 行，输出 `0.2000000000`；
  - 种子 B：string + vector<long long> + 超 2^53 精确值；
  - 种子 C：vector<string> + 比较器，简单函数 `cmp` 实参可见，输出 `343331`。
  - GDB 初始化前未定义 vector 会显示原始结构/异常长度；测试以有效初始化后的快照为准。

### 3. 60 份程序执行基线

- `tests/oj-compat/probes.ts`：48 份课程程序 + 12 份现代 STL/lambda/struct 最小程序，共 60 份。
- `tests/oj-compat/course-probes.test.ts`：g++ 17 编译、真实 stdin、逐行比较默认输出，全部通过。
- 现代探针覆盖 pair、map<string,vector>、set、stack、queue、priority_queue、struct 比较器、stable_sort、tuple、bitset、stringstream、array。
- 注意：这 60 份不是最终 300 份常见 OJ 程序；`linear/static-list` 因 `using namespace std` 下 `data` 与 `std::data` 歧义无法用 g++17 编译，已从这批探针排除并单列为已知问题。

### 3.1 原生快照到 Trace

- `engine/native/trace.ts`：把 GDB snapshots 转成现有 `Trace`/`Step`/`Obj`/`FrameVar` 契约。
- `createTraceView` 可读取；vector 映射为 array/matrix，标量保留精确文本。
- 仍是最小适配，不是完整 NativeTraceProvider：没有 source 版本、停点配置、预算/取消和真实对象身份全链路。

### 4. 图/树共享逻辑模型与场景

- `shared/semantic.ts`：邻接矩阵、邻接表、边表 -> `GraphSnapshot`；指针记录、节点池数组 -> `TreeSnapshot`。
- `shared/semanticScene.ts`：图圆环布局、树分层布局，三表示生成同一最小场景。
- `tests/shared/semantic-graph-tree.test.ts`：8 项通过。
- 生产图面板 `src/viz/panels/graph.ts` 已改用 semantic 适配；图/树场景共用 `SceneSvg`。
- `G0LabPage`（`?route=g0lab`）：编辑器/教学/题库三个上下文切换，展示同一图/树模型；截图 `docs/g0-lab-0.png` 至 `g0-lab-2.png`。
- 课程/题库/编辑器尚未统一读取 GraphBinding/TreeBinding；lab 仍是原型页。

### 5. G0 测量

`tests/oj-compat/g0-measurements.test.ts`（Windows，GCC 13.2.0 / GDB 11.2）：

| 指标 | 结果 |
|---|---:|
| 种子 A/B/C 单次原生采集 | 约 1.8–2.9 s |
| 100 次循环停点 | 104 snapshots / 约 312 ms |
| 1000 元素 vector 观察 | 约 225 ms |
| 200 点 / 200 边图布局 | <1 ms |
| 127 节点树布局 | 约 1 ms |
| 60 份程序 g++ 编译+运行 | 约 44 s |

这些是原型测量，不是完整应用首帧、RSS、取消延迟或 1000 停点验收。

## 当前结论

- 执行可行：**已有证据**（60 份程序、种子 A/B/C、g++/GDB 连续停点、真实 stdout）。
- 结构化观察可行：**部分证据**（基础类型、A/B/C 与现代 12 探针通过；大规模连续采集/性能未测）。
- 动画清晰：**原型证据**（同一图/树模型与三上下文原型页；生产入口尚未接线）。
- 性能可交付：**未测量**（尚无停点/编译/取消/内存表）。

G0 不能关闭；下一批把 GraphBinding/TreeBinding 接入现有三入口面板与 NativeTraceProvider，补现代 OJ 规模、图/树结构变化和性能表。
