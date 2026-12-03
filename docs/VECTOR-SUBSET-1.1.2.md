# 受限 vector 动画：本地测试版记录（1.1.2-vector-test）

本轮在 `feat/vector-stl-local` 分支实现，未推送、未合并 main、未发布安装包。基线为 `9f48b59`；测试版本标签为 `1.1.2-vector-test`。

## 已完成的最小链路

`vector<int> a(3,0); a[1]=7;` 已贯通：

- typed AST 解析（不经过 `cppstl` 正则降级）
- 容器运行时创建、下标读/写
- 自动数组面板
- Trace 前进/后退/跳步
- 浏览器实测面板从 `[0,0,0]` 回退/前进到 `[0,7,0]`

## 已支持的 vector 子集

### 类型与构造

- `vector<int>`、`vector<vector<int>>`
- `std::vector`、`using namespace std`
- `vector<int> a;`
- `vector<int> a(n);`
- `vector<int> a(n, value);`
- `vector<int> a{...};`
- `vector<int> a = {...};`
- 声明后 `a = {...};`
- 二维矩形构造：`vector<vector<int>> dp(n, vector<int>(m, 0));`

### 操作

- 下标 `[]` 读写
- `size()`、`empty()`
- `push_back()`、`pop_back()`、`clear()`
- `resize(n)`、`resize(n, value)`
- `front()`、`back()`
- 复制构造 `vector<int> b = a;`
- 赋值 `b = a;`（值复制）
- 二维整体复制
- 二维行初值 `vector<vector<int>> a(n, row)`：每行复制完整行内容，行间独立
- 函数参数：
  - `void f(vector<int> a)`：传值，函数内复制，不改调用者
  - `void f(vector<int>& a)`：引用，函数内修改写回调用者
  - `int f(const vector<int>& a)`：只读引用；元素写入和 `sort` 都报错
  - 引用参数整体赋值 `a=b;` / `a={...};`：复制进原对象，保持引用对象身份
  - `vector<int> make()`：返回局部 vector，调用者拿到独立副本
- `begin()`、`end()` 仅用于同一 vector 的 `sort` 区间；const 源会传播只读指针

### 遍历与算法

- `for (int x : a)`
- `for (int& x : a)`
- `for (auto x : a)`
- `for (auto& x : a)`
- `for (const auto& x : a)`
- 按值 range-for 每轮读取当前元素；循环内修改未改变 size 的元素可见
- `sort(a.begin(), a.end())`
- `sort(a.begin(), a.end(), cmp)`，支持有名纯比较函数
- 计数排序、矩阵转置、LCS、0/1 背包的 vector 写法已有引擎测试；教学分镜/例题接入仍需单独验收
- 二维行视图 `dp[i].size()`；下标表达式只求值一次并检查行边界；`dp.size()` 返回行数

### 面板

- 一维 vector 自动生成数组面板，显示真实元素（不以 capacity 铺空槽）
- 二维 vector 自动生成矩阵面板，保留全零行/列
- 不再使用 `trim` 自动裁掉全零边界
- 面板通过 `TraceView` 重放 `dirty`，旧播放器无需新 schema 即可前进/后退

## 独立复核 VFR01–VFR06

2026-12-03 的独立复核报告提出的 6 类语义问题已在当前分支修复，并加入独立预期回归：

- **VFR01**：`vector<int>&` / `vector<vector<int>>&` 参数执行 `a=b` 或 `a={...}` 时，复制进原对象，不替换引用 cell 的对象身份；覆盖别名转发和二维引用赋值。
- **VFR02**：局部 `const vector<int>`、const 引用的 `begin/end`/`sort`、const 复制后修改均按 C++ 语义处理；const 源复制得到可修改的独立副本。
- **VFR03**：vector 函数参数、复制、赋值、返回都校验实际 vector 类型（元素类型/嵌套层级），并拒绝把 const 绑定到非 const 引用。
- **VFR04**：按值 range-for 每轮读取当前元素，不再在循环开始时快照整个容器。
- **VFR05**：`vector<vector<int>> a(n, row)` 复制完整行内容，每行独立；不再把整行错误压成首元素。
- **VFR06**：`dp[i].size()` / `empty()` 对下标恰好求值一次，并检查行边界。

未把“修正了六个复现”扩大表述为“vector 引用/const 完全实现”；保存迭代器、元素引用、局部 vector 引用仍未完成。

## 明确未支持

以下路径当前会明确报错或走旧兼容路径，不应宣称已支持：

