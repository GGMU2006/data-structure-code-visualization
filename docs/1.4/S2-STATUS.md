# S2 实施与自测状态

日期：2026-12-06  
进入条件：S1 通过（`ce7a411` / tag `s1-pass-ce7a411`，含两条条件）  
本轮范围：**S2-01 第一项——结构绑定配置带绑定身份（S1 结案遗留 D.1）**，并同批关闭 D.3 文案、补拍 D.2 两张 UI  
性质：开发自测；S2 未验收

## 1. 本轮改动（D.1）

问题（S1 D.1）：`codeverse:binding:*` 只存变量名。两个同名变量跨调用帧共存时，
保存配置后重跑按名字解析会报 `第 N 步变量 root 在多个调用帧中出现，请指定 bindingId`。

实现：

- `shared/binding.ts`：`GraphBinding` / `TreeBinding` 新增 `variableBindingId`，
  值为实际解析到的 `FrameVar.bindingId`（当前、历史、空根三种状态都带上），
  供保存配置时持久化；历史回退与“空根无对象”不再丢身份。
- `src/editor/bindingConfig.ts`：配置 schema 增加可选 `variableBindingId`；
  读回时只有字符串才保留（脏值丢弃），旧配置（无该字段）照旧可用。
- `src/editor/bindingResolve.ts`（新）：读回配置的解析器。
  优先按 `variableBindingId` 解析；只有“身份本身失效”才降级：
  名字唯一 → 按名回退并返回提示 `FALLBACK_NOTICE`；
  同名歧义 → 返回原歧义错误并追加“请重新选择结构后保存配置”；
  与身份无关的失败（对象不可读取/不是树指针）不降级，避免静默错绑。
- `src/pages/EditorPage.tsx`：保存时写入 `variableBindingId`；读回走解析器；
  回退提示经 `BindingEvidence` 的 `hint` 显示在结构绑定卡片底部。
- `src/player/BindingEvidence.tsx`：新增可选 `hint`（复用 warning 行样式）。

## 2. 同批关闭的 S1 遗留

- **D.3 文案**：找不到变量时的错误从“第 N 步找不到树根 root”改为
  “第 N 步找不到树根 root（可能尚未声明或已退出作用域）”，与 `nullptr` 空树（0 节点）区分更清楚。
  已验证：`s1-post-d3-root-not-found.png`（`第 0 步找不到树根 root（可能尚未声明或已退出作用域）`）。
- **D.2 补拍（S1-02-02）**：`s1-post-02-02-weighted-undirected.png`，当前构建、带权无向 3 点 3 边，
  权重文字 `10/15/30`、`marker-end` 计数 0（无箭头）。
- **D.2 说明（S1-02-01）**：邻接表 `[[2],[],[]]` 目前**没有 UI 表示法入口**（课程 `graph/adj-list`
  绑定的是 edgeList，编辑器保存配置不含 representation），因此该项只有函数级/测试级证据；
  已写入支持矩阵 §4，不再声称有 adjList 的 UI 截图。
- **D.2 说明（S1-01-03）**：>2^53 的权重无法由真实程序产生（引擎按 S1-01-02 明确拒绝），
  精确文本展示只能由夹具轨迹验证；UI 侧只能取证“拒绝”行为，不能造一张 9007199254740993 权重图。

## 3. 测试

新增/更新：

- `tests/editor/binding-resolve.test.ts`（6 例）：身份有效同名跨帧各取各的容器；身份失效+名字唯一回退带提示；
  身份失效+同名歧义报错并提示重选；旧配置无身份且歧义报错；对象失效不降级；图配置同样按身份解析。
- `tests/editor/binding-config-schema.test.ts`（4 例）：保存含身份字段并可读回；旧配置兼容；
  脏身份字段丢弃；损坏 JSON/缺变量返回 null。
- `tests/shared/binding-identity.test.ts`（9 例，新增 2 例）：Binding 暴露 `variableBindingId`
  （当前/历史/空根）；未找到变量时的文案含“尚未声明或已退出作用域”。

命令行结果（本机，`node node_modules/...` 直调以避免 shell 包装）：

```text
定向（3 个新/改测试文件）：19 tests passed
全量：115 files / 1382 passed / 3 skipped (1385)
Native 串行：10 files / 17 passed
tsc --noEmit：0
```

## 4. UI 证据（本批同一构建）

脚本：`scripts/s2-01-shots.mjs`（隔离 `--user-data-dir` + 注入工程/配置 + 真实点击与拖动）。

| 证据 | 内容 |
|---|---|
| `docs/s2-01-config-bindingid.png` | 同名 `root`（main/walk）在第 15 步两帧共存：保存前 2 节点·根 1；点“保存结构配置”后配置 JSON 为 `{"kind":"tree","variable":"root","variableBindingId":"b1",…}`；点“运行”重跑后同一 `stepId=15` 仍是 2 节点·根 1、无错误 |
| `docs/s2-01-config-fallback.png` | 注入失效身份 `b-stale` + 名字唯一：绑定成功 2 节点，卡片提示“配置里的绑定身份已失效，本次按变量名唯一回退；建议重新保存结构配置。” |
| `docs/s2-01-config-ambiguous.png` | 注入失效身份 + 两帧同名：明确报错“第 15 步变量 root 在多个调用帧中出现，请指定 bindingId（配置里的绑定身份已失效，且同名变量无法唯一确定；请重新选择结构后保存配置。）” |
| `docs/s1-post-d3-root-not-found.png` | 第 0 步：`找不到树根 root（可能尚未声明或已退出作用域）` |
| `docs/s1-post-02-02-weighted-undirected.png` | 3 点 3 边，权重 `10/15/30`，无箭头 |
| `docs/s2-01-shots-summary.json` | 五例汇总（操作记录 + 量测） |

边界：本批只验证 S2-01 的“配置身份”子项；S2-01 的工程保存/恢复、切页重挂载、深链导入等
仍按 S2 提示词另行验收。

## 5. 限制

- S2-01 未独立验收；发布说明中“保存配置后同名精确重绑”仍按“不承诺”处理，验收通过后才可改口径。
- 身份失效的降级是“名字唯一才回退”，需要用户看到提示后重新保存；文案已给，未做一键重存。
- 保存配置仍不含表示法（representation/u/v/w 字段），图配置只覆盖矩阵；边表配置来自课程元数据。
- 邻接表表示法无 UI 入口（见支持矩阵 §4）；若 S3 要声明其 UI，需要先加入口。

## 6. 结论

S2-01 的绑定身份子项（S1 D.1）实现、单测与 UI 证据完成，可随 S2 一并独立验收；
S2 其余必验项未开始，S2 整体未验收。
