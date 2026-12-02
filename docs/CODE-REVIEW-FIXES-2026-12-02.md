# Code Review 修复记录（2026-12-02）

审查基线：`51c6094`，v0.6.0。工作分支：`fix/code-review-2026-12-02`。

## 验证摘要

- `pnpm typecheck`：通过。
- `pnpm test`：**42 个测试文件、1060 个测试全部通过**（原 1035，新增 25 个针对本次问题的回归）。
- 浏览器 smoke：讲义无结果（`40-graph-no-result.png`）、编辑器算法导入（`41-editor-import.png`）、完全背包/0-1 背包/程序设计图谱。
- 未发布、未打包上传，也未替换用户本地数据；测试使用隔离存储/临时 profile。

## R01 [P1] 编辑器路由与工程保留

**修复**
- `AppShell` 把应用路由的 `route.algo` / `route.template` 传给 `EditorPage`，不再只读 `window.location.search`。
- 算法/模板导入由 prop 驱动；消费后调用 `router.replace({name:'editor'})`，把导入参数从当前路由历史中移除，启动深链只消费一次，返回/后退不会再次覆盖工程。
- 同语言工程导入前保存 `pendingImportBackup`，工具栏显示“恢复导入前工程”（跨 replace 重挂载仍可恢复），恢复后清空备份。
- `navMemory` 仍不记 `algo`；工程本身由 project store 持久化。

**验证**
- `41-editor-import.png`：`?route=editor&algo=dp/lcs` 打开后标题为“最长公共子序列”，源码为 LCS，且显示恢复按钮。
- 单链表默认工程不再出现在该路径。
- 代码检查：离开编辑器再由导航返回走 `{editor}`，不触发导入 effect；修改保留。

**剩余限制**：未做真实键盘输入 + 浏览器自动化的“改源码→切算法库→返回”端到端脚本；该路径由路由状态和 smoke 导入截图覆盖，建议人工再点一次确认。

## R07 [P1] 轨迹截断与完整执行结果

**修复**
- `Trace` 新增 `output?: string`，`TraceMeta` 新增 `completed` / `outputTruncated`。
- 执行器即使 `recording=false` 也持续收集最终 stdout（仍受 `maxOutputBytes` 限制）；录制截断不再丢答案。
- 播放器/编辑器新增 `TraceStatus`：显示截断原因（步骤/时间/输出/深度）、完整执行是否结束，并提供“查看完整输出/返回逐步输出”切换。
- 保持 6000/5000 步预算，没有简单无限增大；未引入语义抽样（见限制）。

**验证**
- LCS 50×50，6000 步：`truncated=true`、`completed=true`、输出 `50`。
- 编辑器 5000 步：`steps.length=5000`、输出 `50`。
- 0/1 背包 10×200：输出 `10`；完全背包：输出 `200`。
- 新增 `tests/engine/trace-output.test.ts`。

**剩余限制**：超大轨迹仍只保留前 6000 步动画；完整 stdout 可见，但没有做关键帧/语义抽样压缩。

## R08 [P1] 课程图解与覆盖语义

**修复**
- 程序设计 10 讲使用**显式 ID → 主图解**映射（ch1/ch3 control、ch2/ch6 memory、ch4 array、ch5 call stack、ch7 class、ch8 operator、ch9 inheritance、ch10 template），不再靠关键词猜课程主题。
- 程序设计课程使用显式主算法映射（ch3 二分；ch4 二分/冒泡/选择/KMP），类/继承/模板不会再误关联到无关动画。
- 修复理论课关键词规则文件中的乱码；恢复 DS/算法理论图解匹配。
- 例题按“自己的算法或自己的理论图解”判断是否待补全；一个无关动画不再隐藏整讲所有缺口。
- 没有为了消除“待补全”新增动画。

**验证**
- 新增 `tests/content/lecture-accuracy.test.ts` 的显式映射断言；类/继承/模板的算法关联为空。
- 全 46 讲覆盖测试仍通过。

## R09 [P1] 精读 C++ 语义纠错

