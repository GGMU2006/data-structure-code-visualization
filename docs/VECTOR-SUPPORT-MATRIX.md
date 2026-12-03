# Vector 支持矩阵（唯一状态来源）

本文件是 vector 动画支持状态的唯一矩阵。代码侧对应 `shared/vectorSupport.ts`；`tests/shared/vector-support.test.ts` 检查本文件与代码矩阵逐项同步。

状态：

- ✅ **已实现并验证**：有独立引擎/回归或浏览器验收证据。
- 🟡 **已实现待验证**：已有实现，但没有独立验收证据，不能当成已验收。
- ⚪ **未实现**：功能本身尚未实现；不能标成待验证。
- ⛔ **明确不支持**：当前拒绝或留给后续批次。

> 容器能显示不等于教学算法分镜已验收；算法教学分镜与五份 vector 写法变体均已单独验收。

## 类型

| ID | 条目 | 状态 | 证据/边界 |
|---|---|---|---|
| type-int | vector<int> 一维容器 | ✅ | cpp-vector-subset / VFR 回归 |
| type-2d | vector<vector<int>> 矩形二维容器 | ✅ | V08 / VFR05 |
| type-std | std::vector 与 using namespace std | ✅ | std vector 测试 |
| type-other | vector<bool>/long long/double/string 新路径 | ⛔ | 旧兼容路径或真实编译；不进入新运行时 |

## 构造与赋值

| ID | 条目 | 状态 | 证据/边界 |
|---|---|---|---|
| construct-default | vector<int> a; | ✅ | cpp-vector-subset |
| construct-count | vector<int> a(n); | ✅ | cpp-vector-subset |
| construct-fill | vector<int> a(n,value); | ✅ | V01 / V08 |
| construct-brace | vector<int> a{...}; 与 vector<int> a={...}; | ✅ | V02 / V03 |
| construct-assign-list | 声明后 a={...}; | ✅ | assign init list |
| construct-2d-fill | vector<vector<int>> dp(n, vector<int>(m,0)); | ✅ | V08 / LCS / 背包 |
| construct-2d-row | vector<vector<int>> a(n, row); 完整行复制 | ✅ | VFR05 |
| construct-2d-brace | 二维嵌套花括号初始化 | ⛔ | 明确拒绝 |
| assign-copy | 复制构造/整体赋值（值语义） | ✅ | V03 / 2d copy |
| assign-ref-param | 引用参数 a=b / a={...} 保持对象身份 | ✅ | VFR01，含二维和嵌套转发 |
| assign-type-check | 复制/赋值检查实际 vector 类型 | ✅ | VFR03 |

## 引用与函数

| ID | 条目 | 状态 | 证据/边界 |
|---|---|---|---|
| ref-param | vector<int>& 函数参数 | ✅ | VFR01 / 函数测试 |
| ref-const-param | const vector<int>& 只读参数 | ✅ | VFR02 |
| ref-local | 局部 vector<int>& / const& / 二维引用 | ✅ | vector-ref-lifecycle 回归 |
| ref-element | 元素引用、front/back 可写引用 | ✅ | vector-ref-lifecycle 回归 |
| ref-invalidation | push/pop/resize/clear/整体赋值使元素引用失效 | ✅ | 保守失效回归 |
| ref-invalidation-2d | 二维元素引用使用同一失效合同 | ✅ | B04 回归 |
| ref-address | 元素引用取地址指向原元素 | ✅ | B03 回归；const 指针拒绝写入 |
| ref-auto-const | auto& 推导被绑定对象的 const | ✅ | B05 回归 |
| ref-trace-invalid | 轨迹显示失效引用但不触发用户读取 | ✅ | B01 回归 + completed/回放 |
| ref-pointer-invalidation | 引用派生指针携带失效版本 | ✅ | B06 回归；结构变化后解引用失效 |
| ref-error-location | 失效访问定位到使用行并附绑定位置 | ✅ | B07 回归 |
| ref-iterator | 保存迭代器、引用失效与跨操作使用 | ⛔ | 后续批次 |
| ref-const-write | const 元素写入、push/sort 拒绝 | ✅ | VFR02 / B 回归 |
| func-value | vector 传值参数独立复制 | ✅ | 函数测试 / VFR03 |
| func-ref | vector 引用参数修改写回 | ✅ | VFR01 |
| func-forward | 引用转发与作用域退出 | ✅ | B 回归 |
| func-return | 返回 vector 得到独立副本 | ✅ | 函数测试 / VFR03 |
| func-return-lifetime | 返回 vector 值生命周期不悬空 | ✅ | B 回归对象 id 检查 |
| func-return-ref | 返回 vector/int 引用 | ⛔ | 解析阶段明确拒绝 |
| func-overload | vector 重载解析 | ⛔ | 当前不实现重载语义 |

## 方法与算法

