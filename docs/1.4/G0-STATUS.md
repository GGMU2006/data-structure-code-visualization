# G0 进度记录（1.4 原型）

日期：2026-12-04
分支：`feat/1.4-g0`
基线：v1.3.0 / `722d1df`
状态：**G0 进行中，未通过**
回归基线：82 个测试文件、1286 通过、3 跳过（1289 项）；`pnpm typecheck` 通过。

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

## 未通过 / 未完成

- 种子 A（double 滚动 DP）和种子 C（vector<string> + 比较器）尚未稳定通过原生快照回归：
  - GDB Python 在当前 MinGW 环境对部分 STL 类型没有自动加载/稳定命中 pretty printer；
  - 在批量断点下出现采集超时/临时目录锁，已从正式测试移除，不能算通过。
- 尚无 60 份分层 OJ 探针清单。
- 无 NativeTraceProvider 到 Trace/播放器的正式适配，也没有三入口图/树统一模型。
- 无图/树 G0 原型与三入口一致性截图。
- 无冷/暖编译、100/1000 停点、1000 元素容器、图/树布局、取消延迟与内存表。

## 当前结论

- 执行可行：**已有初步证据**（g++/GDB 连续停点、精确值、真实 stdout）。
- 结构化观察可行：**部分证据**（基础类型组合通过；种子 A/C 未通过）。
- 动画清晰：**未验证**（未接入共享视图）。
- 性能可交付：**未测量**。

G0 不能关闭；下一批先修 GDB formatter/超时问题并补种子 A/C，再建立 60 份探针清单和三入口图/树最小原型。
