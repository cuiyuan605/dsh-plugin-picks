import {
  clip,
  localDateTimeString,
  normalizeKey,
  pathKeyOf,
  safeExcerpt,
  safeTimeZone,
  stableId,
  todayKey,
} from './util.js'
import { SAFE_RULE_TOOLS } from './risk.js'

function openTasks(state, limit = 14) {
  return Object.values(state.tasks)
    .filter((task) => ['planned', 'running', 'paused', 'blocked'].includes(task.status))
    .sort((left, right) => (right.updatedAt || 0) - (left.updatedAt || 0))
    .slice(0, limit)
}

function projectLines(projects) {
  return projects
    .filter((project) => !project.excluded)
    .slice(0, 40)
    .map((project) => `- ${project.name} | id: ${project.id} | path: ${project.path}`)
    .join('\n')
}

function factsForDay(state, date) {
  const day = state.days[date]
  if (!day) return '今天还没有记录到活动。'
  const projects = Object.values(day.projects || {})
  if (projects.length === 0) return '今天还没有记录到活动。'
  const parts = []
  for (const project of projects) {
    const sessions = Object.values(project.sessions || {})
    const lines = []
    for (const session of sessions.slice(0, 8)) {
      const bits = []
      if (session.userCount) bits.push(`用户消息 ${session.userCount}`)
      if (session.assistantCount) bits.push(`回复 ${session.assistantCount}`)
      if (session.turns) bits.push(`回合 ${session.turns}`)
      if (session.approvals) bits.push(`审批 ${session.approvals}`)
      if (session.questions) bits.push(`问答 ${session.questions}`)
      if (session.errors) bits.push(`错误 ${session.errors}`)
      if (session.lastUser) lines.push(`  - ${session.title || '会话'}：最近请求「${session.lastUser}」${bits.length ? `（${bits.join('，')}）` : ''}`)
    }
    if (lines.length > 0) parts.push(`- ${project.name || '项目'}\n${lines.join('\n')}`)
  }
  return parts.join('\n') || '今天已记录到活动，但尚无摘要。'
}

export function plannerContext(state, now = Date.now()) {
  const settings = state.settings
  const timezone = safeTimeZone(settings.timezone)
  return {
    timezone,
    now,
    today: todayKey(timezone, now),
    projects: Object.values(state.projects).filter((project) => !project.excluded),
  }
}

