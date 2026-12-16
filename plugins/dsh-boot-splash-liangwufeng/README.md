# 梁武峰开屏动画（DSH 插件市场 bundle）

这是 [bensonalexander/dsh-boot-splash-liangwufeng](https://github.com/bensonalexander/dsh-boot-splash-liangwufeng) 1.0.0 的 DeepSeek Harness 插件市场打包版。

原项目是一个 **Host 侧开屏插件**：在 DSH 启动时向首屏 HTML 注入约 3 秒的开屏动画（人像、逐字标题、光扫、点击/Esc 跳过），应用挂载后自动淡出。本打包版补齐了 DSH bundle 清单（`package.json` 的 `dsh.bundle.patch` 与 `cordis.patch.yml`），因此可以在 DSH 插件市场直接安装，不需要再运行原仓库的手动安装脚本。

- 原作者/原项目：bensonalexander（MIT 代码）
- 人像与开屏画面素材：原项目 **NOTICE** 说明人像为演示素材、不在 MIT 覆盖范围内；本市场条目的打包发布者（cuiyuan605）已确认有权使用该人像素材，发布时保留原 `LICENSE` 与 `NOTICE`。
- 市场打包：cuiyuan605

## 安装

在 DSH 插件市场安装 `dsh-boot-splash-liangwufeng`，然后：

- **桌面版**：完整退出并重启 DSH（开屏注入是 Host 启动时的快照，只刷新页面不够）。
- **Web 版**：刷新页面即可。

如果之前按原仓库的 `tools/install-splash.mjs` 手动安装过，请先运行它的卸载脚本（或移除 profile 里那条 `boot-splash` 插入），避免同一开屏被注入两次。

## 内容

- `index.js`：原插件入口，注册 `portrait.webp` 的静态路由，并订阅 `webserver/index-inject`。
- `splash.css` / `splash.html` / `splash.js`：开屏样式、DOM 与撤场逻辑。
- `portrait.webp`：开屏人像（授权说明见 `NOTICE`）。
- `icon.png`：插件市场图标，由 `portrait.webp` 裁切而来；同样受原人像素材说明约束。
- `LICENSE`、`NOTICE`、`ORIGINAL-README.md`、`ORIGINAL-README.zh.md`：原项目的许可、人像说明与说明文档，原样保留。

## 许可

代码遵循原项目 MIT 许可，见 [LICENSE](./LICENSE)。人像素材（`portrait.webp`、`icon.png` 以及原说明中列出的人像衍生文件）不在 MIT 许可内，使用与再分发条件见 [NOTICE](./NOTICE)。
