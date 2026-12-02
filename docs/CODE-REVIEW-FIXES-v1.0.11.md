# CodeVerse v1.0.11 代码复审修复记录

基线：`main@b4d7c4e`（v1.0.11）  
修复分支：`fix/review-v1.0.11`  
最新提交：`1274db2`（复审主体 `05629bd`）  
本记录不包含打包、安装版替换或发布。

## 验证命令

```text
pnpm typecheck       通过
pnpm test            58 个测试文件、1102 个测试通过
pnpm build           通过
```

新增/更新的回归测试：

- `tests/engine/review-regressions.test.ts`：C01–C07
- `tests/content/review-content.test.ts`：C14–C16
- `tests/content/scale-guards.test.ts`：C13
- `tests/content/example-coverage.test.ts`：C11
- `tests/pytracer/completion.test.ts`：C10
- `tests/viz/physical-panels.test.ts`：C12
- `tests/editor/cpp-support.test.ts`：C09

## 逐项记录

| 编号 | 状态 | 文件 | 输入/行为 | 实际/预期证据 |
|---|---|---|---|---|
| C01 | 已修复 | `engine/cinterp/cppstl.ts` | 数字降序比较器、字符串默认字典序、拼接比较器 | 回归测试：`321`、`31 33 34`、`343331`；`eoj728-1062` 首组为 `7 30 -15 100 0` |
| C02 | 已修复 | `engine/cinterp/parser.ts`、`lexer.ts` | `cout << 'B'`；C 模式 `sizeof('A')` | C++ 输出 `B`；C 输出 `66 4`；1026/1028/1029 恢复 `38/B/20` |
| C03 | 明确拒绝不可精确表示的整数 | `lexer.ts`、`exec.ts`、`values.ts` | `2^53`、`2^53+1`、`2^63`、`LLONG_MAX`、20 位输入、整数乘法溢出 | 可无损往返 BigInt 的值（含 `2^53`、`2^63`）保留；`2^53+1`、`LLONG_MAX` 等明确拒绝；`eoj728-1008` 因此拒绝动画 |
| C04 | 已修复基础词法保护 | `engine/cinterp/cppstl.ts` | `cout << "string"`、注释关键字、引用 range-for 中字符串 | 输出 `string`；字面量/行注释/块注释不被替换；字符串中的变量名不再被引用循环改写 |
| C05 | 部分修复，超范围明确降级 | `cppstl.ts`、`cppSupport.ts` | `string b=a` 后修改；`for(int &x:v)`；`string` 传值函数 | `ab zb`；`11 12`；`string` 传值函数返回 `needsRealCompiler=true`，不再用指针别名冒充 |
| C06 | 已修复基础容器槽位 | `cppstl.ts`、`exec.ts` | `map[1]=7; erase(1); m[2]`；`vector resize(1)→resize(2)` | 均输出 `0`；map 新 key 写入默认 value；vector 扩展区间写默认 0 |
| C07 | 已修复边界拒绝 | `exec.ts`、`cppstl.ts` | 63/64/65 字节 key、vector<string> push | 63 字节可用；64/65 字节在修改前返回“最多 63 字节”，不污染相邻槽 |
| C08 | 已修复并实测 | `src/pages/EditorPage.tsx`、`src/app/router.tsx` | LCS 算法页 → 编辑器 → 打开输入 | Electron/CDP 实测 textarea 为 `ABCBDA BDCABA`；stdin 写入 sessionStorage；`editor` routeKey 固定，不再因消费 algo/template 参数重挂载 |
| C09 | 已修复判断与提示 | `src/editor/cppCapability.ts`、`cppSupport.ts`、`EditorPage.tsx`、`ProblemCodeAnimation.tsx` | `unordered_set`、`deque`、`map<int,string>`、`vector<vector>` | 统一 `analyzeCppSource`；徽章标题、运行去向、题库代码动画共用同一个 capability/reason |
| C10 | 已修复 | `engine/pytracer/index.ts`、`TraceStatus.tsx` | Python 100 轮 + `print("DONE")`，`maxTraceSteps=20` | 无 DONE，`meta.truncated=true`、`meta.completed=false`；UI 不再显示完整执行结束 |
| C11 | 已改为例题独立映射 | `content/lectures/types.ts`、`prog.ts`、`KnowledgeGraphPage.tsx` | 牛顿、switch、二分例题 | 牛顿/switch 不再继承 `search/binary-search`，显示待补全；二分例题显式映射 `search/binary-search` |
| C12 | 已修复标签阶段 | `src/viz/panels/houses.ts`、`house-robber/main.cpp` | 5 / 2 7 9 3 1 的比较帧与写入帧 | 比较帧显示“当前 dp=…/尚未提交”，写入帧显示“dp=…/本次已写入 max”；13 间房仍全部绘制 |
| C13 | 已收紧规模 | `climb-stairs`、`unique-paths`、`ALGORITHM-SCALE.md` | n=45/46；20×20/50×50 | 45 输出 `1836311903`，46 拒绝；20×20 输出 `35345263800`，50×50 拒绝；unique paths 改 `long long` |
| C14 | 已修复 | `solutions-ecnu728.ts` | `2 4 2`、`4 4 1` | 输出 `-1.000000`、`-0.500000`；判别式负/正分支同步用浮点 |
| C15 | 已修复 | `details-summer.ts` | cin/scanf 同步说明 | 改为“默认同步安全；关闭同步后混用可能乱序；cin.tie 仅解绑” |
| C16 | 已修复 | `details-algo-a.ts` | 扩展 Case 2 | 删除 Case2 的 Case3 正则条件要求；明确 `2T(n/2)+n lg n = Θ(n lg² n)` |

