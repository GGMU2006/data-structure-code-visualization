# 受限 vector 动画：本地测试版记录（1.1.2-vector-test）

本轮在 `feat/vector-stl-local` 分支实现，未推送、未合并 main、未发布安装包。基线为 `9f48b59`；测试版本标签为 `1.1.2-vector-test`。

## 唯一支持矩阵

唯一的逐项状态表在 [VECTOR-SUPPORT-MATRIX.md](VECTOR-SUPPORT-MATRIX.md)，代码侧对应 `shared/vectorSupport.ts`。当前 83 项：73 项已验证、0 项待验证、0 项未实现、10 项明确不支持。

- ✅ 已实现并验证
- 🟡 已实现待验证
- ⛔ 明确不支持

新增/修改支持时必须先更新矩阵，再补独立验收；文档和 `tests/shared/vector-support.test.ts` 会检查矩阵 ID 与文档同步。本文不重复维护第二份状态表。

## 已完成的最小链路

`vector<int> a(3,0); a[1]=7;` 已贯通：

- typed AST 解析（不经过 `cppstl` 正则降级）
- 容器运行时创建、下标读/写
- 自动数组面板
- Trace 前进/后退/跳步
- 浏览器实测面板从 `[0,0,0]` 回退/前进到 `[0,7,0]`

## 执行入口统一

`shared/vectorEntry.ts` 是引擎、编辑器和题库/算法页/讲义页共用的入口分类：

- **vector**：只走新 typed 运行时；解析、类型、运行期错误都直接返回，不再尝试旧转换。
- **legacy**：没有接管的新 vector 声明；保留经过回归的旧 `cppstl`/string/priority_queue 路径。
- **mixed**：同一程序同时出现受支持 vector 与旧 STL/string/class/template；引擎明确拒绝动画，编辑器改走真实 g++，题库/算法/讲义明确提示需要真实编译，不猜测执行一条路径。
- **无法确定的预处理范围**：宏/条件编译、未解析本地 include 会写入 `limitations`；编辑器能力提示会显示保守分类限制，不能当成完整预处理语义。

分类使用入口及本地 `#include` 实际触达的文件，先屏蔽注释、字符串和预处理指令：

- 注释/字符串里的 `vector<int>`/`map` 不改变路径。
- 未参与的额外文件即使含 vector 也不改变入口。
- `vector<long long>`/`vector<string>`/`priority_queue<int, vector<int>, ...>` 等模板参数形态仍按 legacy 处理。
- 混合场景不在引擎内自动降级；只能拆分代码或真实编译。

旧的消息文本回退 `isLegacyVectorFallback` 已移除。新增回归见 `tests/engine/vector-entry.test.ts`。

## 独立复核 VFR01–VFR06

2026-12-03 的独立复核问题已修复：

- **VFR01**：引用参数 `a=b`/`a={...}` 复制进原对象，保持对象 id；覆盖二维引用和嵌套转发。
- **VFR02**：局部 const、const 引用的 begin/end、sort、push 传播只读；const 源复制得到可修改副本。
- **VFR03**：函数参数、复制、赋值、返回检查实际 vector 类型，并拒绝 const 绑定非 const 引用。
- **VFR04**：按值 range-for 每轮读取当前元素，不再使用循环开始时的整容器快照。
- **VFR05**：`vector<vector<int>> a(n,row)` 复制完整行且各行独立。
- **VFR06**：`dp[i].size()`/`empty()` 下标只求值一次并检查行边界。

回归见 `tests/engine/vector-vfr-regressions.test.ts`，其中也检查引用对象在轨迹中的 id 稳定性，并补了 const 复制、二维引用重置、range 引用实时写回的组合测试。

## B 批次：引用、生命周期与失效

已完成并验证：

- 局部 `vector<int>&`、`const vector<int>&`、二维 vector 引用。
- 引用转发、引用整体赋值保持对象 id、作用域退出不销毁被引用对象。
- 函数返回 vector 值会复制；返回引用明确拒绝。
- `front()`/`back()` 可作为可写左值，支持 `a.front()=...`、`int& x=a.front()`、`auto&`。
- 元素引用在 `push_back`/`pop_back`/`resize`/`clear`/整体赋值后失效，访问/写入会明确报错。
- 回归同时检查输出、对象 id、轨迹前进/回退状态。

