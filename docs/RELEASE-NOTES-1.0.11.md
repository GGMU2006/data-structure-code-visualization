# 星码 CodeVerse v1.0.11

STL 动画卡死修复与题库动画稳定性版。

## 下载

| 版本 | 文件 | 说明 |
|---|---|---|
| 安装版 | `CodeVerse-Setup-1.0.11.exe` | 安装到本机，开始菜单启动，可卸载 |
| 便携版 | `CodeVerse-1.0.11-portable.exe` | 放到有写权限的目录，双击启动 |

系统要求：Windows 10/11 64 位，4 GB 内存以上。安装包未购买代码签名证书，SmartScreen 提示时选择「更多信息 → 仍要运行」。

## 修复

### 1. STL 动画卡死

原因不是代码死循环，而是降级后的固定数组太大：

- `map`/`set<string>` 生成 100 万字符数组；
- 每一步都把整块数组通过 IPC 传给 UI；
- 轨迹达到约 165MB，界面卡在“正在执行并录制轨迹”。

已调整为可交互容量：

| 结构 | 容量 |
|---|---|
| `vector<int>` / `list` / `stack` / `queue` / `set` | 256 项 |
| `map` / `map<string,int>` | 128 项 |
| `set<string>` / `vector<string>` | 128 个字符串 |
| 单个字符串 | 64 字节 |

修复后：

- map 轨迹约 **1.2MB**；
- set<string>/list 轨迹约 **1.3MB**；
- vector<string> 轨迹约 **4.9MB**；
- 不再卡死。

### 2. vector<string> 两个范围 for

之前只转换第一个 `for (string &s : a)`，第二个保留 `string` 导致语法错误；现在两个都转换。

### 3. 轨迹预算回归测试

新增测试锁定：

- map / vector<string> / set<string> 的 JSON 轨迹小于 12MB；
- 防止以后又生成 100MB+ 轨迹。

## 验证

- `pnpm typecheck` 通过。
- **52 个测试文件、1085 个测试全部通过**。
- 你给的 6 段测试代码均已重新验证：
  - map：`3 / 2 1 1 / 0 2`
  - unordered_map：`3 3`
  - set<string> + list：`apple banana cherry / 3 1 / 99 2 4`
  - 最小堆：`1 2 3 4 5`
  - stack + queue：`4 3 2 1 / 1 2 3 4`
  - vector<string>：`39343331`

## 已知限制

- 容量变小是为了动画可交互；超过 128/256 项的输入会数组越界。
- map/list 等仍不是完整 STL；复杂迭代器、自定义比较器、`find/end` 不支持。
- 题库的“本题代码动画”仍以参考代码 + 第一个样例为准，样例不匹配会失败。

完整说明：[README](https://github.com/GGMU2006/data-structure-code-visualization#readme) · [使用手册](https://github.com/GGMU2006/data-structure-code-visualization/blob/main/docs/USER-GUIDE.md)

MIT License.