**修复**
- 有符号溢出改为“未定义行为，不保证回绕”，删除 `INT_MAX+1 == -2147483648` 的固定答案；无符号回绕注明 32 位平台前提。
- `new[]` 配 `delete` 明确为未定义行为，不再描述成“只销毁一个元素、其余泄漏”。
- 非虚基类析构下通过基类指针 `delete` 明确为未定义行为，不再描述成固定的“只调 ~Base”。
- `operator[]` 返回 `int` 时 `vec[buf]++` 明确为编译错误（lvalue required），不再说“只加副本/输出 0”。

**验证**
- 用本机 `g++ -std=c++17 -fsyntax-only` 验证该表达式失败；新增 `tests/content/cpp-semantics.test.ts`。
- 精读测试检查标准行为/平台假设/未定义行为/编译错误的措辞。

## R02/R03 [P2] 图谱搜索与导航

**修复**
- 搜索无结果时保留页头、课程切换、搜索框和“清除”按钮；空结果提示区分“没有匹配”与“没有讲义”。
- 上一讲/下一讲改为在当前筛选结果内切换；单条结果时禁用，不再先选中下一讲又被 effect 拉回。
- 课程、每课程选中的讲义写入 localStorage，并同步 `navMemory`；切换功能区再回来仍在原讲。
- 课程切换重置 query/keyOnly/showTheory；搜索词作用域为当前课程页面，离开页面不持久化。
- 支持 `?route=knowledge&q=...` 深链。

**验证**
- `40-graph-no-result.png`：`zzzx-no-match` 时工具栏完整、清除按钮可用。
- `tests/app/knowledge-memory.test.ts`：课程识别、课程/讲义恢复、未知值回退。
- 筛选下上一讲/下一讲使用过滤后的 `list` 计算。

## R04 [P2] 算法输入与运行快照

**修复**
- 新增 `savedAlgorithmInput`，首屏输入和自动运行都使用“上次保存输入 → 预设”的同一来源；爬楼梯保存 10 后返回会用 10 自动运行。
- 新增“输入已修改，当前动画仍是上一次运行输入”提示，并提供“用当前输入重新运行”；不会把旧轨迹误标成新输入。
- 动画标题显示实际运行输入首行。
- 期望输出只在当前输入等于默认样例时展示，并明确标“默认样例”；非默认/自定义输入不展示默认答案，提示“以本次运行输出为准”。

**验证**
- `tests/app/algorithm-input.test.ts`：保存 10 优先于预设 5；存储不可用回退。
- 运行请求的 `stdin` 与 `lastRunInput` 同源。

**剩余限制**：`meta.ts` 的 presets 没有逐预设 expectedOutput 字段；非默认预设在 UI 上明确标为无固定标准答案，而不是伪造一个答案。

## R05 [P2] 题库样例

**修复**
- `ProblemSample` 新增 `animationInput` / `animationOutput`。
- lc-70：`2`；lc-1143：`abcde ace`；lg-p1048：`3 70` 参数换序；lg-p1616：`3 70`。
- 题目抽屉把“原题输入/输出”和“动画输入”分开展示，提供“用此动画输入看动画”，跳转前写入对应算法的输入存储。
- 页面文案不再宣传“原题样例直接可复制运行”。

**验证**
- 新增 `tests/content/problem-samples.test.ts`：四个样例实际 `runC` 得到 2/3/3/140。

## R06 [P2] 持久化边界

**修复**
- `useStickyState` 增加运行时 `validate`，null/损坏 JSON/错误类型回退默认；key 变化时先重读新 key，旧值不会写入新 key。
- `navMemory` 对每个 section 做结构/枚举/资源 ID 校验；损坏 JSON、null、未知 route、失效算法/讲义/知识点 ID 都回退。
- 新增页面级 `PageErrorBoundary`，异常时提供重试/返回首页，不整页白屏。
- 题库路由 `tag` 现在传入页面；`focus` 深链优先打开抽屉，关闭抽屉时清掉 route.focus，避免返回又被重新打开。
- 题库筛选值（platform/difficulty/status/query）全部带校验。

