# 星码 CodeVerse v1.0.10

课程常用 STL 容器补全版。

## 下载

| 版本 | 文件 | 说明 |
|---|---|---|
| 安装版 | `CodeVerse-Setup-1.0.10.exe` | 安装到本机，开始菜单启动，可卸载 |
| 便携版 | `CodeVerse-1.0.10-portable.exe` | 放到有写权限的目录，双击启动 |

系统要求：Windows 10/11 64 位，4 GB 内存以上。安装包未购买代码签名证书，SmartScreen 提示时选择「更多信息 → 仍要运行」。

## 新增

### map / unordered_map

- `map<string,int>` / `map<int,int>` / `unordered_map` 常用写法；
- `m[key]` 插入并返回可修改的值；
- `count`、`erase`、`size`、`empty`；
- 底层用 key/value 并行数组，`erase` 会同步移动 key 和 value。

### list

- `push_back` / `push_front` / `pop_back` / `pop_front`；
- `front` / `back` / `size` / `empty`；
- 范围 for。

### set<string>

- 字符串有序插入、自动去重；
- `count`、`erase`、`size`；
- 范围 for 输出有序字符串。

### 最小堆

- `priority_queue<int, vector<int>, greater<int>>` 支持；
- push 上浮、pop 下沉按最小堆比较。

## 仍然不支持

- `class`、`template`；
- `map` 的自定义比较器、迭代器、`find/end` 写法；
- `map<string,string>` 等复杂值类型；
- `multiset`、`unordered_set`、`deque` 等未列出的容器。

## 验证

- `pnpm typecheck` 通过。
- **51 个测试文件、1084 个测试全部通过**。
- 新增测试：
  - `map<string,int>` + `unordered_map<int,int>`；
  - `set<string>` 有序输出 + `list` 头插/尾插；
  - 最小堆 `priority_queue`。

## 已知限制

- 容器使用固定容量数组（map/list 约 1000 项，set<string> 约 1000 个字符串）；
- 不是完整 STL 实现；任意生产级 C++ 代码仍应使用真实 g++；
- 代码动画失败时会明确提示，不会假装生成轨迹。

完整说明：[README](https://github.com/GGMU2006/data-structure-code-visualization#readme) · [使用手册](https://github.com/GGMU2006/data-structure-code-visualization/blob/main/docs/USER-GUIDE.md)

MIT License.