失效策略是**保守**的：只要发生结构变化，所有元素引用都视为失效；`sort` 不改变结构，不在此列。保存迭代器、函数返回引用、局部元素引用的跨函数生命周期仍不在本轮范围。

回归见 `tests/engine/vector-ref-lifecycle.test.ts`。

B01–B07 复核修复：

- B01：轨迹观察使用非执行读取，失效引用显示 `<失效引用>`，不再中断程序；错误录制不丢历史输出，完整/截断录制结果一致。
- B02：二维 vector 的运行期形状统一从对象读取，普通变量、局部引用、引用参数和回放使用同一尺寸。
- B03：元素引用取地址转发到原元素；const 指针写入被拒绝。
- B04：二维元素引用使用与一维相同的 shapeVersion 失效检查。
- B05：auto& 从绑定对象推导 const；显式非 const 引用仍拒绝 const 源。
- B06：引用派生的指针携带取得地址时的 shapeVersion，clear/push 等结构变化后解引用明确失效。
- B07：失效访问的错误位置指向实际使用行，hint 附带引用绑定位置。

回归见 `tests/engine/vector-ref-review.test.ts`；同时检查 stdout、错误位置、此前输出保留、completed、对象身份和回放。

## C 批次：at、容量与单元素修改

### C1

- `at(i)`：一维读写、边界检查、const 只读；二维 at 明确拒绝。
- `capacity()`：一维按元素容量，二维按行容量。
- 容量模型：构造容量 = size；push 满时翻倍；resize 至少到 n；clear/pop 保持容量；reserve 只增不减。
- `reserve(n)` 改变容量时保守失效元素引用/指针；容量不变时保留。
- reserve/capacity 对 const 的保护。

### C2

- 只支持 `insert(pos,value)` 与 `erase(pos)` 单元素重载。
- 支持返回位置指针、元素移动、size/cap 更新、位置越界、旧位置失效。
- insert/erase 后元素引用/旧位置按保守合同失效。
- 计数/区间/initializer_list 重载、二维 insert/erase 明确拒绝。

回归见 `tests/engine/vector-c-batch.test.ts`。

C 复核收尾：

- C01：`at` 先求值下标参数，再读取当前长度；参数导致扩容的合法访问不再误报。
- C02：`capacity` 检查参数个数，`a.capacity(++x)` 不再忽略副作用。
- C03：insert/erase 返回位置使用合法即时解引用验收，不再把内部指针表示当作用户 `int*` 赋值依据。

> D3 已交付；下一步 E 行视图/面板身份/差分与性能。暂不扩展迭代器。

## D1：矩形二维边界

已完成：

- 零行、零列、默认空行的 `size/empty`。
- 行下标、列下标越界检查；空列元素访问明确拒绝。
- `dp[i].size()` / `empty()` 使用当前行列元数据。
- 行列下标表达式副作用各只发生一次。
- 不同尺寸整体赋值后，普通变量、引用和回放读取同一动态尺寸。
- 回放检查二维对象的真实行长度。

回归见 `tests/engine/vector-d1-boundaries.test.ts`。

D3 不规则行已交付，见下文。

## D2：矩形行遍历

已完成：

- `for(auto row : dp)`：按值复制行，修改副本不回写矩阵。
- `for(auto& row : dp)`：行视图引用原行，元素写入回到父矩阵。
- `for(const auto& row : dp)`：允许读取，元素写入/行修改拒绝。
- 嵌套行/元素遍历：`for(auto& row : dp) for(auto& x : row)`。
- 空行、零行、`row.size()/empty()/front()/back()`。
- 行视图生命周期在循环作用域结束时销毁。
- 行长度变化、行整体赋值已由 D3 支持。

回归见 `tests/engine/vector-d2-row-range.test.ts`。

D2 复核收尾：

- R01：行视图按值复制时物化父矩阵实际行内容，`vector<int> b=row`、传值参数和 `b=row` 都不再得到空容器。
- R02：行元素引用绑定矩阵 shapeVersion，父矩阵整体赋值后旧引用写入明确失效。
- R03：const 行的 `for(auto x:row)` 只复制值，副本可修改；`for(auto& x:row)` 仍继承只读。