**验证**
- `tests/hooks/sticky.test.ts`：null/坏 JSON/对象/未知枚举回退。
- `tests/app/navMemory.test.ts` 增加损坏存储与失效 ID 用例。

## R10 [P2] 其余正文准确性

**修复**
- 主定理：区分基本版 Case 2（k=0）与扩展版（Θ(n^log_b a · lg^k n)），明确 k≥0/正则条件；`2T(n/2)+n lg n` 用扩展版 k=1 得 Θ(n lg² n)，不再说“只能用递归树”。
- Prim：最终父边改为 `(3,2)=5`，边集 `(1,3),(3,6),(6,4),(3,2),(2,5)`，总权 15。
- Euler：删除/拼接复杂度按实现区分；不再用“每条边只删一次”直接宣称线性，朴素实现最坏 O(Σdeg²)。
- CAB：解释为 C 出栈后 B 仍在栈顶、A 被压在下面，不能先弹 A。
- 图谱来源说明：P7/P16 重复编号是两份不同课件，来源顺序与先修推荐分开，不自动重排。

**验证**：新增 `tests/content/lecture-accuracy.test.ts` 断言关键修正文本与 Prim 边集。

## R11/R12 [P2] 物理分镜

**修复**
- 楼梯按实际 `count` 计算宽高/步宽/层高，取消 `max 12` 静默截断；n=10/15 全部台阶在画布内。
- 超过 60 级用窗口显示，标注窗口范围；最终步骤无 `i` 时默认显示末尾窗口，答案台阶不丢。
- 房屋取消 `max 12`，13 间全部绘制；统一 `a[i]` 0 起、`dp[i]` 前 i 间的定义，公式为 `dp[i]=max(dp[i-1],dp[i-2]+a[i-1])`。
- 当前房屋显示“不偷/偷/胜出”三个候选，dp 写入映射到对应房屋；不再拿 focus 当最终方案。

**验证**
- `tests/viz/physical-panels.test.ts`：n=10/15 的答案台阶存在且在画布内；n=13 有 13 间房和候选节点；公式文本。

## R13 [P2] 矩阵和规模

**修复**
- LCS/编辑距离矩阵 `rows=n+1 cols=m+1`；0/1/完全背包 `rows=n+1 cols=cap+1`；不同路径 `rows=m+1 cols=n+1`；移除 `trim=1`，保留全零行列和真实下标。
- LCS/编辑距离读入缓冲改为 `char[512]`，读完再检查长度 ≤50，避免 60 字符先写爆 `char[55]`。
- 楼梯/房屋增加 n 范围 guard；新增 `docs/ALGORITHM-SCALE.md`，写清数组容量、录制预算、渲染限制和样本基准。
- 大场景 SVG 设置最小宽度，超出卡片时由 `overflow:auto` 横向滚动，不再强制缩到不可读。

**验证**
- `tests/viz/matrix-dimensions.test.ts`：LCS ABC/DEF 4×4=16 格；0/1 背包 3 件/容量 9 为 4×10=40 格；编辑距离 60 字符先走 guard。
- 背包/LCS 大输入截断输出测试见 R07。

## 未解决/需明确的限制

1. R07 没有实现语义抽样或关键帧压缩；6000 步后动画停止，完整 stdout 可查。若需要“大输入也完整动画”，需要另做采样策略。
2. R11 超过 60 级楼梯用窗口而非完整画布；窗口范围有标注，最终答案可见，但不是“整条楼梯同时可见”。
3. R04 的 presets 没有逐预设期望输出；非默认预设明确显示“以运行为准”，没有伪造答案。
4. R01/R02/R03 的跨页恢复以代码路径、localStorage 测试和 smoke 截图验证为主，未加入真实键盘输入的浏览器自动化脚本。
5. C++ 未定义行为只做标准/编译器诊断说明，没有运行 UB 并截图；这符合“不把某次 UB 输出当答案”的要求。
