# S1 实施与自测状态

日期：2026-12-05  
基线：`a93da74` 独立验收不通过；本轮修复提交 `e5129a1`  
阶段：S1 数据与展示正确  
性质：开发自测，不是独立验收通过

## 1. 本轮修复（R01–R10）

- R01：strings 面板使用真实 `${name}_size`；空字符串、pop/resize/clear 后旧槽按逻辑 size 隐藏。真实 UI 已验证 3 个空串、pop 后 1 项、尾空串 2 项。
- R02：strings 面板按 48 字符分段，最终 SVG 不再二次 `clip()` 截断；63/100 字符测试检查最终 `<text>` 无省略号。
- R03：边表权重按原始记录索引关联，平行边 7/9 不按端点覆盖；真实 `Edge g[2]` 验证。
- R04：树 Binding 保留环、共享孩子、缺失孩子原始 ref，并产生诊断；真实 C++ 环/共享树验证。
- R05：变量按作用域/调用帧解析；同名全局/局部取局部，跨帧歧义明确失败，helper 局部可绑定。
- R06：非法邻接点不再在 Binding 静默过滤，保留诊断；真实源码 + `n` 配置验证。
- R07：历史边表外层、边对象、权重统一从 `resolvedIndex` 取，历史参考不再混用当前对象。
- R08：仅 `nullptr`/`NULL`/`0`/`0x0` 空指针为空树；非空非引用值、无效 ref 明确失败。
- R09：`vector<string>` 由 `_size` 元数据识别；普通 `char[][]` 保留矩阵语义。
- R10：树按左右槽位布局，L/R 文字可见；仅左/仅右/右后左可直接区分。

采集预算：`maxSnapshots` 在 GDB Python 编码/写日志前生效；新增 `recordedSnapshots`、`recordingTruncated`。

## 2. S1 清单结果

完整清单：`docs/1.4/S1-CHECKLIST.md`。

- 27 行
- PASS：26
- N/A：1（节点池数组树，冻结范围排除）
- FAIL：0
- UNVERIFIED：0

## 3. 补证的 4 项

- S1-01-04：`s1-float.test.ts`，`0.333333` 字符断言，数值容差 `5e-7`（6 位格式舍入）。
- S1-02-03：`s1-graph-combo.test.ts`，零权/负权/`-999` 无边哨兵/有向/自环最终 SVG。
- S1-05-05：`s1-observation.test.ts`，50 点图、31 节点深树节点数与 caption。
- S1-06-03：支持清单已与发布说明同步；节点池树从“可承诺”移除。

## 4. 测试

相关 S1 测试（不含 Native）：

```text
20 files / 71 tests passed
```

稳定版全量（排除 Native 研究测试）：

```text
99 files / 1335 passed / 3 skipped (1338)
pnpm typecheck 通过
```

含 Native 的全量执行（不作为稳定版分母）：

```text
111 files / 1354 passed / 3 skipped (1357)
```

Native 串行：

```text
pnpm test:native: 10 files / 17 tests passed
```

Native 数字单独列，不重复计入稳定版通过。

## 5. UI 证据

最终构建（隔离 profile）：

- 图三入口：`docs/g0-binding-course-graph4.png`、`g0-binding-problem-graph4.png`、`g0-binding-editor-graph4.png`
- 树三入口（R10 后重拍）：`docs/g0-binding-course-tree3.png`、`g0-binding-problem-tree3.png`、`g0-binding-editor-tree3.png`
- 字符串逻辑：`docs/g0-s1-string-logical.png`
- 空字符串：`docs/g0-s1-strings-empty.png`
- pop 旧槽：`docs/g0-s1-strings-pop.png`
- 63 字符长串：`docs/g0-s1-strings-long.png`

## 6. 限制

- 节点池树、父数组、多叉树、森林未实现，N/A。
- 长字符串是完整多行显示，不是可点击展开/比较器视图。
- 大结构观察范围只验证节点/caption 层面，未做超限滚动/标签拥挤专项。
- 三入口截图来自本修复批次构建；独立复验仍应重新构建。
- 时间轴刻度溢出与 CSS 警告：额外 CSS `}` 已修复，构建无 Unexpected `}`；时间轴重叠未做专项测量。
- S2 IDE 全流程、S3 打包/性能/用户任务未做。

## 7. 结论

**S1 修复与自测完成，可提交独立复验。**

不得写成“S1 独立验收通过”，不得自动进入 S2 或发布。