export function buildPlannerRequest(state, input, now = Date.now()) {
  const { timezone, today, projects } = plannerContext(state, now)
  const managed = state.settings.managed === true
  const enabledGuidance = Object.values(state.rules)
    .filter((rule) => rule.kind === 'guidance' && rule.status === 'enabled')
    .slice(0, 12)
  const messages = state.chat.messages.slice(-10)
  const history = messages
    .map((message) => `${message.role === 'user' ? '用户' : message.role === 'assistant' ? '分身' : '系统'}：${clip(String(message.text || ''), 360)}`)
    .join('\n')
  const pending = state.chat.pending
  const pendingBlock = pending
    ? [
        '【待补充的任务请求】',
        `最初请求：${clip(pending.request, 1200)}`,
        pending.answers?.length ? `用户已补充：\n${pending.answers.map((answer) => `- ${clip(answer, 600)}`).join('\n')}` : '用户尚未补充。',
        '如果用户当前这句话补足了信息，请输出可以创建的任务并设置 needsInfo=false、abandonPending=false。',
        '如果仍然缺少关键信息，请继续提出最多 1-2 个问题，设置 needsInfo=true。',
        '如果用户明确取消或转去谈完全不同的新任务，请设置 abandonPending=true；新任务仍放在 tasks 中。',
      ].join('\n')
    : '没有待补充的任务请求。'
  const tasks = openTasks(state)
  const activeTaskLines = tasks
    .map((task) => `- ${task.title}（${state.projects[task.projectId]?.name || '未知项目'}，${task.status}）`)
    .join('\n')
  const system = [
    '你是“我的智能分身”，在 DeepSeek Harness（DSH）里帮助用户管理今天要做的事。',
    '你只负责对话、澄清、规划和说明；真正执行由宿主派发到项目会话来推进。不要声称你已经修改了文件、运行了命令或完成了任务。',
    '',
    '当前时间与项目范围：',
    `- 时间：${localDateTimeString(timezone, now)}，时区 ${timezone}`,
    `- 今天：${today}`,
    '- 可用项目（projectId 只能从下面选择，绝不能编造）：',
    projectLines(projects) || '（当前没有可用项目）',
    '',
    '当前托管状态：' + (managed ? '已开启。新任务会在拆解后自动派发，低风险步骤自动推进，中高风险与规则外的操作仍会停下来问用户。' : '未开启（关闭）。新任务只会保存计划并排队，不会自动开始；回复里应说明需要开启托管模式。'),
    '',
    '用户已确认的回复偏好：',
    enabledGuidance.length
      ? enabledGuidance.map((rule) => `- ${rule.instruction || rule.description || rule.title}`).join('\n')
      : '（暂无）',
    '',
    '今天已经记录到的概况（仅供回答用户关于进展的问题，不要编造未记录的成果）：',
    factsForDay(state, today),
    '',
    '当前未结束的任务（避免重复创建同一件事）：',
    activeTaskLines || '（暂无）',
    '',
    pendingBlock,
    '',
    '规则：',
    '1. 当用户是在交代任务时，提取标题、所属项目、截止日期、优先级、验收标准、限制，并拆成 1-6 个可顺序执行的子任务。子任务要是具体动作，写清完成标志。',
    '2. 只有当项目无法判断、目标明显不可执行或关键约束缺失时才提问。只问最关键的 1-2 个问题，不要为了凑字段而追问。',
    '3. 如果用户只是咨询、闲聊或询问进展，tasks 必须为空数组。',
    '4. 如果一句话里有多个明确项目上的任务，可输出多个 task，每个 task 只能对应一个项目。跨项目但拆分不明确时先问。',
    '5. 不创建与现有未结束任务重复的任务，除非用户明确要求再次执行。',
    '6. 回复使用中文，简洁直接，不输出 Markdown 代码块，不使用表情符号。',
    '7. 只输出一个 JSON 对象，不要输出任何其他文字。结构如下：',
    JSON.stringify(
      {
        reply: '给用户的回复',
        needsInfo: false,
        abandonPending: false,
        questions: [],
        tasks: [
          {
            title: '任务标题',
            projectId: 'p_xxx',
            due: 'YYYY-MM-DD 或空字符串',
            priority: 'high | medium | low',
            acceptance: '可以检查的验收标准',
            constraints: '限制；没有则为空字符串',
            subtasks: [{ title: '子任务标题', detail: '具体做什么、完成标志是什么' }],
          },
        ],
      },
      null,
      2,
    ),
  ].join('\n')
  const prompt = [
    history ? `【最近对话】\n${history}\n` : '',
    '【用户现在说】',
    String(input || '').slice(0, 6000),
  ]
    .filter(Boolean)
    .join('\n')
  return { system, prompt, context: { timezone, today, projects } }
}

