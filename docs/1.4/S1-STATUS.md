# S1 实施与自测状态

日期：2026-12-05  
提交：`7e50f47`（基于 `8d2111e`）  
阶段：S1 数据与展示正确  
性质：开发自测，不是独立验收通过

## 1. 本轮修复

- 采集预算：`maxSnapshots` 下沉到 GDB Python，在编码/写日志前生效；新增 `recordedSnapshots` / `recordingTruncated`。
- 邻接表：`[[2],[],[]]` 生成 `0->2`，保留孤立点；真实 `vector<vector<int>>` 源码验证。
- 空根：当前 `root=nullptr` 返回 0 节点且 `status=empty`，不回溯历史。
- 历史/无效：变量退出作用域标记 `historical` + `requestedStep`；当前引用不可读直接失败。
- 权重精度：矩阵/边表保留原始权重文本，`9007199254740993` 不被 Number 舍入。
- 平行边：有向边表逐条保留，不按端点合并覆盖。
- 树环/共享子节点：输出诊断，不无限递归或伪装普通树。
- 字符串视图：`vector<string>` 默认显示逻辑字符串，不显示 128×64 字符槽；长字符串按多行完整展示。
- 同名变量：Binding 取 main 帧，不串内层调用。
- 图树三入口卡片显示当前空/历史参考/诊断。

## 2. S1 清单结果

完整清单：`docs/1.4/S1-CHECKLIST.md`。

- PASS：22 项
- N/A：1 项（节点池数组树，1.4 未声明支持）
- FAIL：0 项
- UNVERIFIED：0 项

N/A 依据冻结范围，不是失败后移出分母。

## 3. 测试

相关测试：

```text
13 files / 56 tests passed
```

最终全量：

```text
105 files / 1341 passed / 3 skipped (1344)
pnpm typecheck 通过
```

Native 单独：

```text
pnpm test:native: 10 files / 17 tests passed
```

Native 数字不计入 S1 稳定版通过，只作为研究基线。

## 4. UI 证据

三入口（此前构建的截图，结构在 S1 修复后未改变）：

- 图：`docs/g0-binding-course-graph4.png`
- 图：`docs/g0-binding-problem-graph4.png`
- 图：`docs/g0-binding-editor-graph4.png`
- 树：`docs/g0-binding-course-tree3.png`
- 树：`docs/g0-binding-problem-tree3.png`
- 树：`docs/g0-binding-editor-tree3.png`

字符串逻辑视图：

- `docs/g0-s1-string-logical.png`

## 5. 限制

- 节点池树、父数组、多叉树、森林未实现，N/A。
- 长字符串是完整多行显示，不是可点击展开/比较器视图。
- 大结构观察范围仅在面板计数/最长字符层面验证。
- 三入口截图来自 S1 修复前构建；S1 修复只改 Binding 状态/字符串面板，未改变图树结构显示。独立验收应重新构建确认。
- S2 IDE 全流程、S3 打包/性能/用户任务未做。

## 6. 结论

**S1 实施和自测完成，可提交独立验收。**

不得写成“S1 独立验收通过”，不得自动进入 S2 或发布。
