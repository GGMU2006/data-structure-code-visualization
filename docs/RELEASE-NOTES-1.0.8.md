# 星码 CodeVerse v1.0.8

C++ vector<string> 动画支持版。

## 下载

| 版本 | 文件 | 说明 |
|---|---|---|
| 安装版 | `CodeVerse-Setup-1.0.8.exe` | 安装到本机，开始菜单启动，可卸载 |
| 便携版 | `CodeVerse-1.0.8-portable.exe` | 放到有写权限的目录，双击启动 |

系统要求：Windows 10/11 64 位，4 GB 内存以上。安装包未购买代码签名证书，SmartScreen 提示时选择「更多信息 → 仍要运行」。

## 新增

- `vector<string>` 声明、读入、范围 for、字符串拼接比较、按拼接结果排序；
- 你给的“拼接最大整数”代码现在可以生成动画，样例输出 `39343331`；
- 排序使用气泡交换 + `strcpy`，逐行展示字符串数组的交换过程；
- `string` / `vector<int|long long|double>` 的上一版支持继续保留。

## 仍然不支持

- `class`、`template`、`map/set/queue/stack` 等复杂 STL 容器；
- 迭代器、复杂自定义比较器等高级写法；
- 这些代码仍可用真实 g++ 编译运行，但不会生成逐行动画。

## 验证

- `pnpm typecheck` 通过。
- **49 个测试文件、1080 个测试全部通过**。
- 新增测试：`vector<string>` + 自定义拼接比较器排序，输出 `39343331`。
- 代码动画覆盖率：76 道有参考代码的题中 41 道可生成轨迹。

## 已知限制

- `vector<string>` 适配使用固定容量二维字符数组，单个字符串上限 1004 字节；
- 只支持常见教学写法，不保证任意 STL 代码都能动画化；
- 失败时仍显示“暂时无法生成动画”和 C++ 教学子集条件。

完整说明：[README](https://github.com/GGMU2006/data-structure-code-visualization#readme) · [使用手册](https://github.com/GGMU2006/data-structure-code-visualization/blob/main/docs/USER-GUIDE.md)

MIT License.