export function normalizePlannerResult(raw, state, now = Date.now()) {
  const context = plannerContext(state, now)
  const value = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const projects = context.projects
  const projectById = new Map(projects.map((project) => [project.id, project]))
  const projectByPath = new Map(projects.map((project) => [pathKeyOf(project.path), project]))
  const projectByName = new Map(projects.map((project) => [normalizeKey(project.name), project]))
  const existingTitles = new Set(
    Object.values(state.tasks)
      .filter((task) => ['planned', 'running', 'paused', 'blocked'].includes(task.status))
      .map((task) => normalizeKey(task.title)),
  )
  const questions = Array.isArray(value.questions)
    ? value.questions.map((question) => clip(question, 300)).filter(Boolean).slice(0, 4)
    : []
  const invalidNotes = []
  const duplicateNotes = []
  const tasks = []
  for (const item of Array.isArray(value.tasks) ? value.tasks.slice(0, 8) : []) {
    if (!item || typeof item !== 'object') continue
    const title = clip(item.title, 120)
    if (!title) continue
    const wanted = item.projectId || item.projectPath || item.project || ''
    const candidate = projectById.get(String(wanted)) ||
      projectByPath.get(pathKeyOf(wanted)) ||
      projectByName.get(normalizeKey(wanted))
    if (!candidate) {
      invalidNotes.push(`「${title}」没有匹配到可用项目`)
      continue
    }
    const key = normalizeKey(title)
    if (existingTitles.has(key)) {
      duplicateNotes.push(`「${title}」已存在`)
      continue
    }
    existingTitles.add(key)
    const priority = ['high', 'medium', 'low'].includes(item.priority) ? item.priority : 'medium'
    const due = /^\d{4}-\d{2}-\d{2}$/.test(String(item.due || '')) ? String(item.due) : ''
    const acceptance = clip(item.acceptance, 400)
    const constraints = clip(item.constraints, 500)
    const rawSubtasks = Array.isArray(item.subtasks) ? item.subtasks.slice(0, 6) : []
    const subtasks = rawSubtasks
      .map((subtask, index) => {
        if (!subtask || typeof subtask !== 'object') return null
        const subTitle = clip(subtask.title, 120)
        if (!subTitle) return null
        return {
          id: stableId('s', `${title}:${subTitle}:${index}`),
          title: subTitle,
          detail: clip(subtask.detail, 500),
          status: 'pending',
        }
      })
      .filter(Boolean)
    if (subtasks.length === 0) {
      subtasks.push({
        id: stableId('s', `${title}:only`),
        title,
        detail: clip(acceptance || title, 500),
        status: 'pending',
      })
    }
    tasks.push({
      title,
      projectId: candidate.id,
      due,
      priority,
      acceptance: acceptance || '任务目标可以清楚说明并验证。',
      constraints,
      subtasks,
    })
  }
  let reply = clip(value.reply, 2000)
  if (!reply) {
    reply = tasks.length > 0
      ? `已整理 ${tasks.length} 个任务，共 ${tasks.reduce((sum, task) => sum + task.subtasks.length, 0)} 个子任务。`
      : '我暂时没有从这句话里识别到需要创建的任务。'
  }
  if (invalidNotes.length > 0) reply += `\n需要补充：${invalidNotes.join('；')}。`
  if (duplicateNotes.length > 0) reply += `\n已跳过：${duplicateNotes.join('；')}。`
  const needsInfo = value.needsInfo === true || questions.length > 0 || (invalidNotes.length > 0 && tasks.length === 0)
  return {
    reply,
    needsInfo,
    abandonPending: value.abandonPending === true,
    questions,
    tasks,
    invalidNotes,
    duplicateNotes,
    context,
  }
}

export function buildSummaryRequest(state, date) {
  const timezone = safeTimeZone(state.settings.timezone)
  const day = state.days[date]
  const lines = []
  lines.push(`日期：${date}（时区 ${timezone}）`)
  if (!day || !day.projects || Object.keys(day.projects).length === 0) {
    lines.push('活动：无')
  } else {
    for (const project of Object.values(day.projects)) {
      const sessions = Object.values(project.sessions || {})
      if (sessions.length === 0) continue
      lines.push(`项目：${project.name || '未命名项目'}`)
      for (const session of sessions.slice(0, 12)) {
        const toolText = Object.entries(session.tools || {})
          .sort((left, right) => right[1] - left[1])
          .slice(0, 8)
          .map(([name, count]) => `${name}×${count}`)
          .join('、')
        lines.push(
          `- 会话「${session.title || '未命名'}」：用户消息 ${session.userCount || 0} 次，助手回复 ${session.assistantCount || 0} 次，回合 ${session.turns || 0} 次，审批 ${session.approvals || 0} 次，问答 ${session.questions || 0} 次，错误 ${session.errors || 0} 次${toolText ? `；工具：${toolText}` : ''}`,
        )
        if (session.lastUser) lines.push(`  最近请求：${safeExcerpt(session.lastUser, 240)}`)
        if (session.lastAssistant) lines.push(`  最近回复：${safeExcerpt(session.lastAssistant, 300)}`)
      }
    }
  }
  const todayTasks = Object.values(state.tasks).filter((task) => {
    const stamp = task.completedAt || task.updatedAt || task.createdAt || 0
    return todayKey(timezone, stamp) === date
  })
  const taskLines = todayTasks.slice(0, 20).map((task) => {
    const done = (task.subtasks || []).filter((subtask) => subtask.status === 'done').length
    return `- ${task.title}（${task.status}，${done}/${task.subtasks?.length || 0} 步，${state.projects[task.projectId]?.name || '未知项目'}）`
  })
  if (taskLines.length > 0) {
    lines.push('', '分身管理的任务：', ...taskLines)
  }
  const system = [
    '你是“我的智能分身”的日报撰写助手。根据给定事实，写一份简短、可信的中文工作总结。',
    '要求：',
    '1. 只使用提供的事实。未记录、未完成、失败的内容绝不能写成成功。',
    '2. 不使用夸张语气，不编造工具执行结果、文件改动量或承诺。',
    '3. 使用简短的 Markdown 段落和小标题：## 今日概览、## 项目进展、## 待处理与阻塞、## 下一步建议。',
    '4. 项目进展按项目归并，不要逐条复述统计数字。待处理只列真实存在的阻塞、等待审批、失败任务或未完成子任务。',
    '5. 如果没有活动，就直说今天尚未记录到活动，并给出下一步建议。',
    '6. 控制在 500 个中文字左右。',
  ].join('\n')
  return { system, prompt: lines.join('\n') }
}

