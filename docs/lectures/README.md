# 讲义来源与知识图谱生成

本目录记录 `content/lectures/*.ts` 的来源与抽取流程。

## 来源

用户提供：

- `第6章-图等14个文件.zip`：数据结构课程 PDF（第 1–6 章与图算法补充）。
- `算法课件.rar`：《算法设计与分析》PPTX（P0–P17）。

为避免把原始讲义（版权归授课教师/学校）提交进仓库，**原始文件与抽取文本不纳入 git**：

- `docs/lectures/raw/`、`docs/lectures/raw-algo/`：解压后的 PDF/PPTX。
- `docs/lectures/extracted/`：抽取出的纯文本。

## 抽取

```powershell
python docs/lectures/extract.py
```

`extract.py` 依赖 `pypdf`；PDF 会去重（第 1 章多个版本、串/树的重复版本），PPTX 按 slide 顺序提取 `<a:t>` 文本。

## 结构化

`content/lectures/ds.ts` 与 `content/lectures/algo.ts` 是按 `types.ts` 手工/LLM 整理的结构化数据：

- `order`：课程内讲义顺序。
- `points`：每讲 3–6 个知识点。
- `examples`：每讲 1–3 个例题。

`src/lectures/link.ts` 把知识点/例题关键词自动关联到现有算法与题库；没有对应动画的条目会在「知识图谱」页标为「待补全」。

## 更新讲义

1. 把新讲义放到 `docs/lectures/raw*`（不提交）。
2. 重新运行抽取脚本。
3. 更新 `ds.ts`/`algo.ts` 对应条目。
4. 运行 `pnpm.cmd test` 与 `pnpm.cmd typecheck`，确认图谱数据测试通过。