## D3：不规则行

数据结构：

- 外层 `matrix` 保存 `rowIds: ObjId[]`，不保存固定列数。
- 每行是独立 `vector<int>` 对象，行 id 稳定。
- 外层 `clear` 销毁所属行，旧行/元素引用失效。
- 复制矩阵、`push_back(row)` 都深复制行对象。

已完成：

- `[[], [1,2], [3]]` 不规则行共存。
- `dp[i] = row` 保持行 id，旧元素引用失效，其他行引用不受影响。
- 行 `push_back/resize/clear` 只改变该行。
- 外层 `push_back(row)`、`resize`、`clear`。
- 外层整体赋值、复制矩阵深复制。
- 按各行真实长度显示，面板/回放不补零。
- 元素预算按各行实际元素数求和。

回归见 `tests/engine/vector-d3-ragged.test.ts`。

D3 未包含行区间 insert/erase、保存迭代器；这些继续延期。

## F：教学分镜与重点算法讲义接入

新增三个算法条目：

- `sort/count` 计数排序
- `sort/inversion` 归并排序求逆序对
- `array-string/matrix-transpose` 矩阵转置

加上已有 `dp/lcs`、`dp/knapsack-01`，五项都有：

- 可运行 C++ 样例与多组输入预设。
- 至少 4 条 `@note`、3 处 `@focus`。
- `explain.md` 小白思路与算法 sections。
- 真实 g++ 对照。
- 同一页面“数组版 / vector 写法”切换。

vector 变体：

- `sort/count`：`vector<int> A/B/C`
- `sort/inversion`：`vector<int> A/tmp`，递归参数用 vector 引用
- `array-string/matrix-transpose`：`vector<vector<int>> A/B`
- `dp/lcs`：`vector<vector<int>> dp`
- `dp/knapsack-01`：`vector<vector<int>> dp`

五个变体都通过页面切换、行/矩阵面板、分镜、边界输入、g++ 与引擎输出一致验收。

播放器新增“教学分镜”：

- 从 trace 的 `@note` 自动生成分镜，保留每次讲解切换，不再截断第 11 次以后。
- 显示阶段总数、序号、讲解和行号；长列表在分镜区滚动。
- 点击直接跳到对应步骤。
- 高亮按阶段区间计算：从当前分镜起点到下一起点前，最后一个持续到轨迹结束。
- 计数排序浏览器实测 4 个分镜，点击第 3 个跳到 L25 / 第 67 步。
- 逆序对默认输入实测 16 个分镜；较长递归输入同样保留尾部阶段，分镜区可滚动。
- 阶段高亮覆盖分镜起点到下一起点前；点击后前进一步高亮仍在本阶段，最后阶段持续到轨迹结束。

教学样例边界：

- 计数排序：`n 0..64`，元素 `0..63`；越界在索引前诊断。
- 逆序对：`n 0..64`；超限在递归前诊断。
- 矩阵转置：`n,m 1..8`；超限在写 B 前诊断。

> 教学 `main.cpp` 保留定长 C 数组版；同一算法页新增“vector 写法”切换。五个 vector 变体均通过页面切换、引擎、g++ 和回放验收，不改变数组版讲法。

g++ 对照：

| 算法 | 样例输出 |
|---|---|
| 计数排序 | `1 1 2 3 3 3 4 4` |
| 逆序对 | `4` |
| 矩阵转置 | `1 4 / 2 5 / 3 6` |
| LCS | `4` |
| 0/1 背包 | `16` |

浏览器内存采样（每页先 GC，加载 vector 变体后 3 秒内每 150 ms 采样 `JSHeapUsedSize`）：

| 变体 | 基线 | 采样峰值 | GC 后保留 |
|---|---:|---:|---:|
| 计数排序 | 13.8 MB | 28.6 MB | 12.3 MB |
| 逆序对 | 12.8 MB | 25.3 MB | 12.6 MB |
| 矩阵转置 | 13.1 MB | 26.2 MB | 12.2 MB |
| LCS | 23.6 MB | 40.8 MB | 13.0 MB |
| 0/1 背包 | 24.3 MB | 44.6 MB | 13.0 MB |

这是渲染进程 JS 堆采样，不是进程 RSS 或系统峰值；采样间隔可能漏掉瞬时峰值。