export function buildHabitRequest(state) {
  const projectNames = new Map(Object.values(state.projects).map((project) => [project.id, project.name]))
  const approvalLines = state.habits.approvals.recent.slice(-60).reverse().map((entry) => {
    return `- ${entry.at ? new Date(entry.at).toISOString().slice(0, 10) : ''} ${entry.toolName || '未知工具'}，${entry.riskLevel || 'medium'}，结果=${entry.outcome || '未知'}，项目=${projectNames.get(entry.projectId) || '未知'}，来源=${entry.by === 'avatar' ? '分身自动' : '用户'}：${clip(entry.detail || '', 180)}`
  })
  const questionLines = state.habits.questions.recent.slice(-30).reverse().map((entry) => {
    const questions = Array.isArray(entry.questions) ? entry.questions : []
    const answers = Array.isArray(entry.answers) ? entry.answers : []
    const q = questions.map((item) => clip(item.question || '', 160)).join(' / ')
    const a = answers.map((item) => `${clip(item.id || '', 40)}=${(item.selected || []).join('、')}${item.custom ? `（自定义：${clip(item.custom, 100)}）` : ''}`).join('；')
    return `- 问答：${q || clip(entry.summary || '', 200)} → ${a || '未记录答案'}`
  })
  const userLines = state.habits.userSamples.slice(-80).reverse().map((entry) => `- ${clip(entry.text || '', 240)}`)
  const existing = Object.values(state.rules).map((rule) => `- [${rule.kind}/${rule.status}] ${rule.title}${rule.instruction ? `：${clip(rule.instruction, 140)}` : ''}`)
  const system = [
    '你是“我的智能分身”的习惯分析器。你根据用户在 DSH 里的真实行为样本，提炼“需要用户确认”的规则建议。',
    '规则分两类：',
    '- guidance：沟通风格、工作方式、任务拆解粒度、汇报习惯等，给出可直接执行的 instruction。',
    '- approval：建议自动放行某类工具审批。只有当历史样本明确支持，且只涉及低风险时才提出；maxRisk 必须是 "low"；tools 只能从 read, glob, grep, write, edit, pwsh, bash 中选择。',
    '绝不建议自动放行：删除、推送、发布、部署、安装依赖、网络请求、任意命令、凭据/权限变更，以及跨项目、跨工作区或工作区外访问。即使历史上多次批准过这类操作，也仍然保持人工确认。不要建议“所有工具都允许”。',
    '每条规则必须有不超过 3 条 evidence，evidence 引用具体事实（次数、工具、结果、用户原话），不能编造。',
    '避免与已有规则重复。证据不足就不要提出规则。最多提出 4 条。',
    '只输出一个 JSON 对象：{"rules":[{"kind":"guidance","title":"...","description":"...","instruction":"...","scopeProjectId":null,"evidence":["..."]},{"kind":"approval","title":"...","description":"...","tools":["read"],"maxRisk":"low","scopeProjectId":null,"evidence":["..."]}]}',
    '不要输出 Markdown 或 JSON 之外的文字。',
  ].join('\n')
  const prompt = [
    '【审批样本】',
    `统计：共 ${state.habits.approvals.total} 次`,
    approvalLines.join('\n') || '（暂无）',
    '',
    '【问答样本】',
    `统计：共 ${state.habits.questions.total} 次`,
    questionLines.join('\n') || '（暂无）',
    '',
    '【用户最近说的话（用于分析回复与工作习惯）】',
    userLines.join('\n') || '（暂无）',
    '',
    '【已有规则】',
    existing.join('\n') || '（暂无）',
    '',
    '可用项目（scopeProjectId 只能为 null 或下列 id）：',
    Object.values(state.projects).filter((project) => !project.excluded).slice(0, 30).map((project) => `- ${project.id} ${project.name}`).join('\n') || '（暂无）',
  ].join('\n')
  return { system, prompt }
}