## 未完成/主动收紧

1. **C03** 采用“Number 可无损往返 BigInt”的精确表示策略：`2^53`、`2^63` 等可保留，`2^53+1`、`LLONG_MAX` 等明确拒绝动画。要支持任意 BigInt 运算链仍需重构 `NumValue` 和序列化。
2. **C04** 是词法层保护，不是完整 C++ 作用域/类型分析；同名变量和复杂宏仍可能被正则误判。当前已覆盖字符串、字符、行/块注释和常见引用 range-for。
3. **C05** 只支持 `string` 复制、引用 range-for 和常见函数；`string` 传值函数参数会明确走真实编译器，不生成动画。
4. **C06/C07** 使用固定教学容量（约 128 项、字符串槽 64 字节）；超限明确报错，不做动态容器。
5. **C08** 已修 routeKey 与 stdin 生命周期，并实测 LCS；未逐一跑完所有算法/模板/深链/后退组合，未跑安装包 IPC。
6. **C09** 能力判断仍以源码特征为主，没有独立 AST 能力分析器；但 UI、运行路径、题库动画已共享 `analyzeCppSource`。
7. **C11** 只给二分例题建立了显式映射；其余未建映射的例题现在会显示“待补全”，不再冒充分已覆盖。
8. **C12** 通过面板 directive 的 `compareLine/writeLine` 标记阶段；如果算法源码行号改动，需要同步更新这两个选项。
9. 本轮没有重新打包、没有替换安装版、没有发布；浏览器验证使用开发构建和隔离的 Electron 会话。

## 复现输入

```text
C01:
  1 3 2 + cmp(a,b){return a>b;} → 321
  "31" "33" "34" 默认 sort → 31 33 34
  拼接比较器 → 343331

C02:
  2 4 2 → -1.000000
  4 4 1 → -0.500000
  'B' → B

C05:
  ab → ab zb
  1 2 + for(int &x:v){x+=10;} → 11 12

C06:
  map[1]=7; erase(1); m[2] → 0
  vector resize 序列 → 0

C07:
  map<string,int> 64×'a' + "b" → 明确拒绝，不污染
```

## 结论

P1 的 C01–C07 中，C01、C02、C04、C06、C07 已按验收行为修复；C03 采用“精确范围外明确拒绝”的安全降级；C05 的值语义/引用语义对支持路径修复，超范围字符串传值明确转真实编译器。

P2 的 C08–C16 已完成可落地修复；其中 C11 改为诚实标记“待补全”，而不是继续继承整讲动画。未发布、未打包。
