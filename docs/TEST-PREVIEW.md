# 1.1.01-test 轻量预览

这是本地功能测试方案，不生成安装包、不替换已发布版本。

## 启动

双击项目根目录的：

```text
start-test.cmd
```

或命令行：

```text
node scripts/test-preview.mjs
```

启动后窗口右下角版本显示 `v1.1.01-test`，主题入口在右上角主题按钮或「设置 → 外观主题」。

## 方案说明

- 每次启动先执行 `scripts/build.mjs`，使用当前工作区代码，不打包。
- 不写安装目录、不创建卸载器、不改发布版。
- 使用隔离配置目录：`%TEMP%\codeverse-test-preview`。
- 需要模拟另一个版本标签时：

```text
set CODEVERSE_TEST_LABEL=1.1.01-test
start-test.cmd
```

## 与正式发布区别

正式发布仍使用：

```text
pnpm dist
```

生成安装版 `CodeVerse-Setup-x.y.z.exe` 与便携版 `CodeVerse-x.y.z-portable.exe`。  
本方案只用于本地看功能和回归，不进入 GitHub Release。
