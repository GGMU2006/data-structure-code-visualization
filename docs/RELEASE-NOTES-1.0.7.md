# 星码 CodeVerse v1.0.7

C++ string / vector 动画支持版。

## 下载

| 版本 | 文件 | 说明 |
|---|---|---|
| 安装版 | `CodeVerse-Setup-1.0.7.exe` | 安装到本机，开始菜单启动，可卸载 |
| 便携版 | `CodeVerse-1.0.7-portable.exe` | 放到有写权限的目录，双击启动 |

系统要求：Windows 10/11 64 位，4 GB 内存以上。安装包未购买代码签名证书，SmartScreen 提示时选择「更多信息 → 仍要运行」。

## 新增

### C++ string / vector 动画适配

对常见教学代码先做语义等价的降级，再生成逐行动画：

- `string`：`substr`、`size/length`、`empty`、`+`、`==`、`<`、`swap`、字符下标；
- `vector<int>` / `vector<long long>` / `vector<double>`：声明、`push_back`、`pop_back`、`size`、`empty`、`back`、`clear`、`resize`、`sort`、`reverse`、范围 for；
- 递归字符串函数（例如 `normalize`）可以生成函数调用/返回轨迹；
- 数值 vector 的排序、中位数、累加可以生成数组变化轨迹。

### 解释器补齐

- `abs` 保留 64 位整数语义；
- 新增 `__cv_substr` / `__cv_concat`；
- 新增数组 `sort` / `reverse` builtin；
- 多流语句（一行 `if (...) cout << ...; else cout << ...;`）也能转换。

## 仍然不支持

- `vector<string>`、`class`、`template` 仍走真实 g++，只输出运行结果；
- 复杂 STL 容器（map/set/queue/stack 等）不生成动画；
- 代码动画失败时会显示“暂时无法生成动画”和 C++ 教学子集条件。

## 验证

- `pnpm typecheck` 通过。
- **48 个测试文件、1079 个测试全部通过**。
- 新增测试：
  - 递归 string 的 `substr + concat + compare`，样例输出 `Yes/No`；
  - `vector<long long> + sort + 范围 for`，样例输出 `8061322837`；
  - 代码动画覆盖率审计：76 道有参考代码的题中 41 道可生成轨迹。

## 已知限制

- 字符串/向量适配是源码级降级，不是完整 STL 实现；极端写法（迭代器、复杂容器、模板）仍需真实编译。
- 代码动画使用参考代码 + 第一个样例；样例格式差异可能导致失败，失败时会提示。

完整说明：[README](https://github.com/GGMU2006/data-structure-code-visualization#readme) · [使用手册](https://github.com/GGMU2006/data-structure-code-visualization/blob/main/docs/USER-GUIDE.md)

MIT License.
