# 星码 CodeVerse v1.0.9

课程常用 STL 容器动画支持版。

## 下载

| 版本 | 文件 | 说明 |
|---|---|---|
| 安装版 | `CodeVerse-Setup-1.0.9.exe` | 安装到本机，开始菜单启动，可卸载 |
| 便携版 | `CodeVerse-1.0.9-portable.exe` | 放到有写权限的目录，双击启动 |

系统要求：Windows 10/11 64 位，4 GB 内存以上。安装包未购买代码签名证书，SmartScreen 提示时选择「更多信息 → 仍要运行」。

## 新增

支持课程中常见的 STL 容器，并生成数组/堆/有序表的逐行动画：

- `stack<int>`：`push`、`pop`、`top`、`size`、`empty`；
- `queue<int>`：`push`、`pop`、`front`、`back`、`size`、`empty`；
- `priority_queue<int>`：`push`、`pop`、`top`、`size`、`empty`，使用最大堆；
- `set<int>`：`insert`、`erase`、`count`、`size`、`empty`、范围 for；
- 支持同一段代码里混用 `string`、`vector` 与这些容器。

## 仍然不支持

- `map` / `unordered_map`；
- `class`、`template`、迭代器、复杂自定义比较器；
- 复杂 STL 容器（deque、list、multiset 等）。

这些代码可以走真实 g++ 编译运行，但不会生成逐行动画。

## 验证

- `pnpm typecheck` 通过。
- **50 个测试文件、1081 个测试全部通过**。
- 新增测试：stack / queue / priority_queue / set 混用，输出栈顶、队首、堆顶、去重后的有序集合。
- 代码动画覆盖仍以实际审计为准；不支持时会显示“暂时无法生成动画”和边界条件。

## 已知限制

- 容器使用固定容量数组（10005 个元素），适合课程练习与教学样例；
- `priority_queue` 仅支持最大堆；
- `set` 仅支持数值类型；
- 不是完整 STL 实现，任意生产级 C++ 代码仍应使用真实 g++。

完整说明：[README](https://github.com/GGMU2006/data-structure-code-visualization#readme) · [使用手册](https://github.com/GGMU2006/data-structure-code-visualization/blob/main/docs/USER-GUIDE.md)

MIT License.
