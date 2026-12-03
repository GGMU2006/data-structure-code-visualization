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
- `begin()`、`end()` 仅用于同一 vector 的 `sort` 区间

### 遍历与算法

- `for (int x : a)`
- `for (int& x : a)`
- `for (auto x : a)`
- `for (auto& x : a)`
- `for (const auto& x : a)`
- `sort(a.begin(), a.end())`
- `sort(a.begin(), a.end(), cmp)`，支持有名纯比较函数
- 二维行视图 `dp[i].size()`；`dp.size()` 返回行数

### 面板

- 一维 vector 自动生成数组面板，显示真实元素（不以 capacity 铺空槽）
- 二维 vector 自动生成矩阵面板，保留全零行/列
- 不再使用 `trim` 自动裁掉全零边界
- 面板通过 `TraceView` 重放 `dirty`，旧播放器无需新 schema 即可前进/后退

## 明确未支持

以下路径当前会明确报错或走旧兼容路径，不应宣称已支持：

- `insert`、`erase`
- `at`
- `reserve`、`capacity`
- `greater<int>()` 比较器
- lambda 比较器
- 保存迭代器、跨操作使用迭代器
- 元素引用/vector 引用声明（复杂引用语义）
- vector 传值/const&/返回生命周期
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

### Trace 兼容结论

本轮选择**复用现有 `dirty` 全对象快照**，没有新增容器差分 schema。验证结果是：旧播放器/`TraceView` 可直接回放，兼容成本低；代价是大矩阵/大 vector 每次变化会带完整对象，轨迹字节预算和高频矩阵差分尚未完成。元素数量已加 10000 总量保护。

本地初步测量（同一台 Windows，仅作方向参考，不是发布验收）：

| 规模 | 轨迹步数 | `JSON.stringify(trace)` |
|---|---:|---:|
| 10×10 全表写 | 227 | 约 0.4 MiB |
| 20×20 全表写 | 847 | 约 5.2 MiB |

50×50 全表写没有继续作为默认测试，因为全量快照会远超 16 MiB 量级；在容器差分/字节预算完成前，不应宣称大矩阵轨迹可交互。16 MiB 只是设计初值，未作为通过标准。

## 验证

- `pnpm typecheck` 通过
- 全量 **66 个测试文件、1154 个测试通过**
- 新增 `tests/engine/cpp-vector-subset.test.ts` 覆盖 V01/V02/V03/V04/V05/V08、深复制、LCS、0/1 背包、sort、回放、自动面板、未支持诊断
- 浏览器隔离测试：
  - `1.1.2-vector-test`
  - 一维 `[0,7,0]` 面板，前进/后退正确
  - 二维 `2×3` 全矩阵，全零第二行可见；后退回到 `[0,0,0]`，前进恢复 `[0,7,0]`
  - 语法标记为空

## 后续优先级

1. 先补 `insert/erase`、`reserve/capacity` 与失效检测（P0 合同剩余项）。
2. 补 vector 函数传值/const&/返回生命周期。
3. 补 `greater<int>()`、简单 lambda 与比较器语义。
4. 补行 range-for 与不规则二维行。
5. 轨迹差分/字节预算/检查点与性能基准。
6. 源码 span、稳定 bindingId、同名不同作用域。
7. P1 元素类型（long long/double/string）另立门槛，不挤占 P0。