讲义接入：

- LCS、0/1 背包保留已有映射。
- 计数排序例题改接 `sort/count`。
- 逆序对例题改接 `sort/inversion`。
- 三元组转置以 related 关系接入 `array-string/matrix-transpose`，并标注压缩存储差异。

浏览器记录：

![计数排序教学分镜](f-count-storyboard.png)

![逆序对 16 个教学分镜](f-inversion-storyboard.png)

边界输入：

| 算法 | 接受到 | 有意拒绝 |
|---|---|---|
| 计数排序 | n=64、值 0..63 | n<0、n>64、A[i]<0、A[i]>63 |
| 逆序对 | n=64 | n<0、n>64 |
| 矩阵转置 | 1≤n,m≤8 | 0 或 >8 |
| LCS | 两串长度 ≤50 | 任一串 >50 |
| 0/1 背包 | n 0..10、cap 0..200、w≥0 | n/cap 越界、w<0 |

非法输入在索引访问前输出诊断并结束；合法预设保持 g++ 输出一致。LCS 缓冲区为 1024 字节，600 字符能到达“长度 >50”诊断；超过 1023 字符仍不承诺安全，教学输入契约为 ≤50。



## E3：行视图、身份、差分与检查点性能

### 变量身份

- `FrameVar` 增加稳定 `bindingId`，按变量绑定生成，不按名字去重。
- 同名块变量、不同函数调用、嵌套作用域获得不同 bindingId。
- 引用共享同一对象 id，复制产生不同对象 id。
- `inferPanels` 以 bindingId 区分面板；单变量仍保留旧面板 id，同名追加稳定后缀。
- 旧轨迹没有 bindingId 时回退到变量名。

### 行视图与差分

- 不规则行矩阵面板显示真实行长度，例如 `3 行 · 长度 [0,2,1]`，不补零。
- 零行显示 `0 行`，保留空行。
- `rowIds` 是对象关系来源，`rows` 是单元格内容快照；同一快照内按 rowIds 读取行对象校验一致。
- 随机跳步使用 dirty/removed 增量状态；旧扁平 matrix（无 rowIds）仍读取 rows。
- 行创建、修改、删除、外层 clear 均可回放。

### 性能

固定样例：20×20 vector<vector<int>> 全表写入并输出 `a[19][19]`。

机器：Windows 11 26100，Intel i7-14650HX（16C/24T），32 GiB RAM，Node v24.18.0。

| 指标 | 完整录制 | 256 KiB 预算截断 |
|---|---:|---:|
| 步骤数 | 848 | 38 |
| trace JSON 字节 | 5,864,057 | 截断 |
| 生成耗时 | 约 24 ms | — |
| 输出 | `38` | `38` |
| completed | true | true |
| 首帧 objectAt(0) | <1 ms | — |
| 随机跳步（848 步） | 约 4 ms | — |
| 10000 步/300 对象首次远跳 | 约 2 ms | — |
| 命中已有检查点 | <1 ms | — |

完整与截断只影响录制量，不改变 stdout 和完成状态。

E3 检查点回归见 `tests/shared/trace-checkpoints.test.ts`：跨 63/64、127/128 边界、随机前后跳、旧扁平 matrix、对象删除与重建。

DE 复核修复：

- DE01：Trace 暴露遮蔽作用域变量；面板按 bindingId/objectId 渲染，同名面板分别显示外层 `1` 和内层 `3`。

![同名面板分层显示](de01-identity-browser.png)
- DE02：二维 `resize(n,row)` 使用填充行，`resize(2,vector<int>(1,2))` 输出 `222`。
- DE03：行引用/函数引用参数赋值同样执行矩阵总预算检查。

浏览器验收：`1.1.2-vector-test`，自定义 ragged 代码运行后：

- 第 6 步矩阵面板显示 `3 行 · 长度 [0,2,1]`。
- 第 8 步追加行并清空第 3 行后显示 `4 行 · 长度 [0,2,0,1]`，保留空行，缺失单元格留空不补零。
- 在 0/6/8/11 之间随机跳步，行内容与长度恢复正确。

![不规则行矩阵面板](e-ragged-browser.png)

## Trace 兼容与预算

