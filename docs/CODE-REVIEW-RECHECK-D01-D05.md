# v1.0.11 复审 D01–D05 修复记录

基线：`fix/review-v1.0.11@7e3beb8`  
日期：2026-12-03  
本轮未发布、未打包、未替换安装版；工作区已有的 1.0.12 发布文案/版本改动保持未提交状态。

## 验证

```text
pnpm typecheck   通过
pnpm test        62 个测试文件、1121 个测试全部通过
```

新增回归：

- `tests/engine/d01-integer-range.test.ts`
- `tests/engine/d02-string-semantics.test.ts`
- `tests/engine/d03-concat-type.test.ts`
- `tests/editor/d04-lexical-capability.test.ts`
- `tests/viz/physical-panels.test.ts`（D05 真实写入事件）
- `tests/editor/route-key.test.ts`（C08）

## D01：整数入口统一精确校验

| 复现 | 预期 | 实际 |
|---|---|---|
| `scanf("%lld",&x)`，`123456789012345678` | 明确拒绝，`completed=false` | 返回“整数超出动画精确范围（2^53）”，无输出 |
| `cin >> x`，`9007199254740993` | 拒绝 | 拒绝 |
| `cin` / `scanf` / 字面量 `9007199254740992` | 精确接受 | 接受并输出精确值 |
| `1ULL << 63` | 可精确表示，输出 `9223372036854775808` | 通过 |
| `x = x + 1` 从 `2^53` 起 | 拒绝 | 拒绝 |
| `(long long)1e20`、`atoi("9007199254740993")` | 拒绝 | 拒绝 |
| `%lld/%llu/%llx/%i` 超范围 | 全部拒绝 | 全部拒绝 |

范围策略改为**可无损往返 BigInt 的整数**：`2^53`、`2^63` 等可精确表示的值保留；`2^53+1`、`LLONG_MAX` 等会被舍入的值明确拒绝。`cout` 的整数输出也改用 `BigInt` 格式化，避免 `2^63` 输出成 `9223372036854776000`。

## D02：string 值/引用/返回

| 复现 | 预期 | 实际 |
|---|---|---|
| `for(string &x:v){ x="zz"; }` | `v[0]=="zz"` | `zz` |
| `for(string x:v){ x="zz"; }` | 原容器仍为 `a` | `a` |
| `string a="ab"; string b="cd"; a=b;` | `cd` | `cd` |
| `string f(){ string s="ab"; return s; }` | `ab`，不悬空 | `ab` |
| 引用循环写入 64 字节 | 修改前拒绝 | “最多 63 字节”，容器未污染 |
| `void f(string s)` | 明确降级真实编译器 | `analyzeCppSource.mode === 'real'` |

实现：初始化 string 也进入数组集合；引用/值 range-for 的赋值改为 `strcpy`/带槽长度校验的 `__cv_assign_str_slot`；string 返回值复制到堆上的 `__cv_strdup`；`cin >> string&` 走 `__cv_read_str`。

## D03：拼接比较只作用于 string

| 复现 | 预期 | 实际 |
|---|---|---|
| `int a=1,b=2; cout << (a+b>b+a);` | `0` | `0` |
| `double a=1,b=2;` | `0` | `0` |
| `string` 比较器 `a+b>b+a` | 按拼接排序 | `3331` |

拼接正则现在只有在两个操作数都属于已识别 string 变量时才改写。

## D04：能力判断/提前返回/声明扫描共享词法保护

| 复现 | 预期 | 实际 |
|---|---|---|
| `cout << "use deque or class Foo"` | animate，文本原样输出 | animate，输出原文 |
| 注释中的 `class/deque/大数字` | 不触发真实编译 | animate |
| 真实 `class/template/deque` | real | real |
| 注释里的 `class` + 正常 `vector<int>` | 仍可转换 | 转换并输出 `1` |
| 代码中的 `2^53` / `2^53+1` | animate / real | 分别正确 |

新增 `shared/cppLexical.ts`，`analyzeCppSource`、`transformCppStl` 的提前返回和声明扫描统一使用 `maskCppLiterals`；字符串、字符、行/块注释中的特征不再改变运行模式。

## D05：房屋阶段基于真实写入事件

输入 `5 / 2 7 9 3 1`：

| 快照 | 实际 |
|---|---|
| 第 35 行写入前（trace step 21） | `不偷 2`、`偷 7`、`当前 dp=2 / 尚未提交` |
| 行 26 的真实写事件（step 22） | `dp=7 / 本次已写入 max` |
| 下一轮比较 | 使用新的 dp 快照，不提前标已写入 |
| 不偷胜 `5 5 -10 1 1` | 比较帧显示候选值，无“已写入” |
| 相等 `5 2 2 1 1` | 比较帧显示相等候选，无“已写入” |

实现从 `step.touches`/`changes.writeCells` 读取真实 write 事件；比较行上的 `dp[i]=dp[i-1]` 初始化不再当作提交；不再使用 `step.line >= writeLine` 判断。

## C08 浏览器重查

使用隔离 Electron profile + CDP 实测：

- 算法深链 `route=editor&algo=dp/lcs`：输入 `ABCBDA BDCABA`；
- 键盘修改 stdin 后切到算法库，再点返回：值仍为 `keyboard-value`；
- 模板深链 `route=editor&template=sort`：输入修改后往返保留；
- 点“恢复导入前工程”：恢复备份 stdin（实测空值），不再保留导入算法的输入；
- `editor` routeKey 固定，消费 `algo/template` 参数不重挂载。

## 剩余边界

- 整数采用“可精确表示”而非任意 BigInt 运算；超出可无损表示范围的输入/结果仍拒绝。
- `class`、`template`、`string` 传值函数、`map<string,string>`、`unordered_set`、`deque` 等复杂代码仍走真实 g++。
- 字符串容器动画槽仍为 64 字节；超长先拒绝。
- 房屋面板仍依赖源 directive 的 `compareLine` 区分比较行初始化；真实写入阶段使用 trace 事件。
- 未执行完整安装包验收；本轮没有发布或替换安装版。
