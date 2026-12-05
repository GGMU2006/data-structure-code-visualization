# S1 验收清单（1.4 无 Native 稳定版）

冻结日期：2026-12-05  
基线：`8d2111e` 之后当前 HEAD  
性质：开发自测清单，不是独立验收报告

## 范围冻结

1.4 只承诺：

- 解释器教学子集：C/C++ 基础类型、字符串、vector、简单 struct/指针、已支持的控制流。
- 图：邻接矩阵、无权邻居 ID 邻接表、带 u/v/w 的边表。
- 树：指针/对象式二叉树（left/right 或 lchild/rchild）。
- 三入口：课程、题库、编辑器。

明确不承诺/不在 S1 分母：

- 完整 int64、BigInt、任意常见 OJ C++。
- 节点池数组树、父数组、多叉树、森林。
- 前向星、复杂嵌套带权邻接表。
- Native 动画采集、跨平台采集。
- 完整 IDE 流程（S2）、打包/性能/用户测试（S3）。

## 用例与状态

状态：PASS / FAIL / UNVERIFIED / N/A。统计：27 行，PASS 26，N/A 1，FAIL 0，UNVERIFIED 0。  
`N/A` 仅因上面冻结范围，不因失败移出。

| ID | 用例 | 预期 | 证据 | 状态 |
|---|---|---|---|---|
| S1-01-01 | 已支持 vector 程序输出/中间值对照 | 与解释器/编译器一致 | `tests/engine/cpp-vector-subset.test.ts`、`vector-variants.test.ts` | PASS |
| S1-01-02 | 超 2^53 整数范围外 | 明确拒绝，不生成伪动画 | `tests/engine/d01-integer-range.test.ts` | PASS |
| S1-01-03 | 展示层精确权重文本 | `9007199254740993` 不舍入 | `binding-correctness.test.ts`、`scene-svg.test.ts` | PASS |
| S1-01-04 | 浮点格式/容差 | 固定精度、明确容差 | `s1-float.test.ts`：0.333333，容差 5e-7 | PASS |
| S1-02-01 | 无权邻接表 `[[2],[],[]]` | 0→2，保留 1/2 孤立点 | `binding-correctness.test.ts`、`adj-list-real.test.ts` | PASS |
| S1-02-02 | 无向 3 点权重 10/30/15 | 无箭头、权重文字可见 | `scene-svg.test.ts`、截图 `g0-binding-course-graph3-weighted.png` | PASS |
| S1-02-03 | 有向矩阵 zero/negative/noEdge | 方向、0 权、负权、哨兵正确 | `s1-graph-combo.test.ts` 最终 SVG | PASS |
| S1-02-04 | 边表 u/v/w + 显式 n | 字段映射、孤立点保留 | `binding-course.test.ts`、`problem-isolate-binding.test.ts` | PASS |
| S1-02-05 | 有向平行边 | 每条边保留，不按端点覆盖 | `semantic-graph-tree.test.ts` | PASS |
| S1-02-06 | 空图/自环/无效端点 | 明确诊断，不静默丢 | `semantic-graph-tree.test.ts` | PASS |
| S1-03-01 | 指针树根/左右/单侧/重复值/0 | 结构正确，值 0 不作空 | `semantic-graph-tree.test.ts`、`binding-course.test.ts` | PASS |
| S1-03-02 | 节点池数组树 | 1.4 未声明支持 | 范围冻结 | N/A |
| S1-03-03 | 当前空根 | 0 节点，source 当前步 | `binding-correctness.test.ts` | PASS |
| S1-03-04 | 变量退出作用域/无效引用/不可读 | 历史参考显式；无效失败，不冒充当前 | `binding-correctness.test.ts` | PASS |
| S1-03-05 | 环/共享子节点 | 诊断，不无限递归/伪装树 | `semantic-graph-tree.test.ts` | PASS |
| S1-04-01 | 63/64、127/128 检查点跳步 | 与逐步重建一致 | `tests/shared/trace-checkpoints.test.ts` | PASS |
| S1-04-02 | 删除/重建、旧矩阵快照 | 删除后不可见，旧快照不被改写 | `trace-checkpoints.test.ts` | PASS |
| S1-04-03 | 同一 run 前进/后退 stepId | 回到同一步 stepId 一致，Scene 不漂移 | `three-entry-binding.test.ts` | PASS |
| S1-04-04 | 同名块变量/嵌套调用身份 | 绑定到 main 帧，不串内层 | `binding-correctness.test.ts` | PASS |
| S1-05-01 | vector/string 逻辑值 | 不默认显示字符槽/实现字段 | `string-panel.test.ts`、`docs/g0-s1-string-logical.png` | PASS |
| S1-05-02 | 矩阵空行/不规则行/坐标 | 保留空行、缺失格不补零 | `matrix-dimensions.test.ts`、`vector-d1/d3` | PASS（引擎/面板级） |
| S1-05-03 | 长字符串可读 | 多行完整显示，最终 SVG 无省略号 | `string-panel.test.ts`（63/100 字符） | PASS |
| S1-05-04 | 图方向/权重、树层次左右 | 方向正确、权重可见、左右准确 | `semantic-graph-tree.test.ts`、最终树截图 | PASS |
| S1-05-05 | 大结构观察范围提示 | 总量与观察范围明确 | `s1-observation.test.ts`：50 点图/31 节点树 caption 与节点数 | PASS |
| S1-06-01 | 图三入口真实点击 | 课程/题库/编辑器同结构 | `g0-binding-course-graph4.png`、`problem-graph4.png`、`editor-graph4.png` | PASS（截图/DOM） |
| S1-06-02 | 树三入口真实点击 | 课程/题库/编辑器同结构 | `g0-binding-course-tree3.png`、`problem-tree3.png`、`editor-tree3.png` | PASS（截图/DOM） |
| S1-06-03 | 表示法三入口矩阵 | 仅声明实际有证据的组合 | 图：矩阵；树：指针树；节点池 N/A | PASS（支持声明已同步） |

## 限制

- 节点池树、父数组、多叉树、森林未实现，N/A。
- 纯 Trace 夹具与真实 UI 证据分层记录；夹具不替代 UI。
- 大结构观察范围只验证了面板计数/最长，不证明所有超限渲染组合。
- 本清单的 PASS 是开发自测结论，不等于 S1 独立验收通过，也不等于 S2/S3。

## 结论

S1 修复与自测完成，可提交独立复验。