本轮使用 `dirty/removed` 增量状态，并在 `TraceView` 内按需每 64 步建立对象 Map 检查点。第一次跳到未缓存的远处时，会从第 0 步建立到目标检查点；命中或建立后从最近检查点前进。检查点只优化读取回放，不压缩 trace 录制体积，16 MiB 截断语义不变；旧扁平 matrix 路径保持兼容。

已加入录制预算：

- 引擎支持 `maxTraceBytes`；编辑器、算法页、题库动画传 **16 MiB**。
- 超限后停止录制，设置 `meta.truncated=true`、`limitsHit='traceBytes'`，但继续执行并保留完整 stdout。
- `TraceStatus` 显示“轨迹字节预算”，不把截断当成失败。
- 估算按 step JSON 的 **UTF-8 字节数**近似；在快照构建、序列化之后判断，不包含 trace 元数据、完整 stdout 或 JS 堆内存。
- 因此只能说“录制步骤的近似序列化体积预算”，不能说“完整 trace 或总内存严格不超过 16 MiB”。
- 引擎默认不限制，避免改变旧算法/测试的 5000 步截断语义；所有用户动画入口显式传 16 MiB。

本地初步测量（同一台 Windows，仅方向参考）：

| 规模 | 轨迹步数 | `JSON.stringify(trace)` |
|---|---:|---:|
| 10×10 全表写 | 227 | 约 0.4 MiB |
| 20×20 全表写 | 847 | 约 5.2 MiB |

50×50 全表写在 16 MiB 预算下会停止录制，但继续执行并保留输出；差分/检查点可用，但不宣称超大矩阵在浏览器中必然流畅。

## 实现结构

- `shared/vectorEntry.ts`：入口/参与文件/混合分类
- `shared/vectorSupport.ts`：唯一支持矩阵
- `engine/cinterp/ast.ts`：`vector` CType、构造表达式、range-for
- `engine/cinterp/parser.ts`：受限 vector 类型、构造、`>>` 拆分、函数参数
- `engine/cinterp/heap.ts`：vector/矩阵对象、`copyVectorInto`
- `engine/cinterp/exec.ts`：同类型检查、const/引用、range-for、二维行、sort
- `engine/cinterp/index.ts`：结构化入口；vector/mixed 不回退，legacy 保留旧路径
- `src/editor/cppCapability.ts`：项目级能力分析，与引擎共用分类
- `src/viz/inferPanels.ts`、`src/viz/panels/matrix.ts`：自动面板与全零矩阵边界
- `src/player/TraceStatus.tsx`：轨迹字节预算状态

## 验证

- `pnpm typecheck` 通过
- 全量 **81 个测试文件、1284 个测试通过、3 个跳过（1287 项）**
- 新增/更新回归：
  - `tests/engine/vector-vfr-regressions.test.ts`：VFR01–06 及组合语义（const 复制、二维引用重置、range 引用写回）
  - `tests/engine/vector-entry.test.ts`：入口分类、混合拒绝、参与文件、无回退、能力分析一致性
  - `tests/shared/vector-support.test.ts`：唯一矩阵 ID/类别/状态和文档同步
- 浏览器本地测试版：
  - `1.1.2-vector-test`
  - 一维 `[0,7,0]` 面板，前进/后退正确
  - 二维 `2×3` 全矩阵，全零第二行可见；后退回到 `[0,0,0]`，前进恢复 `[0,7,0]`
  - 语法标记为空

## 后续 B–F 批次独立验收条件

- **B：引用、生命周期与失效规则**：传值/const&/返回、局部引用、迭代器失效、函数重入分别构造合法/非法对照；有效程序与 g++ 对照，非法程序用编译诊断。
- **C：容器修改操作**：at/reserve/capacity 与 insert/erase 的返回值、失效诊断、边界和旧路径回归分别验收；不得只验证正常删除。
- **D 二维边界**：行 range-for、不规则行、行列下标副作用、空行/空列/零行只验证实际支持范围。
- **E 轨迹与动画**：差分/检查点、16 MiB 截断、同名面板 bindingId、前进/后退和预算失败状态分别验收。
- **F 算法教学**：计数排序、逆序对、LCS、背包、矩阵转置各自有代码样例、g++ 对照、动画分镜和回放验收；算法能运行不等于教学分镜完成。