- `insert`、`erase`
- `at`
- `reserve`、`capacity`
- `greater<int>()` 比较器
- lambda 比较器
- 元素引用/vector 引用声明（局部引用明确拒绝；函数参数引用已支持）
- 保存迭代器、跨操作迭代器失效
- vector 函数返回生命周期中的移动优化（当前按值复制）
- `for (auto& row : dp)` 行 range-for
- 二维嵌套花括号初始化
- `vector<bool>`、`vector<long long>`、`vector<double>`、`vector<string>` 的专用新路径
- 任意自定义元素、模板、allocator、ranges

## 实现结构

- `engine/cinterp/ast.ts`：新增 `vector` CType、`VectorConstructExpr`、`RangeForStmt`
- `engine/cinterp/parser.ts`：受限 vector 类型、构造、`>>` 拆分、range-for、auto/引用语法
- `engine/cinterp/heap.ts`：array/matrix 承载 vector 值
- `engine/cinterp/exec.ts`：vector 创建、下标、成员方法、range-for、sort、二维
- `engine/cinterp/index.ts`：优先 typed AST；vector 成功时不进入 `cppstl`；旧 string/class 路径保留
- `src/viz/inferPanels.ts`、`src/viz/panels/matrix.ts`：自动面板与全零矩阵边界
- `src/editor/cppCapability.ts`：嵌套 vector 不再一刀切真实编译

### Trace 兼容与预算结论

本轮选择**复用现有 `dirty` 全对象快照**，没有新增容器差分 schema。验证结果是：旧播放器/`TraceView` 可直接回放，兼容成本低；代价是大矩阵/大 vector 每次变化会带完整对象。

已加入录制字节预算：

- 引擎支持 `maxTraceBytes`；编辑器、算法页、题库动画传入 **16 MiB**。
- 超过预算后停止录制，设置 `meta.truncated=true`、`limitsHit='traceBytes'`，但继续执行并保留完整 stdout。
- `TraceStatus` 显示“轨迹字节预算”，不把截断当成失败。
- 估算按 step JSON 的 **UTF-8 字节数**近似；预算只在显式设置时执行。
- 预算在 step 快照构建、序列化之后判断，不包含 trace 元数据、完整 stdout 或 JS 堆内存；因此它是“录制步骤的近似序列化体积预算”，不是严格总内存上限。
- 引擎默认不限制，避免改变旧算法/测试的 5000 步截断语义；所有用户动画入口显式传入 16 MiB。

本地初步测量（同一台 Windows，仅作方向参考，不是发布验收）：

| 规模 | 轨迹步数 | `JSON.stringify(trace)` |
|---|---:|---:|
| 10×10 全表写 | 227 | 约 0.4 MiB |
| 20×20 全表写 | 847 | 约 5.2 MiB |

50×50 全表写在 16 MiB 预算下会停止录制，但继续执行并保留输出；在容器差分/检查点完成前，不应宣称大矩阵轨迹可交互。16 MiB 只是保护阈值，不是性能通过标准。

## 验证

- `pnpm typecheck` 通过
- 全量 **67 个测试文件、1166 个测试通过**
- 新增 `tests/engine/cpp-vector-subset.test.ts` 覆盖 V01/V02/V03/V04/V05/V08、深复制、LCS、0/1 背包、sort、回放、自动面板、函数传值/引用/const/返回、同名作用域、轨迹字节预算、未支持诊断
- 新增 `tests/engine/vector-vfr-regressions.test.ts`，逐项覆盖独立复核的 VFR01–VFR06，并检查引用对象 id 在轨迹中保持稳定
- 浏览器隔离测试：
  - `1.1.2-vector-test`
  - 一维 `[0,7,0]` 面板，前进/后退正确
  - 二维 `2×3` 全矩阵，全零第二行可见；后退回到 `[0,0,0]`，前进恢复 `[0,7,0]`
  - 语法标记为空

## 后续优先级

1. 补 `insert/erase`、`reserve/capacity` 与失效检测（P0 合同剩余项）。
2. 补局部 vector 引用、保存迭代器与失效检测。
3. 补 `greater<int>()`、简单 lambda 与更完整比较器语义。
4. 补行 range-for 与不规则二维行。
5. 轨迹差分/检查点与性能基准（当前已有字节预算，尚无差分）。
6. 源码 span、稳定 bindingId（当前同名局部/循环已用作用域隔离，UI 面板仍按名字去重）。
7. P1 元素类型（long long/double/string）另立门槛，不挤占 P0。
