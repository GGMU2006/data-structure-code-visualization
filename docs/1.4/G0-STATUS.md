# G0 进度记录（1.4 原型）

日期：2026-12-04
分支：`feat/1.4-g0`
基线：v1.3.0 / `722d1df`
状态：**G0 进行中，未通过**
回归基线：85 个测试文件、1296 通过、3 跳过（1299 项）；`pnpm typecheck` 通过。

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

### 3. 60 份课程程序执行基线

- `tests/oj-compat/probes.ts`：60 份已发布课程程序。
- `tests/oj-compat/course-probes.test.ts`：g++ 17 编译、真实 stdin、逐行比较默认输出。
- 全部 60 份通过。
- 注意：这 60 份是课程程序，不是最终 300 份常见 OJ 程序；`linear/static-list` 因 `using namespace std` 下 `data` 与 `std::data` 歧义无法用 g++17 编译，已从这批探针排除并单列为已知问题。

### 4. 图/树共享逻辑模型

- `shared/semantic.ts`：
  - 邻接矩阵、邻接表、边表 -> `GraphSnapshot`；
  - 指针/对象记录、节点池数组 -> `TreeSnapshot`；
  - 有效 n、孤立点、方向、0 权、双向存储、根/左右/空孩子、合法 0/负值。
- `tests/shared/semantic-graph-tree.test.ts`：6 项通过。
- 当前只完成适配层/测试，尚未接入 Scene/播放器，也未做三入口 UI 截图。

## 当前结论

- 执行可行：**已有证据**（60 份课程程序、种子 A/B/C、g++/GDB 连续停点、真实 stdout）。
- 结构化观察可行：**部分证据**（基础类型与 A/B/C 通过；现代 OJ 组合尚未覆盖）。
- 动画清晰：**未验证**（图/树只有逻辑模型，未接入 Scene/播放器）。
- 性能可交付：**未测量**（尚无停点/编译/取消/内存表）。

G0 不能关闭；下一批接 NativeTraceProvider 与图/树 Scene，补现代 OJ 探针和性能表，再判断是否满足 G0 门槛。