| ID | 条目 | 状态 | 证据/边界 |
|---|---|---|---|
| method-basic | size/empty/front/back | ✅ | methods |
| method-front-back-ref | front()/back() 可写左值引用 | ✅ | vector-ref-lifecycle 回归 |
| method-mutate | push_back/pop_back/clear/resize | ✅ | V05 / methods |
| method-at | at(i) 一维读写与边界 | ✅ | vector-c-batch 回归 |
| method-capacity | capacity() 与容量增长模型 | ✅ | vector-c-batch 回归 |
| method-reserve | reserve(n) 容量增长与保守失效 | ✅ | vector-c-batch 回归 |
| method-insert-single | insert(pos,value) 单元素重载 | ✅ | vector-c-batch 回归 |
| method-erase-single | erase(pos) 单元素重载 | ✅ | vector-c-batch 回归 |
| method-unsupported | 其他未声明的方法/重载 | ⛔ | 明确诊断 |
| method-insert-overload | insert 计数/区间/initializer_list 重载 | ⛔ | 明确拒绝 |
| method-erase-range | erase(first,last) 区间重载 | ⛔ | 明确拒绝 |
| method-sort | sort(begin,end) 与具名比较器 | ✅ | V02 / sort cmp |
| method-greater | greater<int>() 与 lambda 比较器 | ⛔ | 明确拒绝 |
| method-begin-end | begin/end 只服务 sort，const 传播只读 | ✅ | VFR02 |
| algorithm-count | 计数排序 vector 写法 | ✅ | count sort 测试 |
| algorithm-transpose | 矩阵转置 vector 写法 | ✅ | transpose 测试 |
| algorithm-lcs | LCS 二维 vector 写法 | ✅ | LCS 测试 |
| algorithm-knapsack | 0/1 背包二维 vector 写法 | ✅ | knapsack 测试 |
| algorithm-merge-helper | 归并逆序对的辅助函数与 std::copy | ⛔ | 需后续函数/拷贝能力 |
| algorithm-teaching | 重点算法教学分镜与讲义接入 | ✅ | F：计数/逆序对/LCS/背包/转置 |
| vector-teaching-e2e | 五份教学样例的 vector 写法端到端验收 | ✅ | F：五个 vector 变体 + `pnpm e2e:variant` 点击/刷新/后退/编辑器 + 引擎/g++ 对照 |

## 二维与动画

| ID | 条目 | 状态 | 证据/边界 |
|---|---|---|---|
| twoD-index | dp[i][j] 下标读写 | ✅ | V08 / LCS / 背包 |
| twoD-row-size | dp[i].size() 下标一次与边界 | ✅ | VFR06 |
| twoD-row-empty | dp[i].empty() 行空判断 | ✅ | D1 回归 |
| twoD-zero-shape | 零行/零列/空行 size/empty | ✅ | D1 回归 |
| twoD-bounds | 行列越界检查 | ✅ | D1 回归 |
| twoD-index-side-effect | 二维下标副作用只发生一次 | ✅ | D1 回归 |
| twoD-dynamic-shape | 二维整体赋值后所有别名读取动态尺寸 | ✅ | B02 回归 |
| twoD-row-range | for (auto& row : dp) 行遍历 | ✅ | D2 回归 + R01–R03 |
| twoD-row-assign | dp[i] = row 行赋值保持行对象 id | ✅ | D3 回归 |
| twoD-row-resize | 行 push/resize/clear 扩缩容 | ✅ | D3 回归 |
| twoD-outer-push | dp.push_back(row) 深复制追加 | ✅ | D3 回归 |
| twoD-outer-clear | dp.clear 结束行生命周期 | ✅ | D3 回归 |
| twoD-row-budget | 按各行真实元素数求和预算 | ✅ | D3 行操作预算 |
| twoD-ragged | 不规则行/动态 push_back 行 | ✅ | D3 回归 |
| anim-auto-panel | 无 @panel 自动数组/矩阵面板 | ✅ | 浏览器 1.1.2-vector-test |
| anim-replay | 前进/后退/跳步回放 | ✅ | 浏览器 V01 / V08 |
| anim-trace-budget | 16 MiB 录制预算与截断状态 | ✅ | trace byte budget / VFR |
| anim-panel-identity | 同名变量面板稳定 bindingId | ✅ | DE01 浏览器外层 1/内层 3 |
| anim-diff | 容器差分轨迹/随机跳步一致性 | ✅ | E diff 回归；dirty/removed |
| anim-row-panel | 不规则行矩阵面板真实长度 | ✅ | 浏览器 E ragged + matrix caption |
| anim-performance | 固定样例体积/首帧/跳步性能 | ✅ | E performance 记录 |

## 执行入口

| ID | 条目 | 状态 | 证据/边界 |
|---|---|---|---|
| entry-structured | 结构化 vector/legacy/mixed 入口分类 | ✅ | vector-entry 回归 |
| entry-comments | 注释、字符串、同名标识符不改路径 | ✅ | vector-entry 回归 |
| entry-participating | 只分析参与执行的入口/#include 文件 | ✅ | vector-entry 回归 |
| entry-limitations | 宏/条件编译/未解析 include 标记 limitations | ✅ | vector-entry 回归 + 能力提示 title |
| entry-mixed | 新 vector 与旧 STL 混合明确拒绝/真实编译 | ✅ | vector-entry 回归 |
| entry-legacy | vector<string>/priority_queue 旧兼容路径 | ✅ | vector-entry + 全量旧测试 |

## 后续 B–F 批次独立验收条件

- **B：引用、生命周期与失效规则**：vector 传值/const&/返回、局部引用、迭代器失效和函数重入分别构造合法/非法对照；必须有 g++ 对照或明确编译诊断。
- **C：容器修改操作**：insert/erase/at/reserve/capacity 的返回值、失效诊断、边界和旧路径回归分别验收；不得只验证正常删除。
- **D：二维边界**：行 range-for、不规则行、行列下标副作用、空行/空列/零行只验证实际支持范围。
- **E：轨迹与动画**：差分/检查点、16 MiB 截断、同名面板 bindingId、前进/后退和预算失败状态分别验收。
- **F：算法教学**：计数排序、逆序对、LCS、背包、矩阵转置各自有代码样例、g++ 对照、动画分镜和回放验收；算法能运行不等于教学分镜完成。