function ruleFingerprint(rule) {
  const tools = Array.isArray(rule.tools) ? [...rule.tools].map((tool) => String(tool).toLowerCase()).sort().join(',') : ''
  return `${rule.kind}|${normalizeKey(rule.title)}|${normalizeKey(rule.instruction || '')}|${tools}|${rule.scopeProjectId || ''}`
}

export function normaliseRulesResult(raw, state, now = Date.now()) {
  const value = raw && typeof raw === 'object' ? raw : {}
  const projects = new Set(Object.values(state.projects).filter((project) => !project.excluded).map((project) => project.id))
  const knownFingerprints = new Set(Object.values(state.rules).map((rule) => rule.fingerprint || ruleFingerprint(rule)))
  const rules = []
  const all = []
  for (const candidate of Array.isArray(value.rules) ? value.rules.slice(0, 4) : []) {
    if (!candidate || typeof candidate !== 'object') continue
    const kind = candidate.kind === 'approval' ? 'approval' : candidate.kind === 'guidance' ? 'guidance' : ''
    if (!kind) continue
    const title = clip(candidate.title, 80)
    const description = clip(candidate.description, 300)
    if (!title || !description) continue
    let instruction = clip(candidate.instruction, 600)
    let tools = []
    if (kind === 'guidance' && !instruction) continue
    if (kind === 'approval') {
      tools = Array.isArray(candidate.tools)
        ? candidate.tools.map((tool) => String(tool).trim().toLowerCase()).filter((tool) => SAFE_RULE_TOOLS.includes(tool))
        : []
      tools = [...new Set(tools)]
      if (tools.length === 0) continue
      instruction = ''
    }
    const scopeProjectId = candidate.scopeProjectId && projects.has(candidate.scopeProjectId) ? candidate.scopeProjectId : null
    const evidence = Array.isArray(candidate.evidence)
      ? candidate.evidence.map((line) => clip(line, 260)).filter(Boolean).slice(0, 3)
      : []
    if (kind === 'approval' && /跨项目|跨工作区|工作区外|工作区之外|cross[- ]?workspace|outside (?:the )?workspace|任意路径/i.test(`${title} ${description} ${instruction} ${evidence.join(' ')}`)) {
      continue
    }
    const rule = {
      id: stableId('r', `${kind}:${title}:${now}:${rules.length}`),
      kind,
      title,
      description,
      instruction,
      tools,
      maxRisk: 'low',
      scopeProjectId,
      status: 'candidate',
      source: 'history',
      evidence,
      fingerprint: '',
      createdAt: now,
      updatedAt: now,
      confirmedAt: null,
    }
    rule.fingerprint = ruleFingerprint(rule)
    if (knownFingerprints.has(rule.fingerprint)) continue
    knownFingerprints.add(rule.fingerprint)
    rules.push(rule)
    all.push(rule)
  }
  return { rules, rawRules: Array.isArray(value.rules) ? value.rules : [] }
}

export function enabledApprovalRules(state, projectId, toolName) {
  return Object.values(state.rules).filter((rule) =>
    rule.kind === 'approval' &&
    rule.status === 'enabled' &&
    rule.confirmedAt &&
    (rule.scopeProjectId === null || rule.scopeProjectId === projectId) &&
    Array.isArray(rule.tools) &&
    rule.tools.map((tool) => String(tool).toLowerCase()).includes(String(toolName).toLowerCase()),
  )
}

export function describeToastForReply(reply, createdTasks, managed) {
  if (createdTasks.length === 0) return reply
  if (managed) return reply
  const names = createdTasks.map((task) => task.title).join('、')
  const note = `托管模式当前关闭，已保存计划并排队：${names}。开启托管后会开始派发。`
  return reply.includes('托管') ? reply : `${reply}\n${note}`
}
