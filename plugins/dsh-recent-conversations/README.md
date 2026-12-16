# dsh-recent-conversations · 最近对话

在 DSH 左侧边栏的「工作区」上方加一个「最近」列表：

- 列出最近操作的 **5 个对话**（按最后活动时间倒序，排除空白会话、归档会话和子代理/侧边会话）；
- 列表下方有「**加载更多**」按钮，每点一次再多显示 5 个；
- 「最近」标题右侧有「**收起 / 展开**」按钮，收起后只保留标题行；再次展开时列表重置回最近 5 条（需要更多再点「加载更多」）；收起状态记在 `localStorage`；
- 点击条目直接打开对应对话；当前打开的对话会高亮；
- 跟随主题配色，侧栏收起时自动隐藏。

## 安装

在 DSH 的插件市场里安装 `dsh-recent-conversations` 后启用，然后刷新一次窗口（Ctrl+R）。

本机开发时也可以用 `link:` 指向 `C:\Users\11680\Desktop\dhs\recent-sessions` 安装。

## 实现说明

DSH 的侧栏 slot 没有提供「工作区上方」的独立插入点，因此客户端插件：

1. 注册到 `shell.overlay` 以拿到标准的 `useSessions` / `useWorkspaces` hook；
2. 通过 React portal 把「最近」列表渲染进侧栏中 `[data-slot="sidebar.workspaces"]` 前面的容器；
3. 监听会话列表变化实时更新。

因此它依赖 DSH 侧栏的 DOM 结构（slot wrapper 和 `data-sidebar-scrollport` 标记）。如果未来 DSH 大幅改动侧栏 DOM，可能需要更新插件。

## 许可

MIT，见 [LICENSE](LICENSE)。
