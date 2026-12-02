# 星码 CodeVerse v1.0.1

正式版修订：修复理论图解“点开但看不到”的问题，并纠正讲义与动画的错误关联。

## 下载

| 版本 | 文件 | 说明 |
|---|---|---|
| 安装版 | `CodeVerse-Setup-1.0.1.exe` | 安装到本机，开始菜单启动，可卸载 |
| 便携版 | `CodeVerse-1.0.1-portable.exe` | 放到任意有写权限的目录，双击启动 |

系统要求：Windows 10/11 64 位，4 GB 内存以上。安装包未购买代码签名证书，SmartScreen 提示时选择「更多信息 → 仍要运行」。

## 本次修复

- **理论图解开盒即看**：点击“打开理论图解”后直接弹出全屏图解层，不再因为图解在页面最底部而看起来“没有反应”；点遮罩或“关闭图解”退出。
- **数据结构课程补齐显式主题图解**：
  - Prim 最小生成树 → `mst` 图解；
  - Dijkstra → `shortest-path` 图解；
  - 图 → `graph-traversal` 图解；
  - 树与二叉树 → `tree-traversal` 图解；
  - 串 → `string-match` 图解；
  - 不相交集 → 新增独立 `union-find` 图解（父指针森林、union、路径压缩）。
- **修正错误关联**：Prim 讲义不再关联“二叉树前/中/后/层序遍历”等无关动画；数据结构 9 讲改为显式“讲义 → 算法”映射。
- 讲义页“本讲配套动画”现在只展示与主题相关的算法；图解读取后可直接用键盘空格/←/→ 单步。

## 验证

- `pnpm typecheck` 通过。
- **42 个测试文件、1062 个测试全部通过**。
- smoke 验证 `route=knowledge&lecture=ds-prim&theory=1`：页面直接弹出 Prim 图解弹层，显示“已在树里 A、C / 跨割边取最小”，并只关联 Prim/Kruskal 动画。

## 已知限制

- 图解是独立 SVG 分镜，不是代码轨迹；自动滚动按页面整体滚动实现。
- 楼梯超过 60 级仍使用窗口显示。
- 超大算法轨迹超过 6000 步只停止动画录制，完整 stdout 可查。

完整说明：[README](https://github.com/GGMU2006/data-structure-code-visualization#readme) · [使用手册](https://github.com/GGMU2006/data-structure-code-visualization/blob/main/docs/USER-GUIDE.md)

MIT License.
