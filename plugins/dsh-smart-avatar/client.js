window.__ModuleLoader__.load({
  id: 'dsh-smart-avatar',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const NS = 'smart-avatar'
    const EN = {
      '我的智能分身': 'My smart avatar',
      '记录工作、学习习惯，按规则推进任务。': 'Keep track of your work, learn your habits, and advance tasks by your rules.',
      '托管模式': 'Managed mode',
      '托管中': 'Managed',
      '仅记录与规划': 'Observe & plan',
      '托管已开启：新任务和排队中的任务会按规则推进。': 'Managed mode is on: new and queued tasks advance under your rules.',
      '托管已关闭：新任务只会保存计划。': 'Managed mode is off: new tasks are saved as plans only.',
      '今日': 'Today',
      '任务': 'Tasks',
      '对话': 'Chat',
      '项目': 'Projects',
      '习惯': 'Habits',
      '审计': 'Audit',
      '设置': 'Settings',
      '加载中…': 'Loading…',
      '重试': 'Retry',
      '刷新失败：': 'Refresh failed: ',
      '关闭托管': 'Turn off',
      '取消': 'Cancel',
      '确认': 'Confirm',
      '今日要做什么？': 'What should we get done today?',
      '比如：今天把登录页的问题修好，先不要推远端…': 'For example: fix the login page today, but do not push remotely yet…',
      '交给分身': 'Send to avatar',
      '已记录': 'Added',
      '个任务。': 'task(s).',
      '分身在对话中回复了。': 'The avatar replied in Chat.',
      '进行中': 'In progress',
      '正在执行': 'Running',
      '待你确认': 'Waiting for you',
      '待确认规则': 'Candidate rules',
      '今日总结': "Today's summary",
      '还没有生成今日总结。': 'No summary generated yet.',
      '生成今日总结': "Generate today's summary",
      '重新生成': 'Regenerate',
      '生成中…': 'Generating…',
      'AI 总结': 'AI summary',
      '统计版': 'Stats only',
      '今日总结已更新。': "Today's summary was updated.",
      '今日任务': "Today's tasks",
      '查看全部': 'View all',
      '还没有任务。直接告诉分身今天要做什么。': 'No tasks yet. Tell the avatar what you want to do today.',
      '需要你确认': 'Needs your confirmation',
      '当前没有等待你确认的审批或问题。': 'There are no approvals or questions waiting for you.',
      '打开会话': 'Open session',
      '批准': 'Allow',
      '拒绝': 'Reject',
      '取消审批': 'Cancelled',
      '未处理': 'Unhandled',
      '审批': 'Approval',
      '问答': 'Question',
      '今日活动': "Today's activity",
      '今天还没有记录到活动。打开一个会话后，分身会自动记录。': 'No activity recorded today yet. Open a session and the avatar will start recording.',
      '项目情况': 'Project overview',
      '今天还没有项目活动。': 'No project activity today.',
      '你': 'You',
      '分身': 'Avatar',
      '提示': 'Notice',
      '系统': 'System',
      '任务派发': 'Task dispatch',
      '会话': 'Session',
      '低风险': 'Low risk',
      '中风险': 'Medium risk',
      '高风险': 'High risk',
      '审批规则': 'Approval rule',
      '沟通习惯': 'Work style',
      '全部项目': 'All projects',
      '待确认': 'Candidate',
      '已启用': 'Enabled',
      '已停用': 'Disabled',
      '已忽略': 'Ignored',
      '确认启用': 'Confirm & enable',
      '启用': 'Enable',
      '停用': 'Disable',
      '忽略': 'Ignore',
      '编辑': 'Edit',
      '删除': 'Delete',
      '保存': 'Save',
      '保存修改': 'Save changes',
      '放弃修改': 'Discard',
      '证据': 'Evidence',
      '适用项目': 'Applies to',
      '可用工具': 'Tools',
      '候选规则要你确认后才会用于托管。': 'Candidate rules only affect managed mode after you confirm them.',
      '从最近行为提炼规则': 'Extract rules from recent work',
      '提炼中…': 'Extracting…',
      '暂时没有提炼出新的规则。': 'No new rules were extracted this time.',
      '还没有足够的样本可供分析。': 'There is not enough sample data to analyze yet.',
      '规则已更新。': 'Rules updated.',
      '最近审批样本': 'Recent approval samples',
      '最近问答样本': 'Recent question samples',
      '暂无样本': 'No samples yet.',
      '审批统计': 'Approvals',
      '问答统计': 'Questions',
      '共': 'Total',
      '次': 'times',
      '允许': 'allowed',
      '待开始': 'Queued',
      '执行中': 'Running',
      '已暂停': 'Paused',
      '已阻塞': 'Blocked',
      '已完成': 'Completed',
      '已取消': 'Cancelled',
      '高优先级': 'High priority',
      '中优先级': 'Medium priority',
      '低优先级': 'Low priority',
      '你交代的': 'You asked',
      '会话待办': 'Session todo',
      'DSH 目标': 'DSH goal',
      '步骤完成后暂停': 'Pause after current step',
      '当前步骤结束后暂停': 'Pause after the current step',
      '暂停': 'Pause',
      '恢复': 'Resume',
      '取消任务': 'Cancel task',
      '删除任务': 'Delete task',
      '编辑任务': 'Edit task',
      '验收标准': 'Acceptance criteria',
      '限制与要求': 'Constraints',
      '子任务': 'Steps',
      '任务说明': 'Task details',
      '查看结果': 'View result',
      '分身备注：': 'Avatar note: ',
      '等待执行': 'Waiting to run',
      '失败': 'Failed',
      '已跳过': 'Skipped',
      '运行中的任务不能修改拆解。': 'Steps of a running task cannot be edited.',
      '每行一个步骤，最多 6 个。': 'One step per line, up to 6 steps.',
      '所属项目': 'Project',
      '任务标题': 'Task title',
      '子任务（每行一个）': 'Steps (one per line)',
      '截止': 'Due',
      '优先级': 'Priority',
      '状态': 'Status',
      '目标': 'Goal',
      '这个任务由 DSH 目标驱动，分身只跟踪，不重复派发。': 'This task is driven by a DSH goal. The avatar tracks it and does not dispatch it again.',
      '这个待办所在的项目还没开启“自动待办托管”，所以不会自动执行。': 'The project of this todo has not enabled auto-todo management, so it will not run automatically.',
      '你在这个会话里发消息，任务会自动暂停。': 'Sending a message in this session will pause the task automatically.',
      '接管会话': 'Take over',
      '打开任务会话': 'Open task session',
      '点击“打开会话”接手；你发消息后任务会自动暂停。': 'Use “Open session” to take over. Sending a message there pauses the task automatically.',
      '删除这个任务？': 'Delete this task?',
      '删除任务会移除它的进度；如果正在执行，会被中止。历史审计记录会保留。': 'Deleting the task removes its progress. If it is running, it will be aborted. The audit log is kept.',
      '取消这个任务？': 'Cancel this task?',
      '取消后，当前步骤会被中止，剩余步骤不会再自动推进。': 'Cancelling aborts the current step and no further steps will advance automatically.',
      '编辑项目名称': 'Edit project name',
      '项目名称': 'Project name',
      '保存名称': 'Save name',
      '合并到': 'Merge into',
      '合并项目': 'Merge project',
      '合并后，原项目的会话、任务和记录会归入目标项目，原项目专属的规则会改为适用于目标项目；目标项目的托管开关不会自动开启。': "After merging, the source project's sessions, tasks, and records move to the target project, and rules scoped to the source will apply to the target instead. The target's managed-todo switch is not turned on automatically.",
      '合并': 'Merge',
      '排除': 'Exclude',
      '恢复显示': 'Restore',
      '排除这个项目？': 'Exclude this project?',
      '排除后会清空本项目已记录的活动、任务与习惯样本，并删除所有从历史提炼的规则（包括全局规则）；内置的低风险默认规则会保留，并停止记录。': "Excluding clears this project's recorded activity, tasks, and habit samples, deletes all rules learned from history (including global ones), keeps the built-in low-risk default rule, and stops recording.",
      '排除项目': 'Exclude',
      '这个项目已排除，相关记录已清空。': 'This project is excluded and its records were cleared.',
      '自动识别自 DSH 工作区，你可以重命名、合并或排除。': 'Auto-detected from DSH workspaces. You can rename, merge, or exclude them.',
      '今日会话': 'Sessions today',
      '最后活动': 'Last active',
      '自动待办也纳入托管': 'Include discovered todos in managed mode',
      '自动待办托管': 'Auto-todo management',
      '关闭': 'Off',
      '开启': 'On',
      '暂无项目': 'No projects yet',
      '没有模型服务时，分身只能记录和手动管理任务。': 'Without a model service, the avatar can only record and manage tasks manually.',
      '模型服务不可用。': 'The model service is unavailable.',
      '今日已自动审批': 'Auto approvals today',
      '今日审批': 'Approvals today',
      '进行中任务': 'Active tasks',
      '提问与回答样本': 'Question samples',
      '审批样本': 'Approval samples',
      '分析': 'Analyze',
      '全部': 'All',
      '暂无审批样本。': 'No approval samples yet.',
      '暂无问答样本。': 'No question samples yet.',
      '最近没有审批记录。': 'No approvals yet.',
      '最近没有问题记录。': 'No questions yet.',
      '历史样本': 'History samples',
      '自动审批记录': 'Auto-approval decisions',
      '审计记录': 'Audit log',
      '还没有自动操作记录。': 'No automated actions recorded yet.',
      '自动审批': 'Auto approval',
      '派发': 'Dispatch',
      '任务完成': 'Task completed',
      '任务卡住': 'Task blocked',
      '任务暂停': 'Task paused',
      '创建任务': 'Task created',
      '模式': 'Mode',
      '默认使用 DSH 当前默认模型生成总结、候选规则和任务拆解；相关记录摘要会发送给该模型，并消耗模型配额。': 'The current DSH default model is used for summaries, candidate rules, and task planning. Relevant excerpts are sent to that model and consume model quota.',
      '每日总结时间': 'Daily summary time',
      '时区': 'Time zone',
      '自动生成每日总结': 'Generate the daily summary automatically',
      '数据保留天数': 'Keep data for days',
      '同时推进的任务数上限': 'Max concurrent tasks',
      '每日自动审批上限': 'Daily auto-approval limit',
      '保存设置': 'Save settings',
      '设置已保存。': 'Settings saved.',
      '导出数据': 'Export data',
      '清空数据': 'Clear data',
      '清空所有数据？': 'Clear all data?',
      '这会删除分身在本机保存的全部记录、任务、规则和审计，中止正在执行的自动步骤并关闭托管模式，无法撤销。': "This deletes all of the avatar's locally stored records, tasks, rules, and audit log, aborts running automated steps, and turns managed mode off. It cannot be undone.",
      '确认清空': 'Clear everything',
      '数据保存在本机，默认保留 90 天。': 'Data is stored locally and kept for 90 days by default.',
      '中高风险操作、计划审批和澄清问题永远交给你确认；分身不绕过 DSH 的权限。': 'Medium- and high-risk operations, plan approvals, and clarifying questions always go to you. The avatar does not bypass DSH permissions.',
      '由当前 DSH 默认模型提供：': 'Current DSH default model: ',
      '未配置': 'Not configured',
      '服务可用': 'Service available',
      '暂无能力': 'Unavailable',
      '分身的默认模型': 'Avatar default model',
      '刷新': 'Refresh',
      '没有待处理事项。': 'Nothing is waiting for you.',
      '个会话': 'sessions',
      '项目统计': 'Project stats',
      '最后活动：': 'Last active: ',
      '会话待办已同步': 'Session todos synced',
      '分身已根据你的审批和操作停止自动审批': 'Auto-approval stopped',
      '没有可用的项目。': 'No projects available.',
      '从历史中提炼候选规则。': 'Extract candidate rules from history.',
      '正在加载': 'Loading',
      '错误': 'Error',
      '刷新数据': 'Refresh data',
      '未找到你确认过的规则。': 'No confirmed rules yet.',
      '这个面板不会自动修改系统权限。': 'This panel never changes system permissions.',
      '任务会派发到项目工作区中的会话。': 'Tasks are dispatched to sessions in the project workspace.',
      '分身页面': 'Avatar page',
      '点这里重试': 'Retry',
      '共 {n} 条': 'Total {n}',
      '提问': 'Question',
      '结束': 'Ended',
      '事件': 'Event',
      '关闭提示': 'Dismiss',
      '截止日期': 'Due date',
      '步骤': 'Steps',
      '托管已关闭，重新开启后会自动恢复。': 'Managed mode is off. It will continue automatically when you turn it back on.',
      '未知项目': 'Unknown project',
      '删除这条规则？': 'Delete this rule?',
      '删除后不会再用于托管；已经产生的历史记录会保留。': 'It will no longer be used in managed mode; existing history is kept.',
      '删除规则': 'Delete rule',
      '规则标题': 'Rule title',
      '规则说明': 'Rule description',
      '给分身的指令': 'Instruction for the avatar',
      '可用工具（仅低风险）': 'Available tools (low risk only)',
      '仅低风险审批会生效': 'Only low-risk approvals can be auto-approved',
      '暂无证据。': 'No evidence yet.',
      '暂无': 'None yet',
      '已排除': 'Excluded',
      '个任务': 'tasks',
      '请选择': 'Select one',
      '重命名': 'Rename',
      '合并…': 'Merge…',
      '关闭托管？': 'Turn off managed mode?',
      '已有任务正在执行。关掉托管会中止当前自动步骤并暂停这些任务。': 'Some tasks are running. Turning managed mode off aborts the current automated steps and pauses those tasks.',
      '已添加': 'Added',
      '条候选规则。': 'candidate rules.',
      '无法打开这个会话。': 'Could not open this session.',
      '已开始下载。': 'Download started.',
      '数据已清空。': 'Data cleared.',
      '加载失败': 'Failed to load',
      '条记录': 'records',
      '已结束': 'Ended',
      '暂无已结束任务。': 'No ended tasks yet.',
      '把 A 项目的登录问题修好，先不要推远端': 'Fix the login issue in project A, but do not push remotely yet',
      '今天还有哪些任务没做完？': 'Which tasks are still unfinished today?',
      '今天做了些什么？': 'What did I do today?',
      '还需要你补充：': 'Still needs your input:',
      '你的补充：': 'Your follow-up:',
      '告诉分身今天要完成什么。': 'Tell the avatar what to get done today.',
      '它会把任务拆成步骤，并在开启托管后派发到对应项目的会话。你也可以问它今天的进展。': "It breaks tasks into steps and dispatches them to project sessions when managed mode is on. You can also ask about today's progress.",
      '分身正在思考…': 'The avatar is thinking…',
      '描述任务，或问分身今天有什么进展…': "Describe a task, or ask the avatar about today's progress…",
      '发送中…': 'Sending…',
      '发送': 'Send',
      '按 Enter 发送，Shift+Enter 换行。对话保存在本机。': 'Press Enter to send, Shift+Enter for a new line. This chat is stored locally.',
      '项目按 DSH 工作区自动识别；每个项目可以独立决定是否把已有待办纳入自动托管。': 'Projects are auto-detected from DSH workspaces. Each project can independently opt its existing todos into managed mode.',
      '只自动推进勾选项目里的已有待办和目标；你亲自交代的任务不受这个开关限制。敏感项目可以排除，排除后相关记录会清空。': 'Only existing todos and goals in opted-in projects are auto-advanced automatically; tasks you assign yourself are not limited by this switch. Sensitive projects can be excluded, which clears their records.',
      '习惯规则': 'Habit rules',
      '条': 'items',
      '还没有候选规则。': 'No candidate rules yet.',
      '最近样本': 'Recent samples',
      '回复样本': 'Reply samples',
      '最近回复样本': 'Recent reply samples',
      '未归属项目': 'No project',
      '显示已忽略': 'Show ignored',
      '隐藏已忽略': 'Hide ignored',
      '没有待处理规则。': 'No rules to review.',
      '先在 DSH 中打开一个项目，分身才能把任务派发到对应会话。': 'Open a project in DSH first so the avatar can dispatch tasks to its sessions.',
      '未记录答案': 'No answer recorded',
      '只记录分身自动做过的操作，以及任务状态变化。': 'Records only automatic actions and task state changes.',
      '分身的运行方式与数据保留。': 'How the avatar runs and how long data is kept.',
      '按此时区每天生成今日总结；如果 DSH 当时没运行，下次启动后会补生成。': "Generates today's summary daily in this time zone; if DSH was not running then, it catches up at the next start.",
      '必须是 IANA 时区名，例如 Australia/Perth。': 'Must be an IANA time zone name, for example Australia/Perth.',
      '到达每日总结时间后自动运行': 'Run automatically when the daily summary time arrives',
      '7 到 365 天。': '7 to 365 days.',
      '同一个项目一次只推进一个任务；这里是全局上限。': 'One task per project at a time; this is the global limit.',
      '超过这个数量后，审批会交还给你。': 'After this limit, approvals are handed back to you.',
      '数据': 'Data',
      '说明': 'Notes',
      '模型服务': 'Model service',
      '只有当 DSH 正在运行时，分身的记录、总结与托管才会工作。': 'Recording, summaries, and managed mode only work while DSH is running.',
      '上次提炼规则失败：': 'Last rule extraction failed: ',
      '开启托管并启动排队任务？': 'Turn on managed mode and start queued tasks?',
      '开启后将开始执行': 'Turning it on will start',
      '个排队任务；低风险步骤会派发到项目会话，中高风险审批仍会停下来问你。': 'queued tasks. Low-risk steps are dispatched to project sessions; medium- and high-risk approvals still stop and ask you.',
      '开启托管': 'Turn on managed mode',
      '审批规则只在托管开启、分身推进中的任务会话、参数可识别的低风险请求上生效；计划审批、澄清问题、子代理会话、规则未覆盖或超出每日上限时都会交还给你。': 'Approval rules apply only while managed mode is on, to a task session the avatar is advancing, for a low-risk request whose arguments can be identified. Plan approvals, clarifying questions, subagent sessions, uncovered rules, and requests beyond the daily limit all go back to you.',
    }

    const ZH = Object.fromEntries(Object.keys(EN).map((key) => [key, key]))

    const CSS = `
.sa-root{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:14px;line-height:1.55}
.sa-header{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:17px 24px 14px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex:none}
.sa-brand{display:flex;align-items:center;gap:12px;min-width:0}
.sa-logo{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%, transparent);color:var(--dsw-alias-brand-primary);flex:none}
.sa-brand-text{min-width:0}
.sa-title{margin:0;font-size:18px;font-weight:650;letter-spacing:-.01em}
.sa-subtitle{margin:2px 0 0;overflow:hidden;color:var(--dsw-alias-label-secondary);font-size:12.5px;text-overflow:ellipsis;white-space:nowrap}
.sa-mode{display:flex;align-items:center;gap:9px;flex:none}
.sa-mode-label{color:var(--dsw-alias-label-secondary);font-size:12.5px}
.sa-mode-dot{width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-state-idle-primary);flex:none}
.sa-mode-dot.on{background:var(--dsw-alias-state-success-primary)}
.sa-switch{position:relative;width:42px;height:24px;padding:2px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-2);cursor:pointer;flex:none}
.sa-switch:hover{border-color:var(--dsw-alias-label-secondary)}
.sa-switch.on{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-brand-primary)}
.sa-switch-dot{display:block;width:18px;height:18px;border-radius:50%;background:var(--dsw-alias-bg-base);transition:transform .16s ease}
.sa-switch.on .sa-switch-dot{transform:translateX(18px)}
.sa-switch:disabled{opacity:.55;cursor:default}
.sa-tabs{display:flex;gap:2px;overflow-x:auto;padding:0 18px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex:none}
.sa-tab{display:inline-flex;align-items:center;gap:6px;padding:10px 12px 9px;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;white-space:nowrap;cursor:pointer}
.sa-tab:hover{color:var(--dsw-alias-label-primary)}
.sa-tab.active{border-bottom-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary);font-weight:600}
.sa-tab-count{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11px}
.sa-body{flex:1;min-height:0;overflow:auto;padding:20px 24px 34px}
.sa-page{display:flex;flex-direction:column;gap:16px;max-width:1180px;margin:0 auto}
.sa-stack{display:flex;flex-direction:column;gap:14px;min-width:0}
.sa-grid-two{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(280px,.9fr);gap:16px;align-items:start}
.sa-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
.sa-stat-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.sa-stat{padding:14px 15px;border:1px solid var(--dsw-alias-border-l1);border-radius:13px;background:var(--dsw-alias-bg-layer-1)}
.sa-stat-value{margin:2px 0 0;font-size:24px;font-weight:680;line-height:1.15;letter-spacing:-.02em}
.sa-stat-label{color:var(--dsw-alias-label-secondary);font-size:12px}
.sa-stat-hint{margin-top:5px;color:var(--dsw-alias-label-secondary);font-size:11.5px}
.sa-card{padding:16px;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1);min-width:0}
.sa-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px}
.sa-card-title{margin:0;font-size:14px;font-weight:650}
.sa-card-sub{margin:3px 0 0;color:var(--dsw-alias-label-secondary);font-size:12px}
.sa-row{display:flex;align-items:center;gap:8px}
.sa-row-wrap{flex-wrap:wrap}
.sa-badge{display:inline-flex;align-items:center;gap:4px;max-width:100%;padding:2px 8px;border:1px solid transparent;border-radius:999px;font-size:11.5px;line-height:1.5;white-space:nowrap}
.sa-badge.idle{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2)}
.sa-badge.info{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%, transparent)}
.sa-badge.success{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 11%, transparent)}
.sa-badge.warn{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%, transparent)}
.sa-badge.error{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%, transparent)}
.sa-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:6px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:1.35;cursor:pointer;white-space:nowrap}
.sa-btn:hover{border-color:var(--dsw-alias-border-l2)}
.sa-btn.primary{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 45%, var(--dsw-alias-border-l1));color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%, transparent)}
.sa-btn.danger{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l1));color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%, transparent)}
.sa-btn.ghost{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary);padding:5px 7px}
.sa-btn.ghost:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l1)}
.sa-btn.small{padding:4px 8px;font-size:12px}
.sa-btn:disabled{opacity:.55;cursor:default}
.sa-root button:focus-visible{outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 65%, transparent);outline-offset:2px}
.sa-banner{position:sticky;top:8px;z-index:10;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;max-width:1180px;margin:0 auto 14px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 6px 20px color-mix(in srgb,var(--dsw-alias-label-primary) 10%, transparent);font-size:12.5px;overflow-wrap:anywhere}
.sa-banner.ok{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 32%, var(--dsw-alias-border-l1))}
.sa-banner.error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 36%, var(--dsw-alias-border-l1));color:var(--dsw-alias-state-error-primary)}
.sa-field{display:flex;flex-direction:column;gap:5px}
.sa-field label{font-size:12.5px;font-weight:600}
.sa-hint{overflow-wrap:anywhere;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.45}
.sa-input,.sa-textarea,.sa-select{box-sizing:border-box;width:100%;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);padding:8px 10px;font:inherit;font-size:13px}
.sa-input:focus,.sa-textarea:focus,.sa-select:focus{outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 55%, transparent);outline-offset:1px;border-color:var(--dsw-alias-brand-primary)}
.sa-textarea{resize:vertical;min-height:66px}
.sa-input:disabled,.sa-textarea:disabled,.sa-select:disabled{opacity:.6}
.sa-check{display:flex;align-items:center;gap:8px;font-size:13px}
.sa-check input{accent-color:var(--dsw-alias-brand-primary)}
.sa-empty{padding:20px 14px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:1.65;text-align:center}
.sa-progress{height:5px;overflow:hidden;border-radius:999px;background:var(--dsw-alias-bg-layer-2)}
.sa-progress-bar{height:100%;border-radius:inherit;background:var(--dsw-alias-brand-primary)}
.sa-summary{color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.75;overflow-wrap:anywhere}
.sa-summary h4{margin:13px 0 4px;font-size:13.5px;font-weight:650}
.sa-summary p{margin:5px 0}
.sa-summary ul,.sa-summary ol{margin:5px 0;padding-left:20px}
.sa-summary blockquote{margin:6px 0;padding:2px 0 2px 10px;border-left:2px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary)}
.sa-summary li{margin:3px 0}
.sa-timeline{display:flex;flex-direction:column;gap:2px}
.sa-timeline-item{display:grid;grid-template-columns:48px 1fr;gap:10px;padding:8px 0;border-bottom:1px solid var(--dsw-alias-border-l1)}
.sa-timeline-item:last-child{border-bottom:0}
.sa-time{color:var(--dsw-alias-label-secondary);font-size:11.5px;font-variant-numeric:tabular-nums}
.sa-timeline-body{min-width:0}
.sa-timeline-text{margin-top:3px;overflow-wrap:anywhere;font-size:12.5px;line-height:1.55}
.sa-timeline-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;color:var(--dsw-alias-label-secondary);font-size:11.5px}
.sa-timeline-session{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sa-quick{display:flex;flex-direction:column;gap:10px}
.sa-quick-row{display:flex;gap:10px;align-items:flex-end}
.sa-quick-row .sa-textarea{flex:1;min-height:44px;max-height:140px}
.sa-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.sa-task{display:flex;flex-direction:column;gap:11px;padding:15px;border:1px solid var(--dsw-alias-border-l1);border-radius:13px;background:var(--dsw-alias-bg-layer-1)}
.sa-task.is-complete{opacity:.78}
.sa-task-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.sa-task-title{margin:0;font-size:14.5px;font-weight:650;line-height:1.45;overflow-wrap:anywhere}
.sa-task-meta{display:flex;align-items:center;flex-wrap:wrap;gap:7px;color:var(--dsw-alias-label-secondary);font-size:12px}
.sa-task-note{padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.5;overflow-wrap:anywhere}
.sa-task-error{color:var(--dsw-alias-state-error-primary)}
.sa-steps{display:flex;flex-direction:column;gap:5px;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l1)}
.sa-step{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.5}
.sa-step-mark{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin-top:1px;border:1px solid var(--dsw-alias-border-l2);border-radius:50%;color:var(--dsw-alias-label-secondary);font-size:11px;flex:none}
.sa-step.running .sa-step-mark{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.sa-step.done .sa-step-mark{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary)}
.sa-step.failed .sa-step-mark{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}
.sa-step-body{min-width:0;flex:1}
.sa-step-title{overflow-wrap:anywhere}
.sa-step-detail{margin-top:1px;color:var(--dsw-alias-label-secondary);font-size:11.5px;overflow-wrap:anywhere}
.sa-details{margin-top:8px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.sa-details summary{cursor:pointer}
.sa-details p{margin:6px 0 0;color:var(--dsw-alias-label-primary);line-height:1.55;overflow-wrap:anywhere}
.sa-chat-page{display:flex;flex-direction:column;gap:12px;width:100%;max-width:1040px;min-height:420px;height:calc(100dvh - 205px);margin:0 auto}
.sa-chat-scroll{display:flex;flex:1;flex-direction:column;gap:14px;min-height:0;overflow:auto;padding:18px;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1)}
.sa-chat-row{display:flex;flex-direction:column;gap:4px;max-width:88%}
.sa-chat-row.user{align-self:flex-end;align-items:flex-end}
.sa-chat-row.assistant,.sa-chat-row.notice{align-self:flex-start}
.sa-chat-meta{color:var(--dsw-alias-label-secondary);font-size:11px}
.sa-chat-bubble{padding:10px 13px;border-radius:13px;font-size:13.5px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}
.sa-chat-row.user .sa-chat-bubble{border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 28%, var(--dsw-alias-border-l1));border-bottom-right-radius:4px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%, transparent)}
.sa-chat-row.assistant .sa-chat-bubble{border:1px solid var(--dsw-alias-border-l1);border-bottom-left-radius:4px;background:var(--dsw-alias-bg-base)}
.sa-chat-row.notice .sa-chat-bubble{border-left:2px solid var(--dsw-alias-brand-primary);border-top-left-radius:4px;border-bottom-left-radius:4px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font-size:12.5px}
.sa-chat-chip{display:inline-flex;padding:4px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;cursor:pointer}
.sa-chat-chip:hover{border-color:var(--dsw-alias-border-l2)}
.sa-chat-composer{display:flex;align-items:flex-end;gap:10px;flex:none}
.sa-chat-composer .sa-textarea{flex:1;min-height:50px;max-height:160px}
.sa-chat-empty{display:flex;flex:1;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center}
.sa-chat-empty h3{margin:0;font-size:17px;font-weight:650}
.sa-chat-empty p{margin:0;max-width:530px;color:var(--dsw-alias-label-secondary);line-height:1.7}
.sa-suggestions{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:4px}
.sa-suggestion{padding:7px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;cursor:pointer}
.sa-suggestion:hover{border-color:var(--dsw-alias-border-l2)}
.sa-chat-pending{padding:10px 12px;border:1px dashed var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;overflow-wrap:anywhere}
.sa-chat-pending b{color:var(--dsw-alias-label-primary)}
.sa-projects{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.sa-project{display:flex;flex-direction:column;gap:11px;padding:15px;border:1px solid var(--dsw-alias-border-l1);border-radius:13px;background:var(--dsw-alias-bg-layer-1)}
.sa-project.excluded{opacity:.75}
.sa-project-name{margin:0;font-size:14.5px;font-weight:650;overflow-wrap:anywhere}
.sa-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px}
.sa-project-path{overflow-wrap:anywhere;color:var(--dsw-alias-label-secondary)}
.sa-project-stats{display:flex;flex-wrap:wrap;gap:6px 12px;color:var(--dsw-alias-label-secondary);font-size:12px}
.sa-rule{display:flex;flex-direction:column;gap:10px;padding:15px;border:1px solid var(--dsw-alias-border-l1);border-radius:13px;background:var(--dsw-alias-bg-layer-1)}
.sa-rule-title{margin:0;font-size:14px;font-weight:650;overflow-wrap:anywhere}
.sa-rule-desc{margin:4px 0 0;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:1.55;overflow-wrap:anywhere}
.sa-rule-instruction{padding:8px 10px;border-left:2px solid var(--dsw-alias-brand-primary);border-radius:0 7px 7px 0;background:var(--dsw-alias-bg-base);font-size:12.5px;line-height:1.6;overflow-wrap:anywhere}
.sa-evidence{margin:0;padding-left:18px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6}
.sa-evidence li{margin:2px 0;overflow-wrap:anywhere}
.sa-chips{display:flex;flex-wrap:wrap;gap:5px}
.sa-chip{display:inline-flex;padding:2px 7px;border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11.5px}
.sa-list-row{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--dsw-alias-border-l1)}
.sa-list-row:last-child{border-bottom:0}
.sa-list-main{min-width:0;flex:1}
.sa-list-title{font-size:12.5px;font-weight:600;overflow-wrap:anywhere}
.sa-list-sub{margin-top:2px;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.5;overflow-wrap:anywhere}
.sa-list-value{color:var(--dsw-alias-label-secondary);font-size:12px;white-space:nowrap}
.sa-settings-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 16px}
.sa-settings-full{grid-column:1 / -1}
.sa-check-line{display:flex;align-items:center;gap:8px;padding-top:4px}
.sa-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.sa-toast-close{border:0;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;padding:2px 4px}
.sa-modal-backdrop{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:18px;background:color-mix(in srgb,var(--dsw-alias-bg-base) 66%, transparent);backdrop-filter:blur(2px)}
.sa-modal{width:min(470px,100%);padding:18px;border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 18px 48px color-mix(in srgb,var(--dsw-alias-label-primary) 16%, transparent)}
.sa-modal-title{margin:0 0 8px;font-size:16px;font-weight:650}
.sa-modal-body{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.65}
.sa-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:18px}
.sa-spinner{display:inline-block;width:16px;height:16px;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-brand-primary);border-radius:50%;animation:sa-spin .8s linear infinite}
@keyframes sa-spin{to{transform:rotate(360deg)}}
.sa-loading{display:flex;align-items:center;justify-content:center;gap:10px;padding:48px 16px;color:var(--dsw-alias-label-secondary);font-size:13px}
.sa-error-page{max-width:620px;margin:48px auto;padding:20px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%, var(--dsw-alias-border-l1));border-radius:14px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-error-primary);font-size:13px;line-height:1.6}
@media (max-width:900px){
  .sa-header{align-items:flex-start;flex-direction:column;gap:12px;padding:15px 16px 12px}
  .sa-tabs{padding:0 10px}
  .sa-body{padding:16px 14px 28px}
  .sa-grid-two,.sa-projects{grid-template-columns:1fr}
  .sa-pair{grid-template-columns:1fr}
  .sa-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .sa-chat-page{height:calc(100dvh - 240px)}
}
@media (max-width:520px){
  .sa-settings-grid{grid-template-columns:1fr}
  .sa-settings-full{grid-column:auto}
  .sa-quick-row,.sa-chat-composer{align-items:stretch;flex-direction:column}
  .sa-quick-row .sa-btn,.sa-chat-composer .sa-btn{align-self:flex-end}
  .sa-subtitle{white-space:normal}
}
`

    async function callApi(path, init = {}) {
      const body = init.body === undefined || typeof init.body === 'string'
        ? init.body
        : JSON.stringify(init.body)
      const response = await fetch(`/smart-avatar/api${path}`, {
        credentials: 'same-origin',
        ...init,
        ...(body === undefined ? {} : { body }),
        headers: {
          ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
          ...(init.headers || {}),
        },
      })
      let data = null
      try {
        data = await response.json()
      } catch {
        // Use the HTTP status when the body is not JSON.
      }
      if (!response.ok) throw new Error((data && data.message) || `HTTP ${response.status}`)
      return data
    }

    function fmtTime(ts, timeZone) {
      if (!ts) return ''
      try {
        return new Intl.DateTimeFormat('zh-CN', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ts))
      } catch {
        return ''
      }
    }

    function fmtDateTime(ts, timeZone) {
      if (!ts) return ''
      try {
        return new Intl.DateTimeFormat('zh-CN', { timeZone, month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ts))
      } catch {
        return ''
      }
    }

    function fmtNumber(value) {
      const number = Number(value)
      return Number.isFinite(number) ? number.toLocaleString() : '0'
    }

    function safeText(value) {
      return value == null ? '' : String(value)
    }

    function NavIcon({ size = 20 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M12 3.6a6.3 6.3 0 0 0-6.3 6.3v2.2A6.2 6.2 0 0 0 8 17.3v1.2a1 1 0 0 0 1 1h1.2c.5 1.5 1.1 2.2 1.8 2.2s1.3-.7 1.8-2.2H15a1 1 0 0 0 1-1v-1.2a6.2 6.2 0 0 0 2.3-5.2V9.9A6.3 6.3 0 0 0 12 3.6Z' }),
        h('circle', { cx: 9.9, cy: 10.3, r: 0.9, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 14.1, cy: 10.3, r: 0.9, fill: 'currentColor', stroke: 'none' }),
        h('path', { d: 'M10.2 13.1c1.1.8 2.5.8 3.6 0' }),
        h('path', { d: 'm18.5 3.4.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6.6-1.5Z', fill: 'currentColor', stroke: 'none' }),
      )
    }

    const TASK_STATUS = {
      planned: ['待开始', 'idle'],
      running: ['执行中', 'info'],
      paused: ['已暂停', 'warn'],
      blocked: ['已阻塞', 'error'],
      completed: ['已完成', 'success'],
      cancelled: ['已取消', 'idle'],
    }
    const SUBTASK_STATUS = {
      pending: '○',
      running: '◉',
      done: '✓',
      failed: '✕',
      skipped: '–',
    }
    const RULE_STATUS = {
      candidate: ['待确认', 'warn'],
      enabled: ['已启用', 'success'],
      disabled: ['已停用', 'idle'],
      rejected: ['已忽略', 'idle'],
    }
    const RISK_LEVEL = {
      low: ['低风险', 'success'],
      medium: ['中风险', 'warn'],
      high: ['高风险', 'error'],
    }
    const OUTCOME = {
      'allowed-once': '允许',
      rejected: '拒绝',
      cancelled: '取消审批',
      unavailable: '未处理',
    }
    const SAFE_TOOLS = ['read', 'glob', 'grep', 'write', 'edit', 'pwsh', 'bash', 'read_file', 'write_file', 'edit_file']

    function Badge({ tone = 'idle', children }) {
      return h('span', { className: `sa-badge ${tone}` }, children)
    }

    function Btn({ children, onClick, kind = '', small = false, disabled = false, title, autoFocus = false }) {
      return h(
        'button',
        {
          type: 'button',
          className: `sa-btn${kind ? ` ${kind}` : ''}${small ? ' small' : ''}`,
          onClick,
          disabled,
          title,
          autoFocus,
        },
        children,
      )
    }

    function Switch({ checked, onChange, disabled = false, label }) {
      return h(
        'button',
        {
          type: 'button',
          role: 'switch',
          'aria-checked': checked,
          'aria-label': label,
          title: label,
          className: `sa-switch${checked ? ' on' : ''}`,
          disabled,
          onClick: () => onChange(!checked),
        },
        h('span', { className: 'sa-switch-dot' }),
      )
    }

    function Stat({ label, value, hint }) {
      return h(
        'div',
        { className: 'sa-stat' },
        h('div', { className: 'sa-stat-label' }, label),
        h('div', { className: 'sa-stat-value' }, value),
        hint ? h('div', { className: 'sa-stat-hint' }, hint) : null,
      )
    }

    function Progress({ value, total }) {
      const percent = total > 0 ? Math.min(100, Math.max(0, Math.round((value / total) * 100))) : 0
      return h('div', { className: 'sa-progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total || 0, 'aria-valuenow': value || 0 }, h('div', { className: 'sa-progress-bar', style: { width: `${percent}%` } }))
    }

    function RichText({ text }) {
      const lines = safeText(text).split(/\r?\n/)
      const nodes = []
      let list = null
      let key = 0
      const inline = (value) => safeText(value).split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
        h(
          React.Fragment,
          { key: index },
          part.startsWith('**') && part.endsWith('**') ? h('strong', null, part.slice(2, -2)) : part,
        ),
      )
      const flush = () => {
        if (list) {
          nodes.push(h(list.tag, { key: key++ }, list.items))
          list = null
        }
      }
      for (const line of lines) {
        if (/^#{2,4}\s+/.test(line)) {
          flush()
          nodes.push(h('h4', { key: key++ }, inline(line.replace(/^#{2,4}\s+/, ''))))
        } else if (/^\s*[-*]\s+/.test(line)) {
          if (list && list.tag !== 'ul') flush()
          list = list || { tag: 'ul', items: [] }
          list.items.push(h('li', { key: key++ }, inline(line.replace(/^\s*[-*]\s+/, ''))))
        } else if (/^\s*\d+[.)]\s+/.test(line)) {
          if (list && list.tag !== 'ol') flush()
          list = list || { tag: 'ol', items: [] }
          list.items.push(h('li', { key: key++ }, inline(line.replace(/^\s*\d+[.)]\s+/, ''))))
        } else if (/^>\s?/.test(line)) {
          flush()
          nodes.push(h('blockquote', { key: key++, className: 'sa-quote' }, inline(line.replace(/^>\s?/, ''))))
        } else if (line.trim() === '') {
          flush()
        } else {
          flush()
          nodes.push(h('p', { key: key++ }, inline(line)))
        }
      }
      flush()
      return h('div', { className: 'sa-summary' }, nodes.length > 0 ? nodes : h('p', null, ''))
    }

    function Toast({ notice, t, onClose }) {
      if (!notice) return null
      return h(
        'div',
        { className: `sa-banner ${notice.kind}`, role: notice.kind === 'error' ? 'alert' : 'status' },
        h('span', null, notice.text),
        h('button', { type: 'button', className: 'sa-toast-close', 'aria-label': t('关闭提示'), onClick: onClose }, '×'),
      )
    }

    function ConfirmDialog({ dialog, t, onCancel, onConfirm }) {
      const modalRef = useRef(null)
      useEffect(() => {
        if (!dialog) return undefined
        const onKey = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            onCancel()
            return
          }
          if (event.key !== 'Tab') return
          const root = modalRef.current
          if (!root) return
          const focusable = Array.from(root.querySelectorAll(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          )).filter((node) => node.offsetParent !== null)
          if (focusable.length === 0) return
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [dialog, onCancel])
      if (!dialog) return null
      return h(
        'div',
        { className: 'sa-modal-backdrop', role: 'presentation', onMouseDown: (event) => { if (event.target === event.currentTarget) onCancel() } },
        h(
          'div',
          { ref: modalRef, className: 'sa-modal', role: 'dialog', 'aria-modal': true, 'aria-labelledby': 'sa-confirm-title', 'aria-describedby': 'sa-confirm-body' },
          h('h3', { id: 'sa-confirm-title', className: 'sa-modal-title' }, dialog.title),
          h('p', { id: 'sa-confirm-body', className: 'sa-modal-body' }, dialog.body),
          h(
            'div',
            { className: 'sa-modal-actions' },
            h(Btn, { onClick: onCancel, autoFocus: dialog.danger === true }, t('取消')),
            h(Btn, { kind: dialog.danger ? 'danger' : 'primary', onClick: onConfirm, title: dialog.confirmLabel, autoFocus: dialog.danger !== true }, dialog.confirmLabel || t('确认')),
          ),
        ),
      )
    }

    class PanelErrorBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }
      static getDerivedStateFromError(error) {
        return { error }
      }
      render() {
        if (this.state.error) {
          return h(
            'div',
            { className: 'sa-root' },
            h('style', null, CSS),
            h(
              'div',
              { className: 'sa-error-page' },
              h('strong', null, '我的智能分身遇到错误'),
              h('p', null, safeText(this.state.error?.message || this.state.error)),
              h('button', { type: 'button', className: 'sa-btn primary', onClick: () => this.setState({ error: null }) }, '重试'),
            ),
          )
        }
        return this.props.children
      }
    }

    function statusInfo(task, t) {
      const found = TASK_STATUS[task.status] || ['待开始', 'idle']
      return { label: t(found[0]), tone: found[1] }
    }

    function priorityLabel(value, t) {
      if (value === 'high') return t('高优先级')
      if (value === 'low') return t('低优先级')
      return t('中优先级')
    }

    function sourceLabel(source, t) {
      if (source === 'session-todo') return t('会话待办')
      if (source === 'goal') return t('DSH 目标')
      return t('你交代的')
    }

    function countQueuedTasks(data) {
      if (!data) return 0
      const projects = new Map(data.projects.map((project) => [project.id, project]))
      return data.tasks.filter((task) => {
        if (task.source === 'goal' || task.control === 'dsh-goal') return false
        const queued = task.status === 'planned' || (task.status === 'paused' && task.pauseReason === 'managed')
        if (!queued) return false
        const project = projects.get(task.projectId)
        if (!project || project.excluded) return false
        if (task.autoDiscovered && !project.managed) return false
        return true
      }).length
    }

    function QuickAsk({ t, value, onChange, onSend, disabled, managed }) {
      const send = () => {
        if (!disabled && value.trim()) onSend(value)
      }
      return h(
        'div',
        { className: 'sa-card sa-quick' },
        h(
          'div',
          { className: 'sa-card-head', style: { marginBottom: 0 } },
          h(
            'div',
            null,
            h('h3', { className: 'sa-card-title' }, t('今日要做什么？')),
            h('p', { className: 'sa-card-sub' }, managed ? t('托管已开启：新任务和排队中的任务会按规则推进。') : t('托管已关闭：新任务只会保存计划。')),
          ),
        ),
        h(
          'div',
          { className: 'sa-quick-row' },
          h('textarea', {
            className: 'sa-textarea',
            rows: 2,
            value,
            'aria-label': t('今日要做什么？'),
            placeholder: t('比如：今天把登录页的问题修好，先不要推远端…'),
            disabled,
            onChange: (event) => onChange(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) {
                event.preventDefault()
                send()
              }
            },
          }),
          h(Btn, { kind: 'primary', onClick: send, disabled: disabled || !value.trim() }, t('交给分身')),
        ),
      )
    }

    function TaskCard({ task, t, timezone, busy, data, run, askConfirm, openSession }) {
      const [editing, setEditing] = useState(false)
      const [form, setForm] = useState(null)
      const subtasks = Array.isArray(task.subtasks) ? task.subtasks : []
      const done = subtasks.filter((item) => item.status === 'done').length
      const status = statusInfo(task, t)
      const isGoal = task.source === 'goal' || task.control === 'dsh-goal'
      const project = data.projects.find((item) => item.id === task.projectId)
      const managedProject = project && project.managed
      const canEdit = !isGoal && ['planned', 'running', 'paused', 'blocked'].includes(task.status)
      const showUnmanagedHint = task.source === 'session-todo' && task.autoDiscovered && !managedProject
      const running = task.status === 'running'
      const pausedAfterStep = task.paused && task.status === 'running'
      const startEdit = () => {
        setForm({
          title: task.title || '',
          projectId: task.projectId,
          priority: task.priority || 'medium',
          due: task.due || '',
          acceptance: task.acceptance || '',
          constraints: task.constraints || '',
          subtasks: subtasks.map((item) => item.title).join('\n'),
        })
        setEditing(true)
      }
      const saveEdit = async () => {
        if (!form) return
        const patch = {
          title: form.title,
          projectId: form.projectId,
          priority: form.priority,
          due: form.due,
          acceptance: form.acceptance,
          constraints: form.constraints,
        }
        if (!running) {
          patch.subtasks = form.subtasks.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
        }
        try {
          await run('/task', { id: task.id, action: 'update', patch }, 'task')
          setEditing(false)
          setForm(null)
        } catch {
          // The banner reports the error; the form stays open.
        }
      }
      const act = (action) => run('/task', { id: task.id, action }, 'task').catch(() => {})
      const confirmAction = (title, body, confirmLabel, action) => {
        askConfirm({ title, body, confirmLabel, danger: true, action: () => run('/task', { id: task.id, action }, 'task') })
      }
      const editForm = editing && form
        ? h(
            'div',
            { className: 'sa-stack', style: { gap: 10 } },
            h(
              'div',
              { className: 'sa-field' },
              h('label', null, t('任务标题')),
              h('input', { className: 'sa-input', 'aria-label': t('任务标题'), value: form.title, onChange: (event) => setForm({ ...form, title: event.target.value }) }),
            ),
            h(
              'div',
              { className: 'sa-pair' },
              h(
                'div',
                { className: 'sa-field' },
                h('label', null, t('所属项目')),
                h(
                  'select',
                  {
                    className: 'sa-select',
                    'aria-label': t('所属项目'),
                    value: form.projectId,
                    disabled: running,
                    onChange: (event) => setForm({ ...form, projectId: event.target.value }),
                  },
                  data.projects.filter((item) => !item.excluded).map((item) => h('option', { key: item.id, value: item.id }, item.name)),
                ),
              ),
              h(
                'div',
                { className: 'sa-field' },
                h('label', null, t('优先级')),
                h(
                  'select',
                  { className: 'sa-select', 'aria-label': t('优先级'), value: form.priority, onChange: (event) => setForm({ ...form, priority: event.target.value }) },
                  h('option', { value: 'high' }, t('高优先级')),
                  h('option', { value: 'medium' }, t('中优先级')),
                  h('option', { value: 'low' }, t('低优先级')),
                ),
              ),
            ),
            h(
              'div',
              { className: 'sa-field' },
              h('label', null, t('截止日期')),
              h('input', { className: 'sa-input', 'aria-label': t('截止日期'), type: 'date', value: form.due, onChange: (event) => setForm({ ...form, due: event.target.value }) }),
            ),
            h(
              'div',
              { className: 'sa-field' },
              h('label', null, t('验收标准')),
              h('textarea', { className: 'sa-textarea', 'aria-label': t('验收标准'), rows: 2, value: form.acceptance, onChange: (event) => setForm({ ...form, acceptance: event.target.value }) }),
            ),
            h(
              'div',
              { className: 'sa-field' },
              h('label', null, t('限制与要求')),
              h('textarea', { className: 'sa-textarea', 'aria-label': t('限制与要求'), rows: 2, value: form.constraints, onChange: (event) => setForm({ ...form, constraints: event.target.value }) }),
            ),
            h(
              'div',
              { className: 'sa-field' },
              h('label', null, t('子任务（每行一个）')),
              h('textarea', {
                className: 'sa-textarea',
                'aria-label': t('子任务（每行一个）'),
                rows: Math.max(3, Math.min(8, subtasks.length + 1)),
                value: form.subtasks,
                disabled: running,
                placeholder: t('每行一个步骤，最多 6 个。'),
                onChange: (event) => setForm({ ...form, subtasks: event.target.value }),
              }),
              running ? h('div', { className: 'sa-hint' }, t('运行中的任务不能修改拆解。')) : h('div', { className: 'sa-hint' }, t('每行一个步骤，最多 6 个。')),
            ),
            h(
              'div',
              { className: 'sa-actions' },
              h(Btn, { kind: 'primary', onClick: saveEdit, disabled: busy || !form.title.trim() }, t('保存修改')),
              h(Btn, { onClick: () => { setEditing(false); setForm(null) }, disabled: busy }, t('放弃修改')),
            ),
          )
        : null

      const actions = []
      if (task.sessionId) {
        actions.push(h(Btn, { key: 'session', small: true, onClick: () => openSession(task.sessionId) }, t('打开会话')))
      }
      if (!editing) {
        if (!isGoal && ['planned', 'running', 'paused', 'blocked'].includes(task.status)) {
          if (task.status === 'planned') actions.push(h(Btn, { key: 'pause', small: true, onClick: () => act('pause'), disabled: busy }, t('暂停')))
          if (task.status === 'paused') actions.push(h(Btn, { key: 'resume', small: true, kind: 'primary', onClick: () => act('resume'), disabled: busy }, t('恢复')))
          if (task.status === 'running') {
            if (task.paused) actions.push(h(Btn, { key: 'resume', small: true, kind: 'primary', onClick: () => act('resume'), disabled: busy }, t('恢复')))
            else actions.push(h(Btn, { key: 'pause', small: true, onClick: () => act('pause'), disabled: busy, title: t('当前步骤结束后暂停') }, t('暂停')))
          }
          if (task.status === 'blocked') actions.push(h(Btn, { key: 'retry', small: true, kind: 'primary', onClick: () => act('retry'), disabled: busy }, t('重试')))
          actions.push(
            h(Btn, {
              key: 'cancel',
              small: true,
              kind: 'danger',
              disabled: busy,
              onClick: () => confirmAction(t('取消这个任务？'), t('取消后，当前步骤会被中止，剩余步骤不会再自动推进。'), t('取消任务'), 'cancel'),
            }, t('取消任务')),
          )
        }
        if (canEdit) actions.push(h(Btn, { key: 'edit', small: true, onClick: startEdit, disabled: busy }, t('编辑任务')))
        actions.push(
          h(Btn, {
            key: 'delete',
            small: true,
            kind: 'ghost',
            disabled: busy,
            onClick: () => confirmAction(t('删除这个任务？'), t('删除任务会移除它的进度；如果正在执行，会被中止。历史审计记录会保留。'), t('删除任务'), 'delete'),
          }, t('删除')),
        )
      }

      return h(
        'div',
        { className: `sa-task${['completed', 'cancelled'].includes(task.status) ? ' is-complete' : ''}` },
        h(
          'div',
          { className: 'sa-task-head' },
          h('h3', { className: 'sa-task-title' }, task.title),
          h(
            'div',
            { className: 'sa-row sa-row-wrap', style: { justifyContent: 'flex-end' } },
            task.waiting ? h(Badge, { tone: 'warn' }, t('待你确认')) : null,
            pausedAfterStep ? h(Badge, { tone: 'warn' }, t('步骤完成后暂停')) : null,
            h(Badge, { tone: status.tone }, status.label),
          ),
        ),
        h(
          'div',
          { className: 'sa-task-meta' },
          h('span', null, task.projectName || t('项目')),
          h(Badge, { tone: task.source === 'user' ? 'info' : 'idle' }, sourceLabel(task.source, t)),
          h('span', null, priorityLabel(task.priority, t)),
          task.due ? h('span', null, `${t('截止')} ${task.due}`) : null,
          h('span', null, `${done}/${subtasks.length} ${t('步骤')}`),
        ),
        subtasks.length > 0 ? h(Progress, { value: done, total: subtasks.length }) : null,
        isGoal ? h('div', { className: 'sa-task-note' }, t('这个任务由 DSH 目标驱动，分身只跟踪，不重复派发。')) : null,
        showUnmanagedHint ? h('div', { className: 'sa-task-note' }, t('这个待办所在的项目还没开启“自动待办托管”，所以不会自动执行。')) : null,
        !data.settings.managed && task.paused && task.pauseReason === 'managed'
          ? h('div', { className: 'sa-task-note' }, t('托管已关闭，重新开启后会自动恢复。'))
          : null,
        task.lastError ? h('div', { className: `sa-task-note${task.status === 'blocked' ? ' sa-task-error' : ''}` }, `${t('分身备注：')}${task.lastError}`) : null,
        editing ? editForm : null,
        !editing && (task.acceptance || task.constraints)
          ? h(
              'details',
              { className: 'sa-details' },
              h('summary', null, t('任务说明')),
              task.acceptance ? h('p', null, `${t('验收标准')}：${task.acceptance}`) : null,
              task.constraints ? h('p', null, `${t('限制与要求')}：${task.constraints}`) : null,
            )
          : null,
        !editing && subtasks.length > 0
          ? h(
              'div',
              { className: 'sa-steps' },
              subtasks.map((subtask, index) =>
                h(
                  'div',
                  { className: `sa-step ${subtask.status}`, key: subtask.id || `${task.id}-${index}` },
                  h('span', { className: 'sa-step-mark', 'aria-hidden': true }, SUBTASK_STATUS[subtask.status] || '○'),
                  h(
                    'div',
                    { className: 'sa-step-body' },
                    h('div', { className: 'sa-step-title' }, subtask.title),
                    subtask.detail ? h('div', { className: 'sa-step-detail' }, subtask.detail) : null,
                    subtask.result && ['done', 'failed'].includes(subtask.status)
                      ? h('details', { className: 'sa-details' }, h('summary', null, t('查看结果')), h('p', null, subtask.result))
                      : null,
                  ),
                ),
              ),
            )
          : null,
        !editing && running && task.sessionId ? h('div', { className: 'sa-hint' }, t('点击“打开会话”接手；你发消息后任务会自动暂停。')) : null,
        !editing && actions.length > 0 ? h('div', { className: 'sa-actions' }, actions) : null,
      )
    }

    function RuleCard({ rule, t, projects, busy, run, askConfirm }) {
      const [editing, setEditing] = useState(false)
      const [form, setForm] = useState(null)
      const status = RULE_STATUS[rule.status] || RULE_STATUS.candidate
      const scopeName = rule.scopeProjectId
        ? (projects.find((item) => item.id === rule.scopeProjectId)?.name || t('未知项目'))
        : t('全部项目')
      const startEdit = () => {
        setForm({
          title: rule.title || '',
          description: rule.description || '',
          instruction: rule.instruction || '',
          tools: Array.isArray(rule.tools) ? [...rule.tools] : [],
        })
        setEditing(true)
      }
      const saveEdit = async () => {
        if (!form) return
        const patch = { title: form.title, description: form.description }
        if (rule.kind === 'guidance') patch.instruction = form.instruction
        if (rule.kind === 'approval') patch.tools = form.tools
        try {
          await run('/rule', { id: rule.id, action: 'update', ...patch }, 'rule')
          setEditing(false)
          setForm(null)
        } catch {
          // The banner reports the error; the form stays open.
        }
      }
      const act = (action, payload = {}) => run('/rule', { id: rule.id, action, ...payload }, 'rule').catch(() => {})
      const remove = () => {
        askConfirm({
          title: t('删除这条规则？'),
          body: t('删除后不会再用于托管；已经产生的历史记录会保留。'),
          confirmLabel: t('删除规则'),
          danger: true,
          action: () => run('/rule', { id: rule.id, action: 'delete' }, 'rule'),
        })
      }
      const toggleTool = (tool) => {
        setForm((current) => {
          if (!current) return current
          const tools = current.tools.includes(tool) ? current.tools.filter((item) => item !== tool) : [...current.tools, tool]
          return { ...current, tools }
        })
      }
      const editForm = editing && form
        ? h(
            'div',
            { className: 'sa-stack', style: { gap: 10 } },
            h(
              'div',
              { className: 'sa-field' },
              h('label', null, t('规则标题')),
              h('input', { className: 'sa-input', 'aria-label': t('规则标题'), value: form.title, onChange: (event) => setForm({ ...form, title: event.target.value }) }),
            ),
            h(
              'div',
              { className: 'sa-field' },
              h('label', null, t('规则说明')),
              h('textarea', { className: 'sa-textarea', 'aria-label': t('规则说明'), rows: 2, value: form.description, onChange: (event) => setForm({ ...form, description: event.target.value }) }),
            ),
            rule.kind === 'guidance'
              ? h(
                  'div',
                  { className: 'sa-field' },
                  h('label', null, t('给分身的指令')),
                  h('textarea', { className: 'sa-textarea', 'aria-label': t('给分身的指令'), rows: 3, value: form.instruction, onChange: (event) => setForm({ ...form, instruction: event.target.value }) }),
                )
              : h(
                  'div',
                  { className: 'sa-field' },
                  h('label', null, t('可用工具（仅低风险）')),
                  h(
                    'div',
                    { className: 'sa-chips' },
                    SAFE_TOOLS.map((tool) =>
                      h(
                        'label',
                        { key: tool, className: 'sa-chip', style: { cursor: 'pointer' } },
                        h('input', { type: 'checkbox', checked: form.tools.includes(tool), onChange: () => toggleTool(tool) }),
                        h('span', { style: { marginLeft: 4 } }, tool),
                      ),
                    ),
                  ),
                ),
            h(
              'div',
              { className: 'sa-actions' },
              h(Btn, { kind: 'primary', onClick: saveEdit, disabled: busy || !form.title.trim() }, t('保存修改')),
              h(Btn, { onClick: () => { setEditing(false); setForm(null) }, disabled: busy }, t('放弃修改')),
            ),
          )
        : null
      const actions = []
      if (!editing) {
        if (rule.status === 'candidate') {
          actions.push(h(Btn, { key: 'confirm', kind: 'primary', small: true, onClick: () => act('enable'), disabled: busy }, t('确认启用')))
          actions.push(h(Btn, { key: 'ignore', small: true, onClick: () => act('reject'), disabled: busy }, t('忽略')))
        } else if (rule.status === 'enabled') {
          actions.push(h(Btn, { key: 'disable', small: true, onClick: () => act('disable'), disabled: busy }, t('停用')))
        } else {
          actions.push(h(Btn, { key: 'enable', small: true, kind: 'primary', onClick: () => act('enable'), disabled: busy }, t('启用')))
        }
        actions.push(h(Btn, { key: 'edit', small: true, onClick: startEdit, disabled: busy }, t('编辑')))
        actions.push(h(Btn, { key: 'delete', small: true, kind: 'ghost', onClick: remove, disabled: busy }, t('删除')))
      }
      return h(
        'div',
        { className: 'sa-rule' },
        h(
          'div',
          { className: 'sa-task-head' },
          h(
            'div',
            null,
            h('h3', { className: 'sa-rule-title' }, rule.title),
            h('p', { className: 'sa-rule-desc' }, rule.description),
          ),
          h(
            'div',
            { className: 'sa-row sa-row-wrap', style: { justifyContent: 'flex-end' } },
            h(Badge, { tone: rule.kind === 'approval' ? 'info' : 'idle' }, rule.kind === 'approval' ? t('审批规则') : t('沟通习惯')),
            h(Badge, { tone: status[1] }, t(status[0])),
          ),
        ),
        rule.kind === 'guidance' && rule.instruction && !editing
          ? h('div', { className: 'sa-rule-instruction' }, rule.instruction)
          : null,
        h(
          'div',
          { className: 'sa-task-meta' },
          h('span', null, `${t('适用项目')}：${scopeName}`),
          rule.kind === 'approval' ? h('span', null, t('仅低风险审批会生效')) : null,
        ),
        rule.kind === 'approval' && Array.isArray(rule.tools) && rule.tools.length > 0
          ? h('div', { className: 'sa-chips' }, rule.tools.map((tool) => h('span', { className: 'sa-chip', key: tool }, tool)))
          : null,
        editing
          ? editForm
          : h(
              'div',
              { className: 'sa-stack', style: { gap: 7 } },
              h('div', { className: 'sa-hint' }, t('证据')),
              Array.isArray(rule.evidence) && rule.evidence.length > 0
                ? h('ul', { className: 'sa-evidence' }, rule.evidence.map((line, index) => h('li', { key: index }, line)))
                : h('div', { className: 'sa-hint' }, t('暂无证据。')),
            ),
        !editing && actions.length > 0 ? h('div', { className: 'sa-actions' }, actions) : null,
      )
    }

    function ProjectCard({ project, t, timezone, busy, projects, run, askConfirm }) {
      const [edit, setEdit] = useState(null)
      const [name, setName] = useState(project.name || '')
      const [mergeTarget, setMergeTarget] = useState('')
      const others = projects.filter((item) => item.id !== project.id && !item.excluded)
      const lastActive = project.stats?.lastSessionAt ? fmtDateTime(project.stats.lastSessionAt, timezone) : t('暂无')
      const saveName = async () => {
        const value = name.trim()
        if (!value) return
        try {
          await run('/project', { id: project.id, action: 'rename', name: value }, 'project')
          setEdit(null)
        } catch {
          // Keep the form open for correction.
        }
      }
      const merge = () => {
        if (!mergeTarget) return
        const target = projects.find((item) => item.id === mergeTarget)
        if (!target) return
        const sourceId = project.id
        const targetId = target.id
        askConfirm({
          title: t('合并项目'),
          body: t('合并后，原项目的会话、任务和记录会归入目标项目，原项目专属的规则会改为适用于目标项目；目标项目的托管开关不会自动开启。'),
          confirmLabel: t('合并'),
          action: () => run('/project', { id: sourceId, action: 'merge', into: targetId }, 'project'),
        })
        setEdit(null)
      }
      const exclude = () => {
        askConfirm({
          title: t('排除这个项目？'),
          body: t('排除后会清空本项目已记录的活动、任务与习惯样本，并删除所有从历史提炼的规则（包括全局规则）；内置的低风险默认规则会保留，并停止记录。'),
          confirmLabel: t('排除项目'),
          danger: true,
          action: () => run('/project', { id: project.id, action: 'setExcluded', excluded: true }, 'project'),
        })
      }
      return h(
        'div',
        { className: `sa-project${project.excluded ? ' excluded' : ''}` },
        h(
          'div',
          { className: 'sa-task-head' },
          h(
            'div',
            { style: { minWidth: 0 } },
            h('h3', { className: 'sa-project-name' }, project.name),
            h('div', { className: 'sa-project-path sa-mono' }, project.path),
          ),
          h(
            'div',
            { className: 'sa-row sa-row-wrap', style: { justifyContent: 'flex-end' } },
            project.excluded ? h(Badge, { tone: 'idle' }, t('已排除')) : null,
            project.managed && !project.excluded ? h(Badge, { tone: 'success' }, t('托管中')) : null,
          ),
        ),
        project.excluded
          ? h('div', { className: 'sa-task-note' }, t('这个项目已排除，相关记录已清空。'))
          : h(
              'div',
              { className: 'sa-project-stats' },
              h('span', null, `${t('今日会话')} ${project.stats?.todaySessions || 0} ${t('个会话')}`),
              h('span', null, `${t('进行中')} ${project.stats?.activeTasks || 0} ${t('个任务')}`),
              h('span', null, `${t('最后活动：')}${lastActive}`),
            ),
        !project.excluded
          ? h(
              'div',
              { className: 'sa-row', style: { justifyContent: 'space-between' } },
              h('div', null, h('div', { className: 'sa-hint' }, t('自动待办也纳入托管'))),
              h(Switch, {
                checked: project.managed,
                disabled: busy,
                label: t('自动待办也纳入托管'),
                onChange: (next) => run('/project', { id: project.id, action: 'setManaged', managed: next }, 'project').catch(() => {}),
              }),
            )
          : null,
        edit === 'rename'
          ? h(
              'div',
              { className: 'sa-row', style: { alignItems: 'flex-end' } },
              h(
                'div',
                { className: 'sa-field', style: { flex: 1 } },
                h('label', null, t('项目名称')),
                h('input', { className: 'sa-input', 'aria-label': t('项目名称'), value: name, onChange: (event) => setName(event.target.value), onKeyDown: (event) => { if (event.key === 'Enter') saveName() } }),
              ),
              h(Btn, { kind: 'primary', small: true, onClick: saveName, disabled: busy || !name.trim() }, t('保存名称')),
              h(Btn, { small: true, onClick: () => { setEdit(null); setName(project.name || '') }, disabled: busy }, t('取消')),
            )
          : edit === 'merge'
            ? h(
                'div',
                { className: 'sa-row', style: { alignItems: 'flex-end' } },
                h(
                  'div',
                  { className: 'sa-field', style: { flex: 1 } },
                  h('label', null, t('合并到')),
                  h(
                    'select',
                    { className: 'sa-select', 'aria-label': t('合并到'), value: mergeTarget, onChange: (event) => setMergeTarget(event.target.value) },
                    h('option', { value: '' }, t('请选择')),
                    others.map((item) => h('option', { key: item.id, value: item.id }, item.name)),
                  ),
                ),
                h(Btn, { kind: 'primary', small: true, onClick: merge, disabled: busy || !mergeTarget }, t('合并')),
                h(Btn, { small: true, onClick: () => setEdit(null), disabled: busy }, t('取消')),
              )
            : null,
        h(
          'div',
          { className: 'sa-actions' },
          project.excluded
            ? h(Btn, { small: true, kind: 'primary', onClick: () => run('/project', { id: project.id, action: 'setExcluded', excluded: false }, 'project').catch(() => {}), disabled: busy }, t('恢复显示'))
            : [
                h(Btn, { key: 'rename', small: true, onClick: () => { setName(project.name || ''); setEdit('rename') }, disabled: busy }, t('重命名')),
                others.length > 0
                  ? h(Btn, { key: 'merge', small: true, onClick: () => { setMergeTarget(others[0]?.id || ''); setEdit('merge') }, disabled: busy }, t('合并…'))
                  : null,
                h(Btn, { key: 'exclude', small: true, kind: 'danger', onClick: exclude, disabled: busy }, t('排除')),
              ],
        ),
      )
    }

    function Panel({ t, openSession }) {
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [tab, setTab] = useState('today')
      const [busy, setBusy] = useState('')
      const [notice, setNotice] = useState(null)
      const [dialog, setDialog] = useState(null)
      const [quickText, setQuickText] = useState('')
      const [chatText, setChatText] = useState('')
      const [echo, setEcho] = useState('')
      const [taskFilter, setTaskFilter] = useState('active')
      const [showRejected, setShowRejected] = useState(false)
      const [settingsForm, setSettingsForm] = useState(null)
      const bodyRef = useRef(null)
      const chatEndRef = useRef(null)
      const dialogFocusRef = useRef(null)

      useEffect(() => {
        let alive = true
        const initial = async () => {
          try {
            const next = await callApi('/state')
            if (alive) {
              setData(next)
              setError('')
            }
          } catch (cause) {
            if (alive) setError(String(cause?.message || cause))
          } finally {
            if (alive) setLoading(false)
          }
        }
        void initial()
        const interval = setInterval(async () => {
          if (!alive) return
          try {
            const next = await callApi('/state')
            if (alive) setData(next)
          } catch {
            // Keep the last good snapshot; the next poll may recover.
          }
        }, 6000)
        return () => {
          alive = false
          clearInterval(interval)
        }
      }, [])

      useEffect(() => {
        if (!notice || notice.kind === 'error') return undefined
        const timer = setTimeout(() => setNotice(null), 5000)
        return () => clearTimeout(timer)
      }, [notice])

      useEffect(() => {
        if (tab === 'settings' && data && !settingsForm) setSettingsForm({ ...data.settings })
      }, [tab, data, settingsForm])

      useEffect(() => {
        if (tab !== 'chat') return
        const node = chatEndRef.current
        if (node && typeof node.scrollIntoView === 'function') node.scrollIntoView({ block: 'end' })
      }, [tab, data?.chat?.messages?.length, data?.chat?.pending, echo, busy])

      useEffect(() => {
        if (bodyRef.current) bodyRef.current.scrollTop = 0
      }, [tab])

      const notify = useCallback((kind, text) => {
        setNotice(text ? { kind, text } : null)
      }, [])

      const loadQuiet = useCallback(async () => {
        try {
          const next = await callApi('/state')
          setData(next)
          return next
        } catch {
          return null
        }
      }, [])

      const retryInitial = useCallback(async () => {
        setLoading(true)
        setError('')
        try {
          setData(await callApi('/state'))
          setError('')
        } catch (cause) {
          setError(String(cause?.message || cause))
        } finally {
          setLoading(false)
        }
      }, [])

      const askConfirm = useCallback((config) => {
        try {
          dialogFocusRef.current = document.activeElement
        } catch {
          dialogFocusRef.current = null
        }
        setDialog(config)
      }, [])

      const restoreDialogFocus = useCallback(() => {
        const target = dialogFocusRef.current
        dialogFocusRef.current = null
        if (!target || typeof target.focus !== 'function') return
        requestAnimationFrame(() => {
          try {
            target.focus()
          } catch {
            // The trigger may have been removed by the confirmed action.
          }
        })
      }, [])

      const cancelDialog = useCallback(() => {
        setDialog(null)
        restoreDialogFocus()
      }, [restoreDialogFocus])

      const confirmNow = useCallback(() => {
        const current = dialog
        setDialog(null)
        restoreDialogFocus()
        if (current && typeof current.action === 'function') {
          Promise.resolve().then(() => current.action()).catch(() => {})
        }
      }, [dialog, restoreDialogFocus])

      const run = useCallback(async (path, body, key = 'action', onOk) => {
        setBusy(key)
        setNotice(null)
        try {
          const result = await callApi(path, { method: 'POST', body })
          if (result && result.state) setData(result.state)
          else await loadQuiet()
          if (onOk) onOk(result)
          return result
        } catch (cause) {
          setNotice({ kind: 'error', text: String(cause?.message || cause) })
          throw cause
        } finally {
          setBusy('')
        }
      }, [loadQuiet])

      const toggleMode = useCallback((next) => {
        if (!data) return
        if (next) {
          const queued = countQueuedTasks(data)
          if (queued > 0) {
            askConfirm({
              title: t('开启托管并启动排队任务？'),
              body: `${t('开启后将开始执行')} ${queued} ${t('个排队任务；低风险步骤会派发到项目会话，中高风险审批仍会停下来问你。')}`,
              confirmLabel: t('开启托管'),
              action: () => run('/mode', { managed: true }, 'mode'),
            })
            return
          }
        }
        if (!next && data.counts.runningTasks > 0) {
          askConfirm({
            title: t('关闭托管？'),
            body: t('已有任务正在执行。关掉托管会中止当前自动步骤并暂停这些任务。'),
            confirmLabel: t('关闭托管'),
            danger: true,
            action: () => run('/mode', { managed: false }, 'mode'),
          })
          return
        }
        run('/mode', { managed: next }, 'mode').catch(() => {})
      }, [data, t, askConfirm, run])

      const sendChat = useCallback(async (text, source) => {
        const value = String(text || '').trim()
        if (!value || busy) return
        if (source === 'quick') setQuickText('')
        else {
          setChatText('')
          setEcho(value)
        }
        setBusy('chat')
        setNotice(null)
        try {
          const result = await callApi('/chat', { method: 'POST', body: { text: value } })
          if (result && result.state) setData(result.state)
          else await loadQuiet()
          if (source === 'quick') {
            const count = Array.isArray(result?.tasks) ? result.tasks.length : 0
            if (count > 0) {
              setTaskFilter('active')
              setTab('tasks')
              setNotice({ kind: 'ok', text: `${t('已记录')} ${count} ${t('个任务。')}` })
            } else {
              setTab('chat')
              setNotice({ kind: 'ok', text: t('分身在对话中回复了。') })
            }
          }
        } catch (cause) {
          if (source === 'quick') setQuickText(value)
          else setChatText(value)
          setNotice({ kind: 'error', text: String(cause?.message || cause) })
          await loadQuiet()
        } finally {
          setEcho('')
          setBusy('')
        }
      }, [busy, loadQuiet, t])

      const generateSummary = useCallback(async () => {
        if (!data || busy) return
        try {
          await run('/summary', { date: data.today }, 'summary', (result) => {
            if (result?.state) setData(result.state)
            setNotice({ kind: 'ok', text: t('今日总结已更新。') })
          })
        } catch {
          // The banner already shows the failure.
        }
      }, [data, busy, run, t])

      const analyzeRules = useCallback(async () => {
        if (busy) return
        try {
          const result = await run('/rules/analyze', undefined, 'rules')
          if (result?.skipped) {
            setNotice({ kind: 'ok', text: t('还没有足够的样本可供分析。') })
          } else if ((result?.created || 0) > 0) {
            setNotice({ kind: 'ok', text: `${t('已添加')} ${result.created} ${t('条候选规则。')}` })
          } else {
            setNotice({ kind: 'ok', text: t('暂时没有提炼出新的规则。') })
          }
        } catch {
          // The banner already shows the failure.
        }
      }, [busy, run, t])

      const openTaskSession = useCallback((id) => {
        try {
          openSession(id)
        } catch {
          notify('error', t('无法打开这个会话。'))
        }
      }, [openSession, notify, t])

      const saveSettings = useCallback(async () => {
        if (!settingsForm || busy) return
        const patch = {
          summaryTime: settingsForm.summaryTime,
          timezone: settingsForm.timezone,
          autoSummary: settingsForm.autoSummary === true,
          retentionDays: Number(settingsForm.retentionDays),
          maxConcurrent: Number(settingsForm.maxConcurrent),
          maxAutoApprovalsPerDay: Number(settingsForm.maxAutoApprovalsPerDay),
        }
        try {
          const result = await run('/settings', patch, 'settings')
          if (result?.state) setSettingsForm({ ...result.state.settings })
          notify('ok', t('设置已保存。'))
        } catch {
          // The form stays open and the banner explains why.
        }
      }, [settingsForm, busy, run, notify, t])

      const exportData = useCallback(async () => {
        try {
          const response = await fetch('/smart-avatar/api/export', { credentials: 'same-origin' })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          const blob = await response.blob()
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `smart-avatar-${data?.today || 'data'}.json`
          document.body.appendChild(link)
          link.click()
          link.remove()
          setTimeout(() => URL.revokeObjectURL(url), 1500)
          notify('ok', t('已开始下载。'))
        } catch (cause) {
          notify('error', String(cause?.message || cause))
        }
      }, [data, notify, t])

      const resetData = useCallback(() => {
        askConfirm({
          title: t('清空所有数据？'),
          body: t('这会删除分身在本机保存的全部记录、任务、规则和审计，中止正在执行的自动步骤并关闭托管模式，无法撤销。'),
          confirmLabel: t('确认清空'),
          danger: true,
          action: async () => {
            try {
              const result = await run('/reset', { confirm: true }, 'reset')
              if (result?.state) setSettingsForm({ ...result.state.settings })
              setTaskFilter('active')
              setTab('today')
              notify('ok', t('数据已清空。'))
            } catch {
              // The banner already shows the failure.
            }
          },
        })
      }, [askConfirm, run, notify, t])

      if (!data && loading) {
        return h('div', { className: 'sa-root' }, h('style', null, CSS), h('div', { className: 'sa-loading' }, h('span', { className: 'sa-spinner' }), t('加载中…')))
      }

      if (!data) {
        return h(
          'div',
          { className: 'sa-root' },
          h('style', null, CSS),
          h(
            'div',
            { className: 'sa-body' },
            h(
              'div',
              { className: 'sa-error-page' },
              h('strong', null, t('加载失败')),
              h('p', null, `${t('刷新失败：')}${error}`),
              h('div', { className: 'sa-actions' }, h(Btn, { kind: 'primary', onClick: retryInitial }, t('重试'))),
            ),
          ),
        )
      }

      const projectName = (id) => data.projects.find((project) => project.id === id)?.name || t('未知项目')
      const taskMap = new Map(data.tasks.map((task) => [task.id, task]))
      const messageTaskChips = (taskIds) => {
        if (!Array.isArray(taskIds) || taskIds.length === 0) return null
        const tasks = taskIds.map((id) => taskMap.get(id)).filter(Boolean)
        if (tasks.length === 0) return null
        return h(
          'div',
          { className: 'sa-actions', style: { gap: 6 } },
          tasks.map((task) => h('button', { key: task.id, type: 'button', className: 'sa-chat-chip', onClick: () => { setTab('tasks'); setTaskFilter(['completed', 'cancelled'].includes(task.status) ? 'done' : 'active') } }, `${t('任务')}：${task.title}`)),
        )
      }

      const renderQuick = () => h(
        React.Fragment,
        null,
        h(QuickAsk, {
          t,
          value: quickText,
          onChange: setQuickText,
          onSend: (text) => sendChat(text, 'quick'),
          disabled: busy !== '',
          managed: data.settings.managed,
        }),
        !data.projects.some((project) => !project.excluded)
          ? h('div', { className: 'sa-task-note' }, t('先在 DSH 中打开一个项目，分身才能把任务派发到对应会话。'))
          : null,
      )

      const tabs = [
        { id: 'today', label: t('今日'), count: data.counts.pending || 0 },
        { id: 'tasks', label: t('任务'), count: data.counts.activeTasks || 0 },
        { id: 'chat', label: t('对话') },
        { id: 'projects', label: t('项目') },
        { id: 'habits', label: t('习惯'), count: data.counts.candidates || 0 },
        { id: 'audit', label: t('审计') },
        { id: 'settings', label: t('设置') },
      ]

      return h(
        'div',
        { className: 'sa-root' },
        h('style', null, CSS),
        h(
          'header',
          { className: 'sa-header', 'aria-hidden': dialog ? true : undefined },
          h(
            'div',
            { className: 'sa-brand' },
            h('div', { className: 'sa-logo' }, h(NavIcon, { size: 22 })),
            h(
              'div',
              { className: 'sa-brand-text' },
              h('h1', { className: 'sa-title' }, t('我的智能分身')),
              h('p', { className: 'sa-subtitle' }, `${data.today} · ${data.timezone}`),
            ),
          ),
          h(
            'div',
            { className: 'sa-mode' },
            h('span', { className: `sa-mode-dot${data.settings.managed ? ' on' : ''}`, 'aria-hidden': true }),
            h('span', { className: 'sa-mode-label' }, data.settings.managed ? t('托管中') : t('仅记录与规划')),
            h(Switch, {
              checked: data.settings.managed,
              onChange: toggleMode,
              disabled: busy !== '',
              label: t('托管模式'),
            }),
          ),
        ),
        h(
          'nav',
          { className: 'sa-tabs', role: 'tablist', 'aria-label': t('我的智能分身'), 'aria-hidden': dialog ? true : undefined },
          tabs.map((item) =>
            h(
              'button',
              {
                key: item.id,
                type: 'button',
                role: 'tab',
                'aria-selected': tab === item.id,
                className: `sa-tab${tab === item.id ? ' active' : ''}`,
                onClick: () => setTab(item.id),
              },
              item.label,
              item.count > 0 ? h('span', { className: 'sa-tab-count' }, item.count) : null,
            ),
          ),
        ),
        h(
          'div',
          { className: 'sa-body', ref: bodyRef, 'aria-hidden': dialog ? true : undefined, style: dialog ? { overflow: 'hidden' } : undefined },
          h(Toast, { notice, t, onClose: () => setNotice(null) }),
          renderContent(),
        ),
        h(ConfirmDialog, { dialog, t, onCancel: cancelDialog, onConfirm: confirmNow }),
      )

      function renderContent() {
        if (tab === 'tasks') return renderTasks()
        if (tab === 'chat') return renderChat()
        if (tab === 'projects') return renderProjects()
        if (tab === 'habits') return renderHabits()
        if (tab === 'audit') return renderAudit()
        if (tab === 'settings') return renderSettings()
        return renderToday()
      }

      function renderToday() {
        const summary = data.todaySummary || { text: data.fallbackSummary, ai: false }
        const active = data.tasks.filter((task) => ['planned', 'running', 'paused', 'blocked'].includes(task.status))
        const pending = data.pending || []
        const todayProjects = data.todayProjects || []
        const items = [...(data.todayItems || [])].sort((left, right) => Number(right.t || 0) - Number(left.t || 0)).slice(0, 40)
        const activityMeta = {
          user: [t('你'), 'info'],
          assistant: [t('分身'), 'idle'],
          approval: [t('审批'), 'warn'],
          question: [t('问答'), 'info'],
          task: [t('任务派发'), 'idle'],
        }
        return h(
          'div',
          { className: 'sa-page' },
          renderQuick(),
          h(
            'div',
            { className: 'sa-stat-grid' },
            h(Stat, { label: t('进行中'), value: fmtNumber(data.counts.activeTasks) }),
            h(Stat, { label: t('正在执行'), value: fmtNumber(data.counts.runningTasks) }),
            h(Stat, { label: t('待你确认'), value: fmtNumber(data.counts.pending) }),
            h(Stat, { label: t('待确认规则'), value: fmtNumber(data.counts.candidates) }),
          ),
          h(
            'div',
            { className: 'sa-grid-two' },
            h(
              'div',
              { className: 'sa-stack' },
              h(
                'div',
                { className: 'sa-card' },
                h(
                  'div',
                  { className: 'sa-card-head' },
                  h('div', null, h('h3', { className: 'sa-card-title' }, t('今日总结')), h('p', { className: 'sa-card-sub' }, data.today)),
                  h(
                    'div',
                    { className: 'sa-row' },
                    h(Badge, { tone: summary.ai ? 'success' : 'idle' }, summary.ai ? t('AI 总结') : t('统计版')),
                    h(Btn, { small: true, kind: 'primary', onClick: generateSummary, disabled: busy !== '' }, busy === 'summary' ? t('生成中…') : summary.ai ? t('重新生成') : t('生成今日总结')),
                  ),
                ),
                h(RichText, { text: summary.text }),
              ),
              h(
                'div',
                { className: 'sa-card' },
                h(
                  'div',
                  { className: 'sa-card-head' },
                  h('h3', { className: 'sa-card-title' }, t('今日任务')),
                  h(Btn, { small: true, kind: 'ghost', onClick: () => setTab('tasks') }, t('查看全部')),
                ),
                active.length === 0
                  ? h('div', { className: 'sa-empty' }, t('还没有任务。直接告诉分身今天要做什么。'))
                  : active.slice(0, 4).map((task) => {
                      const info = statusInfo(task, t)
                      const total = task.subtasks?.length || 0
                      const done = (task.subtasks || []).filter((item) => item.status === 'done').length
                      return h(
                        'div',
                        { key: task.id, className: 'sa-list-row' },
                        h(
                          'div',
                          { className: 'sa-list-main' },
                          h('div', { className: 'sa-list-title' }, task.title),
                          h('div', { className: 'sa-list-sub' }, `${task.projectName || t('项目')} · ${done}/${total} ${t('步骤')}${task.waiting ? ` · ${t('待你确认')}` : ''}`),
                        ),
                        h('div', { className: 'sa-list-value' }, task.waiting ? h(Badge, { tone: 'warn' }, t('待你确认')) : h(Badge, { tone: info.tone }, info.label)),
                      )
                    }),
              ),
            ),
            h(
              'div',
              { className: 'sa-stack' },
              h(
                'div',
                { className: 'sa-card' },
                h(
                  'div',
                  { className: 'sa-card-head' },
                  h('h3', { className: 'sa-card-title' }, t('需要你确认')),
                  h(Badge, { tone: pending.length > 0 ? 'warn' : 'idle' }, String(pending.length)),
                ),
                pending.length === 0
                  ? h('div', { className: 'sa-empty' }, t('当前没有等待你确认的审批或问题。'))
                  : pending.map((item) =>
                      h(
                        'div',
                        { key: item.id, className: 'sa-list-row' },
                        h(
                          'div',
                          { className: 'sa-list-main' },
                          h(
                            'div',
                            { className: 'sa-row sa-row-wrap' },
                            h(Badge, { tone: item.kind === 'approval' ? 'warn' : 'info' }, item.kind === 'approval' ? t('审批') : t('问答')),
                            item.riskLevel ? h(Badge, { tone: (RISK_LEVEL[item.riskLevel] || RISK_LEVEL.medium)[1] }, t((RISK_LEVEL[item.riskLevel] || RISK_LEVEL.medium)[0])) : null,
                            h('span', { className: 'sa-list-title' }, item.taskTitle || item.sessionTitle || t('会话')),
                          ),
                          h('div', { className: 'sa-list-sub' }, item.kind === 'approval' ? item.text : item.question),
                        ),
                        h(Btn, { small: true, onClick: () => openTaskSession(item.sessionId) }, t('打开会话')),
                      ),
                    ),
              ),
              h(
                'div',
                { className: 'sa-card' },
                h(
                  'div',
                  { className: 'sa-card-head' },
                  h('h3', { className: 'sa-card-title' }, t('项目情况')),
                ),
                todayProjects.length === 0
                  ? h('div', { className: 'sa-empty' }, t('今天还没有项目活动。'))
                  : todayProjects.slice(0, 6).map((project) => {
                      const sessions = Array.isArray(project.sessions) ? project.sessions : []
                      const messages = sessions.reduce((sum, session) => sum + (session.userCount || 0) + (session.assistantCount || 0), 0)
                      return h(
                        'div',
                        { key: project.projectId, className: 'sa-list-row' },
                        h(
                          'div',
                          { className: 'sa-list-main' },
                          h('div', { className: 'sa-list-title' }, project.name),
                          h('div', { className: 'sa-list-sub' }, sessions.slice(0, 3).map((session) => session.title || t('会话')).join(' · ')),
                        ),
                        h('div', { className: 'sa-list-value' }, `${sessions.length} ${t('个会话')} · ${messages} ${t('次')}`),
                      )
                    }),
              ),
            ),
          ),
          h(
            'div',
            { className: 'sa-card' },
            h(
              'div',
              { className: 'sa-card-head' },
              h('div', null, h('h3', { className: 'sa-card-title' }, t('今日活动')), h('p', { className: 'sa-card-sub' }, `${items.length} ${t('条记录')}`)),
            ),
            items.length === 0
              ? h('div', { className: 'sa-empty' }, t('今天还没有记录到活动。打开一个会话后，分身会自动记录。'))
              : h(
                  'div',
                  { className: 'sa-timeline' },
                  items.map((item) => {
                    const meta = activityMeta[item.kind] || [t('系统'), 'idle']
                    return h(
                      'div',
                      { key: `${item.projectId}:${item.sessionId}:${item.t}:${item.kind}:${item.text}`, className: 'sa-timeline-item' },
                      h('div', { className: 'sa-time' }, fmtTime(item.t, data.timezone)),
                      h(
                        'div',
                        { className: 'sa-timeline-body' },
                        h(
                          'div',
                          { className: 'sa-timeline-meta' },
                          h(Badge, { tone: meta[1] }, meta[0]),
                          h('span', null, projectName(item.projectId)),
                          item.sessionTitle ? h('span', { className: 'sa-timeline-session' }, item.sessionTitle) : null,
                        ),
                        h('div', { className: 'sa-timeline-text' }, item.text),
                      ),
                    )
                  }),
                ),
          ),
        )
      }

      function renderTasks() {
        const activeStatuses = ['planned', 'running', 'paused', 'blocked']
        const list = data.tasks
          .filter((task) => taskFilter === 'active' ? activeStatuses.includes(task.status) : ['completed', 'cancelled'].includes(task.status))
          .sort((left, right) => {
            const leftAt = taskFilter === 'active' ? left.updatedAt : left.completedAt
            const rightAt = taskFilter === 'active' ? right.updatedAt : right.completedAt
            return Number(rightAt || 0) - Number(leftAt || 0)
          })
        return h(
          'div',
          { className: 'sa-page' },
          renderQuick(),
          h(
            'div',
            { className: 'sa-toolbar' },
            h(
              'div',
              { className: 'sa-row' },
              h(Btn, { small: true, kind: taskFilter === 'active' ? 'primary' : '', onClick: () => setTaskFilter('active') }, t('进行中')),
              h(Btn, { small: true, kind: taskFilter === 'done' ? 'primary' : '', onClick: () => setTaskFilter('done') }, t('已结束')),
            ),
            h('span', { className: 'sa-hint' }, `${list.length} ${t('个任务')}`),
          ),
          list.length === 0
            ? h('div', { className: 'sa-empty' }, taskFilter === 'active' ? t('还没有任务。直接告诉分身今天要做什么。') : t('暂无已结束任务。'))
            : list.map((task) =>
                h(TaskCard, {
                  key: task.id,
                  task,
                  t,
                  timezone: data.timezone,
                  busy: busy !== '',
                  data,
                  run,
                  askConfirm,
                  openSession: openTaskSession,
                }),
              ),
        )
      }

      function renderChat() {
        const messages = Array.isArray(data.chat.messages) ? data.chat.messages : []
        const pending = data.chat.pending
        const lastMessage = messages[messages.length - 1]
        const showEcho = echo && !(lastMessage && lastMessage.role === 'user' && lastMessage.text === echo)
        const suggestions = [t('把 A 项目的登录问题修好，先不要推远端'), t('今天还有哪些任务没做完？'), t('今天做了些什么？')]
        const renderMessage = (message, index) => {
          const isNotice = message.role === 'assistant' && message.notice
          const role = message.role === 'user' ? 'user' : message.role === 'system' ? 'notice' : 'assistant'
          return h(
            'div',
            { key: message.id || `${message.role}-${index}`, className: `sa-chat-row ${role}${isNotice ? ' notice' : ''}` },
            h('div', { className: 'sa-chat-meta' }, `${message.role === 'user' ? t('你') : message.role === 'system' ? t('提示') : t('分身')}${message.at ? ` · ${fmtTime(message.at, data.timezone)}` : ''}`),
            h('div', { className: 'sa-chat-bubble' }, message.text),
            messageTaskChips(message.taskIds),
          )
        }
        const pendingBlock = pending
          ? h(
              'div',
              { className: 'sa-chat-pending' },
              h('div', null, h('b', null, t('还需要你补充：')), ` ${safeText(pending.request).slice(0, 400)}`),
              Array.isArray(pending.questions) && pending.questions.length > 0
                ? h('ul', { style: { margin: '6px 0 0', paddingLeft: 18 } }, pending.questions.map((question, index) => h('li', { key: index }, question)))
                : null,
              Array.isArray(pending.answers) && pending.answers.length > 0
                ? h('div', { style: { marginTop: 6 } }, h('b', null, t('你的补充：')), ` ${pending.answers.join('；')}`)
                : null,
            )
          : null
        return h(
          'div',
          { className: 'sa-chat-page' },
          h(
            'div',
            { className: 'sa-chat-scroll' },
            messages.length === 0 && busy !== 'chat'
              ? h(
                  'div',
                  { className: 'sa-chat-empty' },
                  h('h3', null, t('告诉分身今天要完成什么。')),
                  h('p', null, t('它会把任务拆成步骤，并在开启托管后派发到对应项目的会话。你也可以问它今天的进展。')),
                  h(
                    'div',
                    { className: 'sa-suggestions' },
                    suggestions.map((suggestion) => h('button', { key: suggestion, type: 'button', className: 'sa-suggestion', onClick: () => setChatText(suggestion) }, suggestion)),
                  ),
                )
              : messages.map(renderMessage),
            pendingBlock,
            showEcho
              ? h(
                  'div',
                  { className: 'sa-chat-row user' },
                  h('div', { className: 'sa-chat-meta' }, t('你')),
                  h('div', { className: 'sa-chat-bubble' }, echo),
                )
              : null,
            busy === 'chat'
              ? h(
                  'div',
                  { className: 'sa-chat-row assistant' },
                  h('div', { className: 'sa-chat-meta' }, t('分身')),
                  h('div', { className: 'sa-chat-bubble' }, t('分身正在思考…')),
                )
              : null,
            h('div', { ref: chatEndRef }),
          ),
          !data.capabilities?.llm ? h('div', { className: 'sa-task-note' }, t('模型服务不可用。')) : null,
          h(
            'div',
            { className: 'sa-chat-composer' },
            h('textarea', {
              className: 'sa-textarea',
              rows: 2,
              value: chatText,
              'aria-label': t('描述任务，或问分身今天有什么进展…'),
              placeholder: t('描述任务，或问分身今天有什么进展…'),
              disabled: busy === 'chat',
              onChange: (event) => setChatText(event.target.value),
              onKeyDown: (event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) {
                  event.preventDefault()
                  sendChat(chatText, 'chat')
                }
              },
            }),
            h(Btn, { kind: 'primary', onClick: () => sendChat(chatText, 'chat'), disabled: busy !== '' || !chatText.trim() }, busy === 'chat' ? t('发送中…') : t('发送')),
          ),
          h('div', { className: 'sa-hint' }, t('按 Enter 发送，Shift+Enter 换行。对话保存在本机。')),
        )
      }

      function renderProjects() {
        const projects = data.projects || []
        return h(
          'div',
          { className: 'sa-page' },
          h(
            'div',
            { className: 'sa-card' },
            h('h3', { className: 'sa-card-title' }, t('项目')),
            h('p', { className: 'sa-card-sub' }, t('项目按 DSH 工作区自动识别；每个项目可以独立决定是否把已有待办纳入自动托管。')),
            h('p', { className: 'sa-hint' }, t('只自动推进勾选项目里的已有待办和目标；你亲自交代的任务不受这个开关限制。敏感项目可以排除，排除后相关记录会清空。')),
          ),
          projects.length === 0
            ? h('div', { className: 'sa-empty' }, t('暂无项目'))
            : h(
                'div',
                { className: 'sa-projects' },
                projects.map((project) =>
                  h(ProjectCard, {
                    key: project.id,
                    project,
                    t,
                    timezone: data.timezone,
                    busy: busy !== '',
                    projects,
                    run,
                    askConfirm,
                  }),
                ),
              ),
        )
      }

      function renderHabits() {
        const allRules = data.rules || []
        const rules = showRejected ? allRules : allRules.filter((rule) => rule.status !== 'rejected')
        const approvalTools = Object.entries(data.habits.approvalByTool || {})
          .map(([tool, counts]) => ({ tool, total: (counts.allowed || 0) + (counts.rejected || 0) + (counts.other || 0), ...counts }))
          .sort((left, right) => right.total - left.total)
          .slice(0, 8)
        const riskBadge = (level) => {
          const found = RISK_LEVEL[level] || RISK_LEVEL.medium
          return h(Badge, { tone: found[1] }, t(found[0]))
        }
        const approvalSamples = (data.habits.recentApprovals || []).slice(0, 12)
        const questionSamples = (data.habits.recentQuestions || []).slice(0, 12)
        const userSamples = (data.habits.recentUserSamples || []).slice(0, 12)
        return h(
          'div',
          { className: 'sa-page' },
          h(
            'div',
            { className: 'sa-card' },
            h(
              'div',
              { className: 'sa-card-head' },
              h(
                'div',
                null,
                h('h3', { className: 'sa-card-title' }, t('从最近行为提炼规则')),
                h('p', { className: 'sa-card-sub' }, t('从历史中提炼候选规则。')),
              ),
              h(Btn, { kind: 'primary', small: true, onClick: analyzeRules, disabled: busy !== '' }, busy === 'rules' ? t('提炼中…') : t('从最近行为提炼规则')),
            ),
            h('div', { className: 'sa-hint' }, t('候选规则要你确认后才会用于托管。')),
            h('div', { className: 'sa-hint', style: { marginTop: 4 } }, t('审批规则只在托管开启、分身推进中的任务会话、参数可识别的低风险请求上生效；计划审批、澄清问题、子代理会话、规则未覆盖或超出每日上限时都会交还给你。')),
            data.capabilities?.lastAnalysisError
              ? h('div', { className: 'sa-task-note sa-task-error', style: { marginTop: 8 } }, `${t('上次提炼规则失败：')}${data.capabilities.lastAnalysisError}`)
              : null,
          ),
          h(
            'div',
            { className: 'sa-stat-grid' },
            h(Stat, { label: t('审批统计'), value: fmtNumber(data.habits.approvalTotal) }),
            h(Stat, { label: t('问答统计'), value: fmtNumber(data.habits.questionTotal) }),
            h(Stat, { label: t('回复样本'), value: fmtNumber(data.habits.userSampleCount) }),
            h(Stat, { label: t('待确认规则'), value: fmtNumber(data.counts.candidates) }),
          ),
          h(
            'div',
            { className: 'sa-grid-two' },
            h(
              'div',
              { className: 'sa-stack' },
              h(
                'div',
                { className: 'sa-row', style: { justifyContent: 'space-between' } },
                h('h3', { className: 'sa-card-title' }, t('习惯规则')),
                h(
                  'div',
                  { className: 'sa-row' },
                  h('span', { className: 'sa-hint' }, `${rules.length} ${t('条')}`),
                  allRules.some((rule) => rule.status === 'rejected')
                    ? h(Btn, { small: true, kind: 'ghost', onClick: () => setShowRejected((value) => !value) }, showRejected ? t('隐藏已忽略') : t('显示已忽略'))
                    : null,
                ),
              ),
              rules.length === 0
                ? h('div', { className: 'sa-empty' }, allRules.length > 0 ? t('没有待处理规则。') : t('还没有候选规则。'))
                : rules.map((rule) => h(RuleCard, { key: rule.id, rule, t, projects: data.projects, busy: busy !== '', run, askConfirm })),
            ),
            h(
              'div',
              { className: 'sa-stack' },
              h(
                'div',
                { className: 'sa-card' },
                h('h3', { className: 'sa-card-title' }, t('审批统计')),
                h('p', { className: 'sa-card-sub' }, `${t('共')} ${data.habits.approvalTotal} ${t('次')}`),
                approvalTools.length === 0
                  ? h('div', { className: 'sa-empty' }, t('暂无审批样本。'))
                  : approvalTools.map((item) =>
                      h(
                        'div',
                        { key: item.tool, className: 'sa-list-row' },
                        h('div', { className: 'sa-list-main' }, h('div', { className: 'sa-list-title sa-mono' }, item.tool)),
                        h(
                          'div',
                          { className: 'sa-chips' },
                          h('span', { className: 'sa-chip' }, `${t('允许')} ${item.allowed || 0}`),
                          h('span', { className: 'sa-chip' }, `${t('拒绝')} ${item.rejected || 0}`),
                          item.other ? h('span', { className: 'sa-chip' }, `${t('未处理')} ${item.other}`) : null,
                        ),
                      ),
                    ),
              ),
              h(
                'div',
                { className: 'sa-card' },
                h('h3', { className: 'sa-card-title' }, t('最近样本')),
                h(
                  'details',
                  { className: 'sa-details', open: true },
                  h('summary', null, `${t('最近审批样本')}（${approvalSamples.length}）`),
                  approvalSamples.length === 0
                    ? h('p', null, t('暂无审批样本。'))
                    : approvalSamples.map((entry, index) =>
                        h(
                          'div',
                          { key: index, className: 'sa-list-row' },
                          h(
                            'div',
                            { className: 'sa-list-main' },
                            h(
                              'div',
                              { className: 'sa-row sa-row-wrap' },
                              h('span', { className: 'sa-list-title sa-mono' }, entry.toolName || 'unknown'),
                              riskBadge(entry.riskLevel),
                              h('span', { className: 'sa-hint' }, `${t(OUTCOME[entry.outcome] || '未处理')} · ${entry.by === 'avatar' ? t('分身') : t('你')}`),
                            ),
                            entry.detail ? h('div', { className: 'sa-list-sub' }, entry.detail) : null,
                          ),
                        ),
                      ),
                ),
                h(
                  'details',
                  { className: 'sa-details' },
                  h('summary', null, `${t('最近问答样本')}（${questionSamples.length}）`),
                  questionSamples.length === 0
                    ? h('p', null, t('暂无问答样本。'))
                    : questionSamples.map((entry, index) => {
                        const q = entry.summary || (entry.questions || []).map((item) => item.question || '').filter(Boolean).join(' / ')
                        const a = (entry.answers || []).map((answer) => [...(answer.selected || []), answer.custom || ''].filter(Boolean).join('、')).filter(Boolean).join('；')
                        return h(
                          'div',
                          { key: index, className: 'sa-list-row' },
                          h(
                            'div',
                            { className: 'sa-list-main' },
                            h('div', { className: 'sa-list-title' }, q || t('问答')),
                            h('div', { className: 'sa-list-sub' }, a || t('未记录答案')),
                          ),
                        )
                      }),
                ),
                h(
                  'details',
                  { className: 'sa-details' },
                  h('summary', null, `${t('最近回复样本')}（${userSamples.length}）`),
                  userSamples.length === 0
                    ? h('p', null, t('暂无样本'))
                    : userSamples.map((entry, index) =>
                        h(
                          'div',
                          { key: index, className: 'sa-list-row' },
                          h(
                            'div',
                            { className: 'sa-list-main' },
                            h('div', { className: 'sa-list-title' }, entry.text),
                            h('div', { className: 'sa-list-sub' }, `${entry.projectId ? projectName(entry.projectId) : t('未归属项目')}${entry.at ? ` · ${fmtDateTime(entry.at, data.timezone)}` : ''}`),
                          ),
                        ),
                      ),
                ),
              ),
            ),
          ),
        )
      }

      function renderAudit() {
        const entries = data.audits || []
        const labels = {
          'approval-auto': [t('自动审批'), 'warn'],
          dispatch: [t('派发'), 'info'],
          'task-complete': [t('任务完成'), 'success'],
          'task-blocked': [t('任务卡住'), 'error'],
          'task-paused': [t('任务暂停'), 'warn'],
          'task-created': [t('创建任务'), 'idle'],
          mode: [t('模式'), 'idle'],
        }
        return h(
          'div',
          { className: 'sa-page' },
          h(
            'div',
            { className: 'sa-card' },
            h(
              'div',
              { className: 'sa-card-head' },
              h('div', null, h('h3', { className: 'sa-card-title' }, t('审计记录')), h('p', { className: 'sa-card-sub' }, t('只记录分身自动做过的操作，以及任务状态变化。'))),
              h(Badge, { tone: 'idle' }, `${entries.length} ${t('条')}`),
            ),
            entries.length === 0
              ? h('div', { className: 'sa-empty' }, t('还没有自动操作记录。'))
              : h(
                  'div',
                  { className: 'sa-timeline' },
                  entries.map((entry) => {
                    const meta = labels[entry.kind] || [t('事件'), 'idle']
                    return h(
                      'div',
                      { key: entry.id || `${entry.at}-${entry.kind}`, className: 'sa-timeline-item' },
                      h('div', { className: 'sa-time' }, fmtDateTime(entry.at, data.timezone)),
                      h(
                        'div',
                        { className: 'sa-timeline-body' },
                        h(
                          'div',
                          { className: 'sa-timeline-meta' },
                          h(Badge, { tone: meta[1] }, meta[0]),
                          entry.projectId ? h('span', null, projectName(entry.projectId)) : null,
                          entry.ruleId ? h('span', { className: 'sa-hint' }, `规则 ${entry.ruleId}`) : null,
                        ),
                        h('div', { className: 'sa-timeline-text' }, entry.text),
                        entry.sessionId ? h('div', { className: 'sa-actions', style: { marginTop: 5 } }, h(Btn, { small: true, onClick: () => openTaskSession(entry.sessionId) }, t('打开会话'))) : null,
                      ),
                    )
                  }),
                ),
          ),
        )
      }

      function renderSettings() {
        if (!settingsForm) {
          return h('div', { className: 'sa-page' }, h('div', { className: 'sa-loading' }, h('span', { className: 'sa-spinner' }), t('加载中…')))
        }
        const field = (label, control, hint = '') =>
          h(
            'div',
            { className: 'sa-field' },
            h('label', null, label),
            control,
            hint ? h('div', { className: 'sa-hint' }, hint) : null,
          )
        const timezones = ['Australia/Perth', 'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Singapore', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Los_Angeles', 'UTC']
        return h(
          'div',
          { className: 'sa-page' },
          h(
            'div',
            { className: 'sa-card' },
            h('h3', { className: 'sa-card-title' }, t('设置')),
            h('p', { className: 'sa-card-sub' }, t('分身的运行方式与数据保留。')),
            h(
              'div',
              { className: 'sa-settings-grid', style: { marginTop: 14 } },
              field(
                t('每日总结时间'),
                h('input', { className: 'sa-input', 'aria-label': t('每日总结时间'), type: 'time', value: settingsForm.summaryTime, onChange: (event) => setSettingsForm({ ...settingsForm, summaryTime: event.target.value }) }),
                t('按此时区每天生成今日总结；如果 DSH 当时没运行，下次启动后会补生成。'),
              ),
              field(
                t('时区'),
                h(
                  'div',
                  null,
                  h('input', {
                    className: 'sa-input',
                    'aria-label': t('时区'),
                    list: 'sa-timezone-list',
                    value: settingsForm.timezone,
                    onChange: (event) => setSettingsForm({ ...settingsForm, timezone: event.target.value }),
                  }),
                  h('datalist', { id: 'sa-timezone-list' }, timezones.map((zone) => h('option', { key: zone, value: zone }))),
                ),
                t('必须是 IANA 时区名，例如 Australia/Perth。'),
              ),
              h(
                'div',
                { className: 'sa-field' },
                h('label', null, t('自动生成每日总结')),
                h(
                  'label',
                  { className: 'sa-check' },
                  h('input', { type: 'checkbox', checked: settingsForm.autoSummary === true, onChange: (event) => setSettingsForm({ ...settingsForm, autoSummary: event.target.checked }) }),
                  t('到达每日总结时间后自动运行'),
                ),
              ),
              field(
                t('数据保留天数'),
                h('input', { className: 'sa-input', 'aria-label': t('数据保留天数'), type: 'number', min: 7, max: 365, value: settingsForm.retentionDays, onChange: (event) => setSettingsForm({ ...settingsForm, retentionDays: event.target.value }) }),
                t('7 到 365 天。'),
              ),
              field(
                t('同时推进的任务数上限'),
                h('input', { className: 'sa-input', 'aria-label': t('同时推进的任务数上限'), type: 'number', min: 1, max: 6, value: settingsForm.maxConcurrent, onChange: (event) => setSettingsForm({ ...settingsForm, maxConcurrent: event.target.value }) }),
                t('同一个项目一次只推进一个任务；这里是全局上限。'),
              ),
              field(
                t('每日自动审批上限'),
                h('input', { className: 'sa-input', 'aria-label': t('每日自动审批上限'), type: 'number', min: 0, max: 500, value: settingsForm.maxAutoApprovalsPerDay, onChange: (event) => setSettingsForm({ ...settingsForm, maxAutoApprovalsPerDay: event.target.value }) }),
                t('超过这个数量后，审批会交还给你。'),
              ),
            ),
            h('div', { className: 'sa-actions', style: { marginTop: 16 } }, h(Btn, { kind: 'primary', onClick: saveSettings, disabled: busy !== '' }, t('保存设置'))),
          ),
          h(
            'div',
            { className: 'sa-card' },
            h('h3', { className: 'sa-card-title' }, t('数据')),
            h('p', { className: 'sa-card-sub' }, t('数据保存在本机，默认保留 90 天。')),
            h(
              'div',
              { className: 'sa-actions', style: { marginTop: 12 } },
              h(Btn, { onClick: exportData }, t('导出数据')),
              h(Btn, { kind: 'danger', onClick: resetData, disabled: busy !== '' }, t('清空数据')),
            ),
          ),
          h(
            'div',
            { className: 'sa-card' },
            h('h3', { className: 'sa-card-title' }, t('说明')),
            h('p', { className: 'sa-hint' }, `${t('模型服务')}：${data.capabilities?.llm ? t('服务可用') : t('未配置')}`),
            h('p', { className: 'sa-hint' }, t('默认使用 DSH 当前默认模型生成总结、候选规则和任务拆解；相关记录摘要会发送给该模型，并消耗模型配额。')),
            h('p', { className: 'sa-hint' }, t('中高风险操作、计划审批和澄清问题永远交给你确认；分身不绕过 DSH 的权限。')),
            h('p', { className: 'sa-hint' }, t('只有当 DSH 正在运行时，分身的记录、总结与托管才会工作。')),
          ),
        )
      }

    }

    const dicts = { en: EN, zh: ZH }

    return {
      inject: ['slots', 'locale', 'layout', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, dicts), 'smart-avatar: locale')
        const t = ctx.locale.bind(NS)
        const openSession = (sessionId) => {
          try {
            const workspace = ctx.uiWorkspace || ctx.get?.('uiWorkspace')
            if (workspace && typeof workspace.openSession === 'function') workspace.openSession(sessionId)
            if (ctx.layout && typeof ctx.layout.selectPanel === 'function') ctx.layout.selectPanel('conversation')
          } catch {
            // Navigation is a core convenience; the rest of the panel remains usable.
          }
        }
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            {
              name: 'sidebar.panellist',
              id: 'smart-avatar',
              order: 35,
              label: () => t('我的智能分身'),
            },
            NavIcon,
          ),
        )
        ctx.slots.inject('main', () =>
          ctx.slots.register(
            { name: 'main', key: 'smart-avatar' },
            () => h(PanelErrorBoundary, null, h(Panel, { t, openSession })),
          ),
        )
      },
    }
  },
})
