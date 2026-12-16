import crypto from 'node:crypto'
import path from 'node:path'
import { addAudit, createDefaultState, ensureProjectShape } from './store.js'
import {
  SAFE_RULE_TOOLS,
  classifyRisk,
  riskToText,
  ruleMatchesTool,
  toolApprovalSummary,
} from './risk.js'
import {
  buildHabitRequest,
  buildPlannerRequest,
  buildSummaryRequest,
  enabledApprovalRules,
  normalizePlannerResult,
  normaliseRulesResult,
} from './planner.js'
import {
  clip,
  localParts,
  messageText,
  makeId,
  normaliseTimeOfDay,
  normalizeKey,
  pathKeyOf,
  safeExcerpt,
  safeTimeZone,
  stableId,
  todayKey,
} from './util.js'

const ACTIVE_TASK_STATUSES = new Set(['planned', 'running', 'paused', 'blocked'])
const EMPTY_SUMMARY = '## 今日概览\n今天尚未记录到活动。'
const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'this', 'that', 'into', 'your', 'you', 'task', 'todo',
  'the', 'and', '一个', '这个', '那个', '任务', '今天', '进行', '继续', '完成', '处理', '相关', '项目', '需要', '可以',
])

function pathWithin(target, root) {
  if (!target || !root) return false
  const targetKey = pathKeyOf(target)
  const rootKey = pathKeyOf(root)
  return targetKey === rootKey || targetKey.startsWith(`${rootKey}${path.sep}`)
}

function projectBasePaths(project) {
  const values = [{ path: project.path, pathKey: project.pathKey }]
  for (const alias of project.aliases || []) {
    if (alias && alias.path) values.push({ path: alias.path, pathKey: alias.pathKey || pathKeyOf(alias.path) })
  }
  return values
}

function tokensOf(text) {
  const value = String(text || '').toLowerCase()
  const tokens = new Set()
  for (const match of value.matchAll(/[a-z0-9][a-z0-9_.-]{2,}/g)) {
    const token = match[0].replace(/^[._-]+|[._-]+$/g, '')
    if (token && !STOPWORDS.has(token)) tokens.add(token)
  }
  for (const match of value.matchAll(/[\u4e00-\u9fff]{2,}/g)) {
    const run = match[0]
    for (let index = 0; index < run.length - 1; index += 1) {
      const token = run.slice(index, index + 2)
      if (!STOPWORDS.has(token)) tokens.add(token)
    }
  }
  return tokens
}

function overlapScore(left, right) {
  const a = tokensOf(left)
  const b = tokensOf(right)
  let count = 0
  for (const token of a) if (b.has(token)) count += 1
  return count
}

function subjectText(task) {
  return [
    task.title,
    task.acceptance,
    ...(task.subtasks || []).map((subtask) => `${subtask.title} ${subtask.detail || ''}`),
  ].join(' ')
}

function answerText(answers) {
  if (!Array.isArray(answers)) return ''
  return answers
    .map((answer) => {
      const selected = Array.isArray(answer.selected) ? answer.selected.map((item) => clip(item, 120)).join('、') : ''
      const custom = answer.custom ? clip(answer.custom, 160) : ''
      return [selected, custom].filter(Boolean).join(' / ')
    })
    .filter(Boolean)
    .join('；')
}

function questionSummary(questions) {
  if (!Array.isArray(questions)) return ''
  return questions
    .map((question) => clip(question.question || question.header || '', 200))
    .filter(Boolean)
    .join(' / ')
}

function cleanHumanText(raw) {
  const value = String(raw ?? '').replace(/<system-reminder>[\s\S]*?<\/system-reminder>/gi, ' ').trim()
  if (!value) return ''
  if (/^<system-reminder>/i.test(value)) return ''
  if (/^(?:Time sampled while preparing|Elapsed since the preceding model-visible message|Current DeepSeek Harness implementation checkout|Current DeepSeek Harness Web GUI URL|Browser time zone for this request|The following information describes your current session|Current working directory:|Current time:|A skill is a reusable set|The user changed (?:the )?(?:approval|permission|model|sandbox|plan) (?:policy|mode))/i.test(value)) return ''
  return value
}

const UNSAFE_APPROVAL_TEXT = /跨项目|跨工作区|工作区外|工作区之外|cross[- ]?workspace|outside (?:the )?workspace|任意路径/i

function unsafeApprovalRule(rule) {
  if (!rule || rule.kind !== 'approval') return false
  return UNSAFE_APPROVAL_TEXT.test(`${rule.title || ''} ${rule.description || ''} ${(rule.evidence || []).join(' ')}`)
}

export class SmartAvatarRuntime {
  constructor({ ctx, store, llm, logger }) {
    this.ctx = ctx
    this.store = store
    this.llm = llm
    this.logger = logger
    this.disposed = false
    this.running = new Map()
    this.pendingApprovals = new Map()
    this.pendingQuestions = new Map()
    this.approvalAsked = new Map()
    this.autoMarkers = new Map()
    this.toolCalls = new Map()
    this.listenerDisposers = []
    this.timer = null
    this.debounceTimer = null
    this.clockTimer = null
    this.startupTimers = []
    this.tickChain = Promise.resolve()
    this.tickQueued = false
    this.summaryBusy = false
    this.analysisBusy = false
    this.backfillBusy = false
    this.summaryAttempts = new Map()
    this.lastPruneDay = ''
    this.startedAt = Date.now()
  }

  get state() {
    return this.store.state
  }

  get settings() {
    return this.store.state.settings
  }

  log(level, message) {
    try {
      this.logger?.[level]?.(`[smart-avatar] ${message}`)
    } catch {
      // Logging must never stop the feature.
    }
  }

  cleanStoredUserSamples() {
    const samples = this.state.habits.userSamples
    if (!Array.isArray(samples) || samples.length === 0) return
    const cleaned = []
    const seen = new Set()
    for (const entry of samples) {
      const text = safeExcerpt(cleanHumanText(entry?.text), 320)
      if (!text) continue
      const key = `${entry?.sessionId || ''}|${text}`
      if (seen.has(key)) continue
      seen.add(key)
      cleaned.push({ ...entry, text })
    }
    if (cleaned.length !== samples.length || cleaned.some((entry, index) => entry.text !== samples[index]?.text)) {
      this.state.habits.userSamples = cleaned
      this.store.markDirty()
    }
  }

  sanitizeStoredRules() {
    let changed = false
    for (const rule of Object.values(this.state.rules)) {
      if (rule.status === 'candidate' && unsafeApprovalRule(rule)) {
        rule.status = 'rejected'
        rule.updatedAt = Date.now()
        changed = true
      }
    }
    if (changed) this.store.markDirty()
  }

  async start() {
    this.cleanStoredUserSamples()
    this.sanitizeStoredRules()
    this.registerProjects()
    this.touchLiveSessions()
    await this.reconcileInterruptedTasks()
    this.registerListeners()
    await this.syncLiveTodos()
    this.syncGoalsFromLiveAgents()

    this.timer = setInterval(() => {
      if (this.disposed) return
      this.requestTick('interval')
      void this.checkDailySummary()
      this.maybePrune()
    }, 30_000)
    this.timer.unref?.()

    this.startupTimers.push(setTimeout(() => {
      if (this.disposed) return
      void this.backfillHistory().then(() => {
        if (!this.disposed) return this.maybeAnalyzeRules({ auto: true })
        return undefined
      })
    }, 5000))
    this.startupTimers.push(setTimeout(() => {
      if (this.disposed) return
      void this.checkDailySummary()
      this.requestTick('startup')
    }, 1800))
    for (const timer of this.startupTimers) timer.unref?.()
    this.store.markDirty()
  }

  stop() {
    this.disposed = true
    if (this.timer) clearInterval(this.timer)
    if (this.debounceTimer) clearTimeout(this.debounceTimer)
    if (this.clockTimer) clearInterval(this.clockTimer)
    for (const timer of this.startupTimers) clearTimeout(timer)
    for (const dispose of this.listenerDisposers) {
      try { dispose() } catch { /* ignore */ }
    }
    this.listenerDisposers = []
  }

  registerListeners() {
    const on = (name, handler) => {
      const dispose = this.ctx.on(name, handler)
      if (typeof dispose === 'function') this.listenerDisposers.push(dispose)
    }
    on('session/event', (session, event) => {
      try {
        this.onSessionEvent(session, event)
      } catch (error) {
        this.log('warn', `session event failed: ${String(error?.stack || error)}`)
      }
    })
    on('approval/request', (request, next) => this.onApprovalRequest(request, next))
    on('user-questions/request', (request, next) => this.onQuestionRequest(request, next))
    on('goal/changed', (payload) => {
      try {
        this.syncGoalEvent(payload?.agent, payload?.change)
      } catch (error) {
        this.log('warn', `goal sync failed: ${String(error?.stack || error)}`)
      }
    })
    on('agent/status', (payload) => {
      if (payload?.agent && this.isRootSession(payload.agent.session)) {
        this.syncGoalForAgent(payload.agent)
      }
    })
  }

  // ---------------------------------------------------------------------------
  // Projects and session metadata
  // ---------------------------------------------------------------------------

  workspaceList() {
    try {
      return this.ctx.get('workspaceRegistry')?.list?.() ?? []
    } catch {
      return []
    }
  }

  findEnclosingWorkspace(target) {
    let best = null
    let bestLength = -1
    for (const workspace of this.workspaceList()) {
      if (!pathWithin(target, workspace.path)) continue
      const length = pathKeyOf(workspace.path).length
      if (length > bestLength) {
        best = workspace
        bestLength = length
      }
    }
    return best
  }

  findProjectByPath(target) {
    let best = null
    let bestLength = -1
    for (const project of Object.values(this.state.projects)) {
      for (const base of projectBasePaths(project)) {
        if (!pathWithin(target, base.path)) continue
        const length = base.pathKey.length
        if (length > bestLength) {
          best = project
          bestLength = length
        }
      }
    }
    return best
  }

  findProjectExact(target) {
    if (!target) return null
    const key = pathKeyOf(target)
    for (const project of Object.values(this.state.projects)) {
      if (projectBasePaths(project).some((base) => base.pathKey === key)) return project
    }
    return null
  }

  createProjectRecord({ basePath, name, workspaceId, aliasOf = null }) {
    const resolved = path.resolve(basePath)
    const id = stableId('p', pathKeyOf(resolved))
    const now = Date.now()
    const project = {
      id,
      name: name || path.basename(resolved) || '未命名项目',
      path: resolved,
      pathKey: pathKeyOf(resolved),
      workspaceId: workspaceId || '',
      aliases: [],
      excluded: false,
      managed: false,
      createdAt: now,
      updatedAt: now,
      ...(aliasOf ? { mergedFrom: aliasOf } : {}),
    }
    this.state.projects[id] = project
    ensureProjectShape(project)
    this.store.markDirty()
    return project
  }

  registerProjects() {
    for (const workspace of this.workspaceList()) {
      const existing = this.findProjectExact(workspace.path)
      if (existing) {
        if (!existing.workspaceId) {
          existing.workspaceId = workspace.id
          existing.updatedAt = Date.now()
        }
        continue
      }
      this.createProjectRecord({ basePath: workspace.path, name: workspace.title, workspaceId: workspace.id })
    }
  }

  ensureProjectForPath(cwd, preferredName) {
    if (!cwd) return null
    const resolved = path.resolve(String(cwd))
    const workspace = this.findEnclosingWorkspace(resolved)
    if (workspace) {
      const existing = this.findProjectExact(workspace.path)
      if (existing) return existing
      return this.createProjectRecord({
        basePath: workspace.path,
        name: preferredName || workspace.title,
        workspaceId: workspace.id,
      })
    }
    const existing = this.findProjectByPath(resolved)
    if (existing) return existing
    return this.createProjectRecord({ basePath: resolved, name: preferredName })
  }

  sessionCwd(session) {
    try {
      const direct = session?.header?.cwd
      if (direct) return direct
      return this.ctx.get('workingDirectory')?.get?.(session) || ''
    } catch {
      return ''
    }
  }

  sessionDirectory(session) {
    try {
      const current = this.ctx.get('workingDirectory')?.get?.(session)
      if (current) return current
    } catch {
      // Fall back to the recorded header directory.
    }
    return this.sessionCwd(session)
  }

  isRootSession(session) {
    const origin = session?.header?.origin
    return origin !== 'subagent' && origin !== 'side'
  }

  sessionTitleFor(session, fallbackId = '') {
    const id = session?.id || fallbackId
    const known = id ? this.state.sessions[id]?.title : ''
    if (known) return known
    try {
      const title = this.ctx.get('sessionTitle')?.get?.(session)?.title
      if (title) return title
    } catch {
      // fall through to the short id
    }
    return clip(String(id || '未命名会话'), 24)
  }

  touchSession(session, eventTime = Date.now()) {
    if (!session?.id) return null
    if (!this.isRootSession(session)) return null
    const cwd = this.sessionCwd(session)
    if (!cwd) return this.state.sessions[session.id] || null
    const project = this.ensureProjectForPath(cwd)
    if (!project) return null
    if (project.excluded) {
      const old = this.state.sessions[session.id]
      if (old) {
        delete this.state.sessions[session.id]
        this.store.markDirty()
      }
      return null
    }
    const now = Date.now()
    const title = this.sessionTitleFor(session, session.id)
    let meta = this.state.sessions[session.id]
    if (!meta) {
      meta = {
        id: session.id,
        projectId: project.id,
        title,
        cwd,
        origin: session.header.origin || '',
        createdAt: session.header.createdAt || now,
        lastActiveAt: eventTime,
        lastAssistantText: '',
        lastUser: '',
        todos: [],
      }
      this.state.sessions[session.id] = meta
    } else {
      meta.projectId = project.id
      meta.title = title || meta.title
      meta.cwd = cwd
      meta.origin = session.header.origin || meta.origin || ''
      meta.lastActiveAt = Math.max(Number(meta.lastActiveAt || 0), eventTime)
    }
    return meta
  }

  touchLiveSessions() {
    try {
      for (const session of this.ctx.get('sessions')?.list?.() ?? []) {
        if (this.isRootSession(session)) this.touchSession(session)
      }
    } catch (error) {
      this.log('warn', `could not inspect live sessions: ${String(error?.message || error)}`)
    }
  }

  // ---------------------------------------------------------------------------
  // Today's activity
  // ---------------------------------------------------------------------------

  ensureDay(date) {
    let day = this.state.days[date]
    if (!day || typeof day !== 'object') {
      day = { items: [], projects: {} }
      this.state.days[date] = day
    }
    if (!Array.isArray(day.items)) day.items = []
    if (!day.projects || typeof day.projects !== 'object') day.projects = {}
    return day
  }

  ensureDayProject(day, projectId) {
    if (!projectId) return null
    let project = day.projects[projectId]
    if (!project || typeof project !== 'object') {
      project = { sessions: {} }
      day.projects[projectId] = project
    }
    if (!project.sessions || typeof project.sessions !== 'object') project.sessions = {}
    project.name = this.state.projects[projectId]?.name || project.name || '项目'
    return project
  }

  ensureDaySession(day, projectId, sessionId, title) {
    const project = this.ensureDayProject(day, projectId)
    if (!project || !sessionId) return null
    let session = project.sessions[sessionId]
    if (!session || typeof session !== 'object') {
      session = {
        title: title || sessionId,
        lastAt: 0,
        userCount: 0,
        assistantCount: 0,
        tools: {},
        approvals: 0,
        questions: 0,
        turns: 0,
        errors: 0,
        lastUser: '',
        lastAssistant: '',
      }
      project.sessions[sessionId] = session
    }
    if (!session.tools || typeof session.tools !== 'object') session.tools = {}
    if (title) session.title = title
    return session
  }

  daySession(date, projectId, sessionId, title) {
    const day = this.ensureDay(date)
    return this.ensureDaySession(day, projectId, sessionId, title)
  }

  recordDayItem({ date, projectId, sessionId, kind, text, at = Date.now(), title, outcome }) {
    if (!projectId || this.state.projects[projectId]?.excluded) return null
    const day = this.ensureDay(date)
    if (sessionId) {
      const session = this.ensureDaySession(day, projectId, sessionId, title)
      if (session) session.lastAt = Math.max(Number(session.lastAt || 0), at)
      if (session && title) session.title = title
    }
    const item = {
      t: at,
      projectId,
      sessionId: sessionId || '',
      kind,
      text: safeExcerpt(text, 600),
      ...(outcome ? { outcome } : {}),
    }
    day.items.push(item)
    if (day.items.length > 1400) day.items = day.items.slice(-1400)
    return item
  }

  // ---------------------------------------------------------------------------
  // Event feed
  // ---------------------------------------------------------------------------

  onSessionEvent(session, event) {
    if (this.disposed || !session?.id || !event) return
    if (!this.isRootSession(session)) return
    if (event.type === 'session/title') {
      const title = clip(event.data?.title, 120)
      if (title) {
        const meta = this.state.sessions[session.id]
        if (meta) {
          meta.title = title
          this.store.markDirty()
        }
      }
      return
    }
    const at = Number(event.time) || Date.now()
    const meta = this.touchSession(session, at)
    if (!meta) return
    const project = this.state.projects[meta.projectId]
    if (!project || project.excluded) return
    const date = todayKey(this.settings.timezone, at)
    const title = meta.title

    if (event.type === 'user/message') {
      const message = event.data
      const sourceKind = message?.source?.kind
      if (sourceKind !== 'user') return
      const text = cleanHumanText(messageText(message?.content))
      if (!text) return
      if (this.running.has(session.id)) this.onHumanTakeover(session.id)
      const excerpt = safeExcerpt(text, 600)
      const entry = this.daySession(date, project.id, session.id, title)
      if (entry) {
        entry.userCount += 1
        entry.lastUser = excerpt
      }
      meta.lastUser = excerpt
      this.recordDayItem({ date, projectId: project.id, sessionId: session.id, kind: 'user', text: excerpt, at, title })
      this.recordUserSample(project.id, text, at, session.id)
      this.store.markDirty()
      return
    }

    if (event.type === 'assistant/message') {
      const text = messageText(event.data?.message?.content)
      if (!text.trim()) return
      const excerpt = safeExcerpt(text, 1000)
      const entry = this.daySession(date, project.id, session.id, title)
      if (entry) {
        entry.assistantCount += 1
        entry.lastAssistant = excerpt
      }
      meta.lastAssistantText = excerpt
      this.recordDayItem({ date, projectId: project.id, sessionId: session.id, kind: 'assistant', text: excerpt, at, title })
      this.store.markDirty()
      return
    }

    if (event.type === 'tool/call') {
      const callId = String(event.data?.callId || '')
      const toolName = String(event.data?.name || '')
      if (callId) {
        this.rememberToolCall(session.id, callId, toolName, event.data?.arguments)
      }
      const entry = this.daySession(date, project.id, session.id, title)
      if (entry && toolName) entry.tools[toolName] = (Number(entry.tools[toolName]) || 0) + 1
      this.store.markDirty()
      return
    }

    if (event.type === 'tool/result') {
      if (event.data?.error) {
        const entry = this.daySession(date, project.id, session.id, title)
        if (entry) entry.errors += 1
        this.store.markDirty()
      }
      return
    }

    if (event.type === 'turn/end') {
      const entry = this.daySession(date, project.id, session.id, title)
      const reasonKind = event.data?.reason?.kind || 'unknown'
      if (entry) {
        entry.turns += 1
        if (relayFailure(reasonKind, event.data?.reason)) entry.errors += 1
      }
      void this.handleTurnEnd(session, event).catch((error) => {
        this.log('warn', `turn-end handling failed: ${String(error?.stack || error)}`)
      })
      this.requestTick('turn-end')
      return
    }

    if (event.type === 'todo/write') {
      this.handleTodoWrite(session, event.data?.todos)
      return
    }

    if (event.type === 'approval/asked') {
      this.handleApprovalAsked(session, event.data, project.id)
      return
    }

    if (event.type === 'approval/decided') {
      this.handleApprovalDecided(session, event.data, project.id, at)
      return
    }
  }

  rememberToolCall(sessionId, callId, toolName, args) {
    this.toolCalls.set(`${sessionId}:${callId}`, {
      sessionId,
      callId,
      toolName,
      args,
      at: Date.now(),
    })
    if (this.toolCalls.size > 2500) {
      const oldest = this.toolCalls.keys().next().value
      if (oldest) this.toolCalls.delete(oldest)
    }
  }

  toolCall(sessionId, callId) {
    return callId ? this.toolCalls.get(`${sessionId}:${callId}`) : undefined
  }

  onHumanTakeover(sessionId) {
    const run = this.running.get(sessionId)
    if (!run) return
    this.running.delete(sessionId)
    const task = this.state.tasks[run.taskId]
    if (!task) return
    const subtask = task.subtasks?.find((item) => item.id === run.subtaskId)
    if (subtask && subtask.status === 'running') {
      subtask.status = 'pending'
      subtask.endedAt = null
      subtask.result = ''
    }
    task.paused = true
    task.pauseReason = 'takeover'
    task.status = 'paused'
    task.currentSubtaskId = null
    task.updatedAt = Date.now()
    task.lastError = '检测到你已经在任务会话中发消息，已自动暂停托管，避免和你同时操作。'
    task.sessionId = sessionId
    addAudit(this.state, {
      kind: 'task-paused',
      text: `检测到你介入「${task.title}」的会话，已暂停托管。`,
      taskId: task.id,
      sessionId,
      projectId: task.projectId,
    })
    this.appendChat('assistant', `我注意到你在任务「${task.title}」的会话里亲自发消息了，已自动暂停这个任务的后续步骤。你处理完后可以在任务页选择“恢复”。`, {
      notice: true,
      taskIds: [task.id],
    })
    this.store.markDirty()
  }

  // ---------------------------------------------------------------------------
  // Habits
  // ---------------------------------------------------------------------------

  recordUserSample(projectId, text, at = Date.now(), sessionId = '') {
    const sample = safeExcerpt(cleanHumanText(text), 320)
    if (!sample) return
    const samples = this.state.habits.userSamples
    const last = samples[samples.length - 1]
    if (last && last.text === sample && at - last.at < 60_000) return
    if (sessionId && samples.some((entry) => entry.sessionId === sessionId && entry.text === sample && Math.abs(Number(entry.at || 0) - at) < 86_400_000)) return
    samples.push({ at, projectId: projectId || '', sessionId, text: sample })
    if (samples.length > 200) samples.splice(0, samples.length - 200)
  }

  recordApprovalSample(entry) {
    const habits = this.state.habits.approvals
    if (entry.callId && habits.recent.some((existing) =>
      existing.sessionId === entry.sessionId &&
      existing.callId === entry.callId &&
      existing.toolName === entry.toolName &&
      Math.abs(Number(existing.at || 0) - Number(entry.at || 0)) < 60_000,
    )) return
    habits.total += 1
    const tool = entry.toolName || 'unknown'
    if (!habits.byTool[tool]) habits.byTool[tool] = { allowed: 0, rejected: 0, other: 0 }
    if (entry.outcome === 'allowed-once') habits.byTool[tool].allowed += 1
    else if (entry.outcome === 'rejected') habits.byTool[tool].rejected += 1
    else habits.byTool[tool].other += 1
    habits.recent.push(entry)
    if (habits.recent.length > 200) habits.recent.splice(0, habits.recent.length - 200)
  }

  recordQuestionSample(entry) {
    const habits = this.state.habits.questions
    habits.total += 1
    habits.recent.push(entry)
    if (habits.recent.length > 150) habits.recent.splice(0, habits.recent.length - 150)
  }

  handleApprovalAsked(session, data, projectId) {
    if (!session?.id || !this.isRootSession(session) || this.state.projects[projectId]?.excluded) return
    const callId = data?.callId ? String(data.callId) : ''
    const toolName = String(data?.toolName || '')
    const cached = this.toolCall(session.id, callId)
    const project = this.state.projects[projectId]
    const risk = classifyRisk(toolName, cached?.args, data?.reason, project?.path, this.sessionDirectory(session))
    const info = {
      id: String(data?.id || ''),
      sessionId: session.id,
      projectId,
      callId,
      toolName,
      reason: data?.reason || '',
      risk,
      at: Date.now(),
    }
    this.approvalAsked.set(info.id, info)
    if (this.approvalAsked.size > 500) {
      const oldest = this.approvalAsked.keys().next().value
      if (oldest) this.approvalAsked.delete(oldest)
    }
  }

  handleApprovalDecided(session, data, projectId, at) {
    const info = this.approvalAsked.get(String(data?.id || ''))
    if (!info) return
    this.approvalAsked.delete(info.id)
    const markerKey = `${info.sessionId}:${info.callId}:${info.toolName}`
    const marker = this.autoMarkers.get(markerKey)
    this.autoMarkers.delete(markerKey)
    const outcome = String(data?.outcome || 'unavailable')
    const entry = {
      at,
      projectId: info.projectId || projectId,
      sessionId: info.sessionId,
      toolName: info.toolName,
      callId: info.callId,
      riskLevel: info.risk.level,
      riskCategory: info.risk.category,
      outcome,
      by: marker ? 'avatar' : 'user',
      ruleId: marker?.ruleId || '',
      detail: safeExcerpt(info.reason || info.risk.summary || '', 240),
    }
    this.recordApprovalSample(entry)
    const sessionTitle = this.state.sessions[info.sessionId]?.title || clip(info.sessionId, 16)
    const meta = this.touchSession(session, at)
    if (meta) {
      const date = todayKey(this.settings.timezone, at)
      const dayEntry = this.daySession(date, info.projectId || projectId, info.sessionId, sessionTitle)
      if (dayEntry) dayEntry.approvals += 1
      const outcomeText = outcome === 'allowed-once' ? '允许' : outcome === 'rejected' ? '拒绝' : outcome === 'cancelled' ? '取消' : '未处理'
      this.recordDayItem({
        date,
        projectId: info.projectId || projectId,
        sessionId: info.sessionId,
        kind: 'approval',
        text: `${outcomeText}：${info.risk.summary || info.toolName}`,
        at,
        title: sessionTitle,
        outcome,
      })
    }
    this.store.markDirty()
  }

  // ---------------------------------------------------------------------------
  // Tool approvals
  // ---------------------------------------------------------------------------

  activeTaskForSession(sessionId) {
    for (const task of Object.values(this.state.tasks)) {
      if (task.sessionId === sessionId && task.status === 'running') return task
    }
    return null
  }

  approvalBudgetRemaining() {
    const date = todayKey(this.settings.timezone)
    const used = this.state.audits.filter((entry) =>
      entry.kind === 'approval-auto' && todayKey(this.settings.timezone, Number(entry.at || 0)) === date,
    ).length
    return Math.max(0, Number(this.settings.maxAutoApprovalsPerDay || 0) - used)
  }

  async onApprovalRequest(request, next) {
    if (this.disposed) return next()
    const agent = request?.agent
    const sessionId = agent?.id || ''
    const session = agent?.session || this.ctx.get('sessions')?.get?.(sessionId)
    if (!session || !this.isRootSession(session)) return next()
    const at = Date.now()
    const meta = this.touchSession(session, at)
    if (!meta) return next()
    const project = this.state.projects[meta.projectId]
    if (!project || project.excluded) return next()
    const task = this.activeTaskForSession(sessionId)
    const cached = this.toolCall(sessionId, request?.callId ? String(request.callId) : '')
    const risk = classifyRisk(request?.toolName, cached?.args, request?.reason, project.path, this.sessionDirectory(session))
    const markerKey = `${sessionId}:${request?.callId || ''}:${request?.toolName || ''}`
    const managed = this.settings.managed === true &&
      task &&
      task.paused !== true &&
      task.status === 'running' &&
      !request?.signal?.aborted
    if (managed && risk.level === 'low' && cached && request?.callId) {
      const rules = enabledApprovalRules(this.state, project.id, request.toolName)
        .filter((rule) => ruleMatchesTool(rule, request.toolName))
      if (rules.length > 0 && this.approvalBudgetRemaining() > 0) {
        const rule = rules[0]
        this.autoMarkers.set(markerKey, { ruleId: rule.id, at, taskId: task.id, sessionId, toolName: request.toolName })
        addAudit(this.state, {
          kind: 'approval-auto',
          text: `自动允许：${riskToText(risk.level)} · ${toolApprovalSummary(risk, request)}（规则：${rule.title}）`,
          taskId: task.id,
          sessionId,
          projectId: project.id,
          ruleId: rule.id,
          toolName: request.toolName,
          risk: risk.level,
        })
        this.store.markDirty()
        return 'allowed-once'
      }
    }
    if (!task) return next()
    const pendingId = `approval:${sessionId}:${request?.callId || crypto.randomUUID()}`
    this.pendingApprovals.set(pendingId, {
      id: pendingId,
      kind: 'approval',
      at,
      sessionId,
      sessionTitle: meta.title || clip(sessionId, 18),
      projectId: project.id,
      projectName: project.name,
      taskId: task.id,
      taskTitle: task.title,
      toolName: String(request?.toolName || ''),
      riskLevel: risk.level,
      text: toolApprovalSummary(risk, request),
    })
    this.store.markDirty()
    try {
      return await next()
    } finally {
      this.pendingApprovals.delete(pendingId)
    }
  }

  async onQuestionRequest(request, next) {
    if (this.disposed) return next()
    const agent = request?.agent
    const sessionId = agent?.id || ''
    const session = agent?.session || this.ctx.get('sessions')?.get?.(sessionId)
    if (!session || !this.isRootSession(session)) return next()
    const meta = this.touchSession(session, Date.now())
    if (!meta) return next()
    const project = this.state.projects[meta.projectId]
    const task = this.activeTaskForSession(sessionId)
    const pendingId = `question:${sessionId}:${request?.wait?.callId || crypto.randomUUID()}`
    if (task && project && !project.excluded) {
      this.pendingQuestions.set(pendingId, {
        id: pendingId,
        kind: 'question',
        at: Date.now(),
        sessionId,
        sessionTitle: meta.title || clip(sessionId, 18),
        projectId: project.id,
        projectName: project.name,
        taskId: task.id,
        taskTitle: task.title,
        question: clip(questionSummary(request?.questions) || '需要你回答的问题', 300),
      })
    }
    try {
      const answer = await next()
      if (project && !project.excluded) {
        const at = Date.now()
        const date = todayKey(this.settings.timezone, at)
        const questions = Array.isArray(request?.questions)
          ? request.questions.slice(0, 6).map((question) => ({
              id: clip(question.id, 60),
              question: safeExcerpt(question.question, 300),
              header: clip(question.header, 80),
              intentKind: clip(question.intent?.kind, 40),
              options: Array.isArray(question.options) ? question.options.slice(0, 8).map((option) => clip(option.label, 120)) : [],
            }))
          : []
        const answers = Array.isArray(answer?.answers)
          ? answer.answers.slice(0, 8).map((item) => ({
              id: clip(item.id, 60),
              selected: Array.isArray(item.selected) ? item.selected.slice(0, 8).map((value) => clip(value, 160)) : [],
              custom: item.custom ? safeExcerpt(item.custom, 240) : '',
            }))
          : []
        this.recordQuestionSample({
          at,
          projectId: project.id,
          sessionId,
          questions,
          answers,
          summary: safeExcerpt(questionSummary(request?.questions), 300),
        })
        const entry = this.daySession(date, project.id, sessionId, meta.title)
        if (entry) entry.questions += 1
        this.recordDayItem({
          date,
          projectId: project.id,
          sessionId,
          kind: 'question',
          text: `问答：${questionSummary(request?.questions) || '提问'} → ${answerText(answer?.answers) || '已回答'}`,
          at,
          title: meta.title,
        })
        this.store.markDirty()
      }
      return answer
    } finally {
      this.pendingQuestions.delete(pendingId)
    }
  }

  // ---------------------------------------------------------------------------
  // Managed tasks
  // ---------------------------------------------------------------------------

  async reconcileInterruptedTasks() {
    let changed = false
    for (const task of Object.values(this.state.tasks)) {
      if (task.source === 'goal' || task.control === 'dsh-goal') continue
      if (task.status === 'running') {
        task.status = 'paused'
        task.paused = true
        task.pauseReason = 'restart'
        task.currentSubtaskId = null
        for (const subtask of task.subtasks || []) {
          if (subtask.status === 'running') {
            subtask.status = 'pending'
            subtask.endedAt = null
          }
        }
        task.lastError = '上次执行被中断或 DSH 重启，已暂停。请确认后恢复。'
        task.updatedAt = Date.now()
        changed = true
        this.appendChat('assistant', `任务「${task.title}」上次执行被中断，已暂停。确认现场后可以在任务页点击“恢复”。`, {
          notice: true,
          taskIds: [task.id],
        })
      }
    }
    if (changed) {
      addAudit(this.state, { kind: 'task-paused', text: '恢复了中止的任务并暂停等待确认。' })
      this.store.markDirty()
      await this.store.save()
    }
  }

  async tick(reason = 'manual') {
    if (this.disposed) return
    if (this.tickQueued) return
    this.tickQueued = true
    this.tickChain = this.tickChain.then(async () => {
      this.tickQueued = false
      try {
        await this.runManagedTasks(reason)
      } catch (error) {
        this.log('warn', `managed tick failed: ${String(error?.stack || error)}`)
      }
    }).catch((error) => {
      this.log('warn', `managed queue failed: ${String(error?.stack || error)}`)
    })
    return this.tickChain
  }

  requestTick(reason = 'event') {
    if (this.tickQueued) return
    setTimeout(() => {
      if (!this.disposed) void this.tick(reason)
    }, 0).unref?.()
  }

  activeRunCount() {
    return Object.values(this.state.tasks).filter((task) =>
      task.status === 'running' && task.source !== 'goal' && task.control !== 'dsh-goal',
    ).length
  }

  activeProjectRunCount(projectId) {
    return Object.values(this.state.tasks).filter((task) =>
      task.status === 'running' && task.projectId === projectId && task.source !== 'goal' && task.control !== 'dsh-goal',
    ).length
  }

  sessionBusy(sessionId) {
    return Object.values(this.state.tasks).some((task) => task.sessionId === sessionId && task.status === 'running') ||
      Array.from(this.running.values()).some((run) => run.sessionId === sessionId)
  }

  taskEligibleForAuto(task) {
    if (!task || task.status !== 'planned' || task.paused) return false
    const project = this.state.projects[task.projectId]
    if (!project || project.excluded) return false
    if (task.autoDiscovered && !project.managed) return false
    if (task.source === 'goal' || task.control === 'dsh-goal') return false
    return true
  }

  nextPendingSubtask(task) {
    return (task.subtasks || []).find((subtask) => subtask.status === 'pending') || null
  }

  async runManagedTasks(reason) {
    if (!this.settings.managed) return
    const tasks = Object.values(this.state.tasks)
      .filter((task) => this.taskEligibleForAuto(task))
      .sort((left, right) => {
        const rank = { high: 0, medium: 1, low: 2 }
        const due = (value) => (value ? value : '9999-99-99')
        return (rank[left.priority] ?? 1) - (rank[right.priority] ?? 1) ||
          String(due(left.due)).localeCompare(String(due(right.due))) ||
          (left.createdAt || 0) - (right.createdAt || 0)
      })
    for (const task of tasks) {
      if (this.disposed) return
      if (!this.settings.managed) return
      const project = this.state.projects[task.projectId]
      if (!project || project.excluded) continue
      if (this.activeRunCount() >= Number(this.settings.maxConcurrent || 2)) return
      if (this.activeProjectRunCount(project.id) >= 1) continue
      const subtask = this.nextPendingSubtask(task)
      if (!subtask) {
        await this.completeTask(task, '没有剩余步骤。')
        continue
      }
      await this.dispatchSubtask(task, subtask)
    }
  }

  agentForSession(sessionId) {
    return this.ctx.get('agents')?.get?.(sessionId)
  }

  async resolveSessionAgent(sessionId) {
    const controller = this.ctx.get('sessionController')
    const live = this.agentForSession(sessionId)
    if (live) return { agent: live }
    if (!controller?.resolveAgent) return { error: '会话控制器不可用。' }
    try {
      return await controller.resolveAgent(sessionId)
    } catch (error) {
      return { error: String(error?.message || error) }
    }
  }

  async findReusableSessions(task, project) {
    const candidates = []
    for (const meta of Object.values(this.state.sessions)) {
      if (!meta || meta.projectId !== project.id) continue
      if (!meta.id || meta.id === task.sessionId) continue
      if (this.sessionBusy(meta.id)) continue
      if (Object.values(this.state.tasks).some((candidate) =>
        candidate.sessionId === meta.id && ACTIVE_TASK_STATUSES.has(candidate.status),
      )) continue
      if (this.isArchivedSession(meta.id)) continue
      if (this.agentForSession(meta.id)?.status === 'running') continue
      const sessionText = `${meta.title || ''} ${meta.lastUser || ''} ${meta.lastAssistantText || ''}`
      const score = overlapScore(subjectText(task), sessionText)
      const normalizedTitle = normalizeKey(task.title)
      const normalizedSessionTitle = normalizeKey(meta.title || '')
      const direct = normalizedTitle.length >= 3 && normalizedSessionTitle.includes(normalizedTitle)
      if (score >= 2 || direct) {
        candidates.push({ sessionId: meta.id, score: score + (direct ? 6 : 0), at: meta.lastActiveAt || 0 })
      }
    }
    candidates.sort((left, right) => right.score - left.score || right.at - left.at)
    return candidates.slice(0, 3)
  }

  isArchivedSession(sessionId) {
    try {
      const registry = this.ctx.get('workspaceRegistry')
      if (registry && Array.isArray(registry.archivedSessionIds) && registry.archivedSessionIds.includes(sessionId)) return true
    } catch {
      // Archive state is advisory; resolveAgent still performs its own admission.
    }
    return false
  }

  async ensureWorkspaceIdForProject(project) {
    const registry = this.ctx.get('workspaceRegistry')
    if (!registry) return ''
    if (project.workspaceId) {
      const existing = registry.get?.(project.workspaceId)
      if (existing) return existing.id
    }
    for (const base of projectBasePaths(project)) {
      const found = registry.list?.().find((workspace) => pathKeyOf(workspace.path) === base.pathKey)
      if (found) return found.id
    }
    return ''
  }

  async createTaskSession(task, project) {
    const controller = this.ctx.get('sessionController')
    if (!controller?.create) return { error: '会话控制器不可用，无法新建执行会话。' }
    try {
      const workspaceId = await this.ensureWorkspaceIdForProject(project)
      const created = workspaceId
        ? await controller.create({ workspaceId })
        : await controller.create({ cwd: project.path })
      const sessionId = created.sessionId
      const resolved = await this.resolveSessionAgent(sessionId)
      if (resolved.error) return { error: resolved.error }
      try {
        this.ctx.get('sessionTitle')?.rename?.(resolved.agent.session, `分身·${clip(task.title, 40)}`)
      } catch {
        // Naming is optional; the task still runs.
      }
      const now = Date.now()
      this.state.sessions[sessionId] = {
        id: sessionId,
        projectId: project.id,
        title: `分身·${clip(task.title, 40)}`,
        cwd: project.path,
        origin: '',
        createdAt: now,
        lastActiveAt: now,
        lastAssistantText: '',
        lastUser: '',
        todos: [],
      }
      this.store.markDirty()
      return { agent: resolved.agent, sessionId, created: true }
    } catch (error) {
      return { error: String(error?.message || error) }
    }
  }

  async chooseSessionForTask(task, project) {
    if (task.source === 'session-todo' && task.sourceSessionId) {
      if (task.sessionId && task.sessionId !== task.sourceSessionId) task.sessionId = task.sourceSessionId
      if (!task.sessionId) task.sessionId = task.sourceSessionId
    }
    if (task.sessionId) {
      if (this.isArchivedSession(task.sessionId)) return { error: '任务关联的会话已归档。' }
      if (this.sessionBusy(task.sessionId)) return { wait: true }
      const resolved = await this.resolveSessionAgent(task.sessionId)
      if (resolved.error) {
        if (task.source === 'session-todo') return { error: resolved.error }
        task.sessionId = null
      } else {
        if (resolved.agent.status === 'running') return { wait: true }
        return { agent: resolved.agent, sessionId: task.sessionId, reused: true }
      }
    }
    if (task.source !== 'session-todo') {
      const candidates = await this.findReusableSessions(task, project)
      for (const candidate of candidates) {
        const resolved = await this.resolveSessionAgent(candidate.sessionId)
        if (resolved.error) continue
        if (resolved.agent.status === 'running') continue
        return { agent: resolved.agent, sessionId: candidate.sessionId, reused: true }
      }
    }
    if (task.source === 'session-todo') return { error: '找不到待办对应的会话。' }
    const created = await this.createTaskSession(task, project)
    if (created.error) return created
    return { ...created, reused: false }
  }

  guidanceText() {
    const rules = Object.values(this.state.rules)
      .filter((rule) => rule.kind === 'guidance' && rule.status === 'enabled')
      .slice(0, 10)
    if (rules.length === 0) return ''
    return rules.map((rule) => `- ${rule.instruction || rule.description || rule.title}`).join('\n')
  }

  buildSubtaskPrompt(task, subtask, project) {
    const total = task.subtasks?.length || 0
    const index = (task.subtasks || []).findIndex((item) => item.id === subtask.id) + 1
    const guidance = this.guidanceText()
    const lines = [
      '【智能分身 · 托管任务】',
      `任务：${task.title}`,
      `项目：${project.name}（${project.path}）`,
      task.due ? `截止日期：${task.due}` : '',
      `优先级：${task.priority || 'medium'}`,
      task.acceptance ? `验收标准：${task.acceptance}` : '',
      task.constraints ? `限制：${task.constraints}` : '',
      `当前步骤（${index}/${total}）：${subtask.title}`,
      subtask.detail ? `步骤说明：${subtask.detail}` : '',
      guidance ? `用户已确认的回复与工作习惯：\n${guidance}` : '',
      '',
      '执行要求：',
      '1. 只推进当前步骤，不要越过范围替用户决定后续步骤。',
      '2. 优先在项目工作区内完成；需要中高风险操作、外部发送、付费、删除、推送、发布或安装依赖时，停下来向用户确认。',
      task.source === 'session-todo'
        ? '3. 这是你当前会话里的未完成待办。完成后请在 todo 列表中把本项标记为 completed，确保待办状态与真实进度一致。'
        : '3. 完成后简要汇报结果和验证情况；若无法完成，请明确说明卡住的原因，不要声称已经完成。',
      task.source === 'session-todo' ? '' : '4. 不要只做计划或重复询问已知信息，直接开始执行当前步骤。',
    ]
    return lines.filter((line) => line !== '').join('\n')
  }

  async dispatchSubtask(task, subtask) {
    if (task.source === 'goal' || task.control === 'dsh-goal') return
    const project = this.state.projects[task.projectId]
    if (!project || project.excluded) return
    const choice = await this.chooseSessionForTask(task, project)
    if (choice.wait) return
    if (choice.error) {
      await this.blockTask(task, choice.error, { subtask })
      return
    }
    const agent = choice.agent
    if (!agent) return
    const sessionId = choice.sessionId
    const prompt = this.buildSubtaskPrompt(task, subtask, project)
    try {
      agent.followup({
        id: crypto.randomUUID(),
        role: 'user',
        content: [{ type: 'text', text: prompt }],
        source: { kind: 'smart-avatar' },
      })
    } catch (error) {
      await this.blockTask(task, `无法派发到会话：${String(error?.message || error)}`, { subtask })
      return
    }
    const now = Date.now()
    task.sessionId = sessionId
    task.status = 'running'
    task.currentSubtaskId = subtask.id
    task.startedAt ||= now
    task.updatedAt = now
    subtask.status = 'running'
    subtask.startedAt = now
    subtask.endedAt = null
    subtask.result = ''
    this.running.set(sessionId, {
      sessionId,
      taskId: task.id,
      subtaskId: subtask.id,
      dispatchedAt: now,
    })
    addAudit(this.state, {
      kind: 'dispatch',
      text: `派发步骤「${subtask.title}」到${choice.reused ? '已有会话' : '新会话'}${choice.reused ? '' : ` `}${clip(sessionId, 18)}。`,
      taskId: task.id,
      sessionId,
      projectId: project.id,
      subtaskId: subtask.id,
    })
    this.recordDayItem({
      date: todayKey(this.settings.timezone, now),
      projectId: project.id,
      sessionId,
      kind: 'task',
      text: `派发步骤：${subtask.title}`,
      at: now,
      title: this.state.sessions[sessionId]?.title || task.title,
    })
    this.store.markDirty()
  }

  async blockTask(task, reason, options = {}) {
    task.status = 'blocked'
    task.paused = false
    task.pauseReason = ''
    task.lastError = clip(reason, 500)
    task.currentSubtaskId = null
    task.updatedAt = Date.now()
    if (options.subtask && options.subtask.status === 'running') {
      options.subtask.status = 'failed'
      options.subtask.endedAt = Date.now()
    }
    addAudit(this.state, {
      kind: 'task-blocked',
      text: `任务「${task.title}」卡住：${clip(reason, 220)}`,
      taskId: task.id,
      sessionId: task.sessionId || '',
      projectId: task.projectId,
    })
    this.appendChat('assistant', `任务「${task.title}」卡住了，已暂停自动推进：${clip(reason, 260)}`, {
      notice: true,
      taskIds: [task.id],
    })
    this.store.markDirty()
    await this.store.save()
  }

  async completeTask(task, note = '') {
    if (!task || task.status === 'completed' || task.status === 'cancelled') return
    task.status = 'completed'
    task.paused = false
    task.pauseReason = ''
    task.currentSubtaskId = null
    task.completedAt = Date.now()
    task.updatedAt = task.completedAt
    for (const subtask of task.subtasks || []) {
      if (subtask.status === 'pending') subtask.status = 'done'
    }
    addAudit(this.state, {
      kind: 'task-complete',
      text: `任务「${task.title}」已完成。${clip(note, 180)}`,
      taskId: task.id,
      sessionId: task.sessionId || '',
      projectId: task.projectId,
    })
    this.appendChat('assistant', `任务「${task.title}」已完成。${clip(note, 220)}`, {
      notice: true,
      taskIds: [task.id],
    })
    this.store.markDirty()
    await this.store.save()
  }

  async handleTurnEnd(session, event) {
    const sessionId = session.id
    const run = this.running.get(sessionId)
    if (!run) return
    this.running.delete(sessionId)
    const task = this.state.tasks[run.taskId]
    if (!task) return
    const subtask = task.subtasks?.find((item) => item.id === run.subtaskId)
    const reason = event.data?.reason
    const kind = reason?.kind || 'unknown'
    const now = Date.now()
    const meta = this.state.sessions[sessionId]
    const result = meta?.lastAssistantText || ''
    if (task.status === 'completed') {
      if (subtask && subtask.status === 'running') {
        subtask.status = 'done'
        subtask.endedAt = now
        subtask.result = safeExcerpt(result, 800)
      }
      return
    }
    if (task.status === 'cancelled') {
      if (subtask && subtask.status === 'running') {
        subtask.status = 'skipped'
        subtask.endedAt = now
      }
      return
    }
    if (kind === 'completed') {
      if (task.source === 'session-todo') {
        if (subtask && subtask.status === 'running') {
          const current = (meta?.todos || []).find((todo) => normalizeKey(todo.content) === normalizeKey(subtask.title))
          if (!current || current.status !== 'completed') {
            subtask.status = 'failed'
            subtask.endedAt = now
            subtask.result = result
            await this.blockTask(task, '代理结束了回合，但这项待办尚未标记为完成。', { subtask })
            return
          }
          subtask.status = 'done'
          subtask.endedAt = now
          subtask.result = result
        }
      } else if (subtask && subtask.status === 'running') {
        subtask.status = 'done'
        subtask.endedAt = now
        subtask.result = safeExcerpt(result, 800)
      }
      task.currentSubtaskId = null
      task.updatedAt = now
      if (task.paused) {
        task.status = 'paused'
        this.store.markDirty()
        return
      }
      const remaining = (task.subtasks || []).filter((item) => item.status === 'pending' || item.status === 'running')
      if (remaining.length === 0) {
        await this.completeTask(task, task.source === 'session-todo' ? '待办列表已全部完成。' : '')
      } else {
        task.status = 'planned'
        this.store.markDirty()
      }
      return
    }
    if (kind === 'aborted' || kind === 'interrupted' || kind === 'forked') {
      if (subtask && subtask.status === 'running') {
        subtask.status = 'pending'
        subtask.endedAt = null
      }
      task.paused = true
      task.pauseReason = task.pauseReason === 'managed' ? 'managed' : 'interrupted'
      task.status = 'paused'
      task.currentSubtaskId = null
      task.lastError = kind === 'aborted' ? '执行被中止。' : '执行被中断。'
      task.updatedAt = now
      this.appendChat('assistant', `任务「${task.title}」的执行被中断，已暂停。确认后可以恢复。`, {
        notice: true,
        taskIds: [task.id],
      })
      this.store.markDirty()
      return
    }
    if (subtask && subtask.status === 'running') {
      subtask.status = 'failed'
      subtask.endedAt = now
    }
    const message = reason?.kind === 'error'
      ? reason?.error?.message || '模型或工具执行失败。'
      : kind === 'blocked'
        ? '回合被阻塞。'
        : kind === 'max-tokens'
          ? '输出达到上限而停止。'
          : `回合异常结束（${kind}）。`
    await this.blockTask(task, message, { subtask })
  }

  // ---------------------------------------------------------------------------
  // Discovered todos and goals
  // ---------------------------------------------------------------------------

  async syncLiveTodos() {
    try {
      for (const session of this.ctx.get('sessions')?.list?.() ?? []) {
        if (!this.isRootSession(session)) continue
        const events = session.snapshotEvents?.() ?? []
        for (let index = events.length - 1; index >= 0; index -= 1) {
          if (events[index]?.type === 'todo/write') {
            this.handleTodoWrite(session, events[index].data?.todos)
            break
          }
        }
      }
    } catch (error) {
      this.log('warn', `could not seed session todos: ${String(error?.message || error)}`)
    }
  }

  handleTodoWrite(session, rawTodos) {
    if (!session?.id || !this.isRootSession(session)) return
    const meta = this.touchSession(session, Date.now())
    if (!meta) return
    const project = this.state.projects[meta.projectId]
    if (!project || project.excluded) return
    const todos = []
    for (const item of Array.isArray(rawTodos) ? rawTodos.slice(0, 40) : []) {
      if (!item || typeof item.content !== 'string' || !item.content.trim()) continue
      todos.push({
        content: clip(item.content, 200),
        status: ['pending', 'in_progress', 'completed'].includes(item.status) ? item.status : 'pending',
      })
    }
    meta.todos = todos
    const activeUserTask = Object.values(this.state.tasks).some((task) =>
      task.source === 'user' &&
      task.sessionId === session.id &&
      ['planned', 'running', 'paused', 'blocked'].includes(task.status),
    )
    if (activeUserTask) {
      // The agent's todo list inside a task session is its own working plan.
      // Discovering it again would duplicate the plan the avatar already dispatched.
      this.store.markDirty()
      return
    }
    const now = Date.now()
    const keys = new Set()
    for (const todo of todos) {
      const key = stableId('todo', `${session.id}:${normalizeKey(todo.content)}`)
      keys.add(key)
      let task = Object.values(this.state.tasks).find((candidate) => candidate.sourceKey === key)
      if (!task) {
        if (todo.status === 'completed') continue
        const activeDiscovered = Object.values(this.state.tasks).filter((candidate) =>
          candidate.source === 'session-todo' &&
          candidate.sourceSessionId === session.id &&
          ACTIVE_TASK_STATUSES.has(candidate.status),
        ).length
        if (activeDiscovered >= 20) continue
        const taskId = makeId('t')
        task = {
          id: taskId,
          title: todo.content,
          projectId: project.id,
          due: '',
          priority: 'medium',
          acceptance: '待办在会话的 todo 列表中被标记为 completed。',
          constraints: '',
          status: 'planned',
          source: 'session-todo',
          sourceKey: key,
          sourceSessionId: session.id,
          autoDiscovered: true,
          sessionId: session.id,
          subtasks: [{
            id: stableId('s', `${taskId}:todo`),
            title: todo.content,
            detail: '来自当前会话的未完成待办。',
            status: 'pending',
          }],
          currentSubtaskId: null,
          paused: false,
          createdAt: now,
          updatedAt: now,
          startedAt: null,
          completedAt: null,
          lastError: '',
          failureCount: 0,
        }
        this.state.tasks[task.id] = task
        this.store.markDirty()
        continue
      }
      const subtask = task.subtasks?.[0]
      if (todo.status === 'completed' && task.status !== 'completed' && task.status !== 'cancelled') {
        if (subtask) {
          subtask.status = 'done'
          subtask.endedAt = now
        }
        task.status = 'completed'
        task.paused = false
        task.completedAt = now
        task.updatedAt = now
        if (!this.running.has(session.id)) {
          addAudit(this.state, {
            kind: 'task-complete',
            text: `会话待办已完成：${task.title}`,
            taskId: task.id,
            sessionId: session.id,
            projectId: project.id,
          })
        }
        this.store.markDirty()
      }
    }
    for (const task of Object.values(this.state.tasks)) {
      if (task.source !== 'session-todo' || task.sourceSessionId !== session.id) continue
      if (task.status === 'completed' || task.status === 'cancelled') continue
      if (keys.has(task.sourceKey)) continue
      if (this.running.has(session.id) && this.running.get(session.id).taskId === task.id) continue
      task.status = 'cancelled'
      task.paused = false
      task.updatedAt = now
      task.completedAt = now
      task.lastError = '待办已从会话列表中移除。'
    }
    this.store.markDirty()
  }

  syncGoalsFromLiveAgents() {
    try {
      for (const agent of this.ctx.get('agents')?.list?.() ?? []) {
        if (this.isRootSession(agent.session)) this.syncGoalForAgent(agent)
      }
    } catch (error) {
      this.log('warn', `could not seed goals: ${String(error?.message || error)}`)
    }
  }

  syncGoalEvent(agent, change) {
    if (!agent?.session || !this.isRootSession(agent.session)) return
    this.syncGoalForAgent(agent, change)
  }

  syncGoalForAgent(agent, change) {
    if (!agent?.session || !this.isRootSession(agent.session)) return
    const meta = this.touchSession(agent.session, Date.now())
    if (!meta) return
    const project = this.state.projects[meta.projectId]
    if (!project || project.excluded) return
    let goal
    try {
      goal = this.ctx.get('goals')?.get?.(agent)
    } catch {
      goal = change?.goal
    }
    if (!goal && change?.goal) goal = change.goal
    if (goal) {
      const key = `goal:${agent.id}:${goal.id}`
      let task = Object.values(this.state.tasks).find((candidate) => candidate.sourceKey === key)
      const now = Date.now()
      const status = goal.phase === 'complete'
        ? 'completed'
        : goal.phase === 'blocked'
          ? 'blocked'
          : goal.phase === 'paused'
            ? 'paused'
            : agent.status === 'running'
              ? 'running'
              : 'planned'
      if (!task) {
        const taskId = makeId('t')
        task = {
          id: taskId,
          title: clip(goal.objective, 200),
          projectId: project.id,
          due: '',
          priority: 'medium',
          acceptance: '由 DSH 目标驱动完成。',
          constraints: '',
          status,
          source: 'goal',
          sourceKey: key,
          autoDiscovered: true,
          control: 'dsh-goal',
          sessionId: agent.id,
          subtasks: [{
            id: stableId('s', `${taskId}:goal`),
            title: '由 DSH 目标自动推进',
            detail: '目标的续跑由 DSH 自身管理；分身只跟踪，不重复派发。',
            status: status === 'completed' ? 'done' : status === 'running' ? 'running' : 'pending',
          }],
          currentSubtaskId: null,
          paused: goal.phase === 'paused',
          pauseReason: goal.phase === 'paused' ? 'goal' : '',
          createdAt: now,
          updatedAt: now,
          startedAt: null,
          completedAt: status === 'completed' ? now : null,
          lastError: goal.phase === 'blocked' ? (goal.blockedReason?.message || '目标被阻塞。') : '',
          failureCount: 0,
          goalRef: { id: goal.id, revision: goal.revision, phase: goal.phase, activation: goal.activation },
        }
        this.state.tasks[task.id] = task
        this.store.markDirty()
      } else {
        if (task.status === 'completed' && status !== 'completed') return
        task.status = status
        task.title = clip(goal.objective, 200)
        task.goalRef = { id: goal.id, revision: goal.revision, phase: goal.phase, activation: goal.activation }
        task.paused = goal.phase === 'paused'
        task.pauseReason = goal.phase === 'paused' ? 'goal' : ''
        task.updatedAt = now
        task.completedAt = status === 'completed' ? (task.completedAt || now) : null
        task.lastError = goal.phase === 'blocked' ? (goal.blockedReason?.message || '目标被阻塞。') : ''
        const subtask = task.subtasks?.[0]
        if (subtask) {
          subtask.status = status === 'completed' ? 'done' : status === 'running' ? 'running' : 'pending'
          subtask.title = '由 DSH 目标自动推进'
        }
        this.store.markDirty()
      }
      return
    }
    for (const task of Object.values(this.state.tasks)) {
      if (task.source !== 'goal' || task.sessionId !== agent.id) continue
      if (task.status === 'completed' || task.status === 'cancelled') continue
      task.status = 'cancelled'
      task.paused = false
      task.pauseReason = ''
      task.updatedAt = Date.now()
      task.completedAt = Date.now()
      task.lastError = '目标已结束或被清除。'
      this.store.markDirty()
    }
  }

  // ---------------------------------------------------------------------------
  // Chat and planning
  // ---------------------------------------------------------------------------

  appendChat(role, text, extra = {}) {
    const state = this.state
    const message = {
      id: makeId('m'),
      role,
      text: clip(text, 4000),
      at: Date.now(),
      ...extra,
    }
    state.chat.messages.push(message)
    if (state.chat.messages.length > 100) state.chat.messages.splice(0, state.chat.messages.length - 100)
    this.store.markDirty()
    return message
  }

  async chat(input) {
    const text = String(input ?? '').trim()
    if (!text) throw new Error('请先输入想告诉分身的内容。')
    if (text.length > 6000) throw new Error('一次输入太长了，请控制在 6000 字以内。')
    const { system, prompt } = buildPlannerRequest(this.state, text)
    this.appendChat('user', text)
    let result
    try {
      result = await this.llm.completeJson({ system, prompt, maxTokens: 3600 })
    } catch (error) {
      const message = `分身暂时没能理解这条消息：${String(error?.message || error)}`
      this.appendChat('assistant', message)
      await this.store.save()
      throw new Error(message)
    }
    const parsed = normalizePlannerResult(result.value, this.state)
    const created = this.createTasksFromPlan(parsed.tasks)
    const previousPending = this.state.chat.pending
    if (created.length > 0) {
      this.state.chat.pending = null
    } else if (parsed.needsInfo) {
      if (previousPending) {
        previousPending.answers = [...(previousPending.answers || []), text].slice(-10)
        previousPending.questions = parsed.questions
        previousPending.updatedAt = Date.now()
      } else {
        this.state.chat.pending = {
          request: text,
          answers: [],
          questions: parsed.questions,
          askedAt: Date.now(),
        }
      }
    } else {
      this.state.chat.pending = null
    }
    let reply = parsed.reply
    if (created.length > 0 && !this.settings.managed) {
      reply += '\n托管模式当前关闭，计划已经保存并排队；开启托管后会自动开始派发。'
    }
    const taskIds = created.map((task) => task.id)
    this.appendChat('assistant', reply, taskIds.length ? { taskIds } : {})
    await this.store.save()
    if (created.length > 0 && this.settings.managed) {
      try {
        await this.tick('task-created')
      } catch (error) {
        this.log('warn', `dispatch after chat failed: ${String(error?.message || error)}`)
      }
    }
    return { reply, tasks: created, state: this.clientState() }
  }

  createTasksFromPlan(plans) {
    const created = []
    const now = Date.now()
    for (const plan of plans) {
      const id = makeId('t')
      const task = {
        id,
        title: plan.title,
        projectId: plan.projectId,
        due: plan.due || '',
        priority: plan.priority || 'medium',
        acceptance: plan.acceptance || '',
        constraints: plan.constraints || '',
        status: 'planned',
        source: 'user',
        sourceKey: '',
        sourceSessionId: '',
        autoDiscovered: false,
        sessionId: null,
        subtasks: (plan.subtasks || []).map((subtask) => ({
          id: subtask.id || stableId('s', `${id}:${subtask.title}`),
          title: subtask.title,
          detail: subtask.detail || '',
          status: 'pending',
          startedAt: null,
          endedAt: null,
          result: '',
        })),
        currentSubtaskId: null,
        paused: false,
        pauseReason: '',
        createdAt: now,
        updatedAt: now,
        startedAt: null,
        completedAt: null,
        lastError: '',
        failureCount: 0,
      }
      this.state.tasks[id] = task
      created.push(task)
      addAudit(this.state, {
        kind: 'task-created',
        text: `创建任务：${task.title}（${task.subtasks.length} 步）`,
        taskId: task.id,
        projectId: task.projectId,
      })
    }
    if (created.length > 0) this.store.markDirty()
    return created
  }

  async setManaged(managed) {
    const next = managed === true
    const previous = this.settings.managed === true
    if (previous === next) return { changed: false }
    if (!next) {
      for (const [sessionId, run] of Array.from(this.running.entries())) {
        const task = this.state.tasks[run.taskId]
        const agent = this.agentForSession(sessionId)
        try {
          agent?.cancel?.({ kind: 'hook', reason: 'smart-avatar: managed mode turned off' }, { keepInbox: true })
        } catch {
          // The task is still marked paused; a failed cancel is reported by the next turn event.
        }
        if (task) {
          const subtask = task.subtasks?.find((item) => item.id === run.subtaskId)
          if (subtask && subtask.status === 'running') {
            subtask.status = 'pending'
            subtask.endedAt = null
          }
          task.status = 'paused'
          task.paused = true
          task.pauseReason = 'managed'
          task.currentSubtaskId = null
          task.lastError = '托管模式已关闭，自动执行步骤已中止。'
          task.updatedAt = Date.now()
        }
        this.running.delete(sessionId)
      }
      for (const task of Object.values(this.state.tasks)) {
        if (task.source === 'goal' || task.control === 'dsh-goal') continue
        if (task.status === 'running' && !this.running.has(task.sessionId)) {
          task.status = 'paused'
          task.paused = true
          task.pauseReason = 'managed'
          task.currentSubtaskId = null
        }
      }
    } else {
      for (const task of Object.values(this.state.tasks)) {
        if (task.source === 'goal' || task.control === 'dsh-goal') continue
        if (task.status === 'paused' && task.paused && task.pauseReason === 'managed') {
          task.paused = false
          task.pauseReason = ''
          task.status = 'planned'
          task.updatedAt = Date.now()
        }
      }
    }
    this.settings.managed = next
    addAudit(this.state, {
      kind: 'mode',
      text: next ? '托管模式开启。' : '托管模式关闭，自动派发已停止。',
    })
    this.store.markDirty()
    await this.store.save()
    if (next) await this.tick('mode-on')
    return { changed: true }
  }

  async taskAction(id, action, patch = {}) {
    const task = this.state.tasks[id]
    if (!task) throw new Error('任务不存在。')
    const now = Date.now()
    if (action === 'pause') {
      if (task.status === 'completed' || task.status === 'cancelled') throw new Error('这个任务已经结束。')
      if (task.status === 'blocked') throw new Error('这个任务已卡住，请使用重试。')
      task.paused = true
      task.pauseReason = 'user'
      if (task.status !== 'running') task.status = 'paused'
      task.updatedAt = now
    } else if (action === 'resume') {
      if (task.status === 'completed' || task.status === 'cancelled') throw new Error('这个任务已经结束。')
      task.paused = false
      task.pauseReason = ''
      task.lastError = ''
      if (task.status === 'paused') task.status = 'planned'
      task.updatedAt = now
    } else if (action === 'retry') {
      if (task.status === 'cancelled' || task.status === 'completed') throw new Error('这个任务已经结束。')
      const failed = task.subtasks?.find((item) => item.status === 'failed')
      if (failed) {
        failed.status = 'pending'
        failed.endedAt = null
        failed.result = ''
      }
      task.paused = false
      task.pauseReason = ''
      task.status = task.status === 'running' ? 'running' : 'planned'
      task.lastError = ''
      task.updatedAt = now
    } else if (action === 'cancel') {
      if (task.status === 'completed' || task.status === 'cancelled') throw new Error('这个任务已经结束。')
      const runSession = Object.entries(this.running).find(([, run]) => run.taskId === id)
      if (runSession) {
        const [sessionId] = runSession
        try {
          this.agentForSession(sessionId)?.cancel?.({ kind: 'hook', reason: 'smart-avatar: task cancelled' }, { keepInbox: true })
        } catch {
          // Cancellation is best effort; the task is still marked cancelled.
        }
        this.running.delete(sessionId)
      }
      for (const subtask of task.subtasks || []) {
        if (subtask.status === 'running' || subtask.status === 'pending') subtask.status = 'skipped'
      }
      task.status = 'cancelled'
      task.paused = false
      task.pauseReason = ''
      task.currentSubtaskId = null
      task.completedAt = now
      task.updatedAt = now
      this.clearPendingForTask(id)
    } else if (action === 'complete') {
      if (task.status === 'cancelled') throw new Error('这个任务已经取消。')
      const runSession = Object.entries(this.running).find(([, run]) => run.taskId === id)
      if (runSession) {
        const [sessionId] = runSession
        try {
          this.agentForSession(sessionId)?.cancel?.({ kind: 'hook', reason: 'smart-avatar: task marked complete' }, { keepInbox: true })
        } catch {
          // best effort
        }
        this.running.delete(sessionId)
      }
      await this.completeTask(task, '由你手动标记为完成。')
    } else if (action === 'delete') {
      const runSession = Object.entries(this.running).find(([, run]) => run.taskId === id)
      if (runSession) {
        const [sessionId] = runSession
        try {
          this.agentForSession(sessionId)?.cancel?.({ kind: 'hook', reason: 'smart-avatar: task deleted' }, { keepInbox: true })
        } catch {
          // best effort
        }
        this.running.delete(sessionId)
      }
      this.clearPendingForTask(id)
      delete this.state.tasks[id]
    } else if (action === 'update') {
      if (typeof patch.title === 'string' && patch.title.trim()) task.title = clip(patch.title, 120)
      if (['high', 'medium', 'low'].includes(patch.priority)) task.priority = patch.priority
      if (typeof patch.due === 'string') task.due = /^\d{4}-\d{2}-\d{2}$/.test(patch.due) ? patch.due : ''
      if (typeof patch.acceptance === 'string') task.acceptance = clip(patch.acceptance, 400)
      if (typeof patch.constraints === 'string') task.constraints = clip(patch.constraints, 500)
      if (typeof patch.projectId === 'string' && patch.projectId && patch.projectId !== task.projectId) {
        const nextProject = this.state.projects[patch.projectId]
        if (!nextProject || nextProject.excluded) throw new Error('目标项目不可用。')
        if (task.status === 'running') throw new Error('运行中的任务不能更换项目，请先暂停。')
        task.projectId = nextProject.id
        task.sessionId = null
      }
      if (Array.isArray(patch.subtasks)) {
        if (task.status === 'running') throw new Error('运行中的任务不能修改拆解，请先暂停或取消当前步骤。')
        const requestedSubtasks = patch.subtasks
          .map((raw) => clip(typeof raw === 'string' ? raw : raw?.title, 120))
          .filter(Boolean)
        if (requestedSubtasks.length > 6) throw new Error('任务步骤最多 6 个。')
        const previous = new Map((task.subtasks || []).map((subtask) => [normalizeKey(subtask.title), subtask]))
        const nextSubtasks = []
        for (const raw of patch.subtasks) {
          const title = clip(typeof raw === 'string' ? raw : raw?.title, 120)
          if (!title) continue
          const old = previous.get(normalizeKey(title))
          nextSubtasks.push({
            id: old?.id || stableId('s', `${task.id}:${title}:${nextSubtasks.length}`),
            title,
            detail: clip(typeof raw === 'object' && raw?.detail ? raw.detail : old?.detail || '', 500),
            status: old?.status === 'done' ? 'done' : 'pending',
            startedAt: old?.startedAt || null,
            endedAt: old?.endedAt || null,
            result: old?.result || '',
          })
        }
        if (nextSubtasks.length === 0) throw new Error('任务至少需要一个步骤。')
        task.subtasks = nextSubtasks
        task.currentSubtaskId = null
      }
      if (task.status === 'blocked' && patch.retry !== false) {
        // Editing a blocked task gives it a clean attempt without requiring a separate retry.
        const failed = task.subtasks?.find((item) => item.status === 'failed')
        if (failed) {
          failed.status = 'pending'
          failed.endedAt = null
        }
        task.status = 'planned'
        task.paused = false
        task.lastError = ''
      }
      task.updatedAt = now
    } else {
      throw new Error('未知的任务操作。')
    }
    this.store.markDirty()
    await this.store.save()
    if (['resume', 'retry', 'update', 'delete', 'cancel', 'complete'].includes(action)) {
      this.requestTick(`task-${action}`)
    }
    return this.clientState()
  }

  clearPendingForTask(taskId) {
    for (const map of [this.pendingApprovals, this.pendingQuestions]) {
      for (const [key, value] of map) {
        if (value.taskId === taskId) map.delete(key)
      }
    }
  }

  async projectAction(id, action, payload = {}) {
    const project = this.state.projects[id]
    if (!project) throw new Error('项目不存在。')
    const now = Date.now()
    if (action === 'rename') {
      const name = clip(payload.name, 80)
      if (!name) throw new Error('请输入项目名称。')
      project.name = name
      project.updatedAt = now
    } else if (action === 'setManaged') {
      project.managed = payload.managed === true
      project.updatedAt = now
    } else if (action === 'setExcluded') {
      const excluded = payload.excluded === true
      if (excluded === project.excluded) return this.clientState()
      project.excluded = excluded
      project.updatedAt = now
      if (excluded) {
        project.managed = false
        await this.eraseProjectData(project)
      }
    } else if (action === 'merge') {
      const target = this.state.projects[payload.into]
      if (!target) throw new Error('请选择要合并到的项目。')
      if (target.id === project.id) throw new Error('不能把项目合并到自己。')
      await this.mergeProjects(project, target)
    } else {
      throw new Error('未知的项目操作。')
    }
    this.store.markDirty()
    await this.store.save()
    this.requestTick('project')
    return this.clientState()
  }

  async eraseProjectData(project) {
    for (const [sessionId, run] of Array.from(this.running.entries())) {
      const task = this.state.tasks[run.taskId]
      if (task?.projectId !== project.id) continue
      try {
        this.agentForSession(sessionId)?.cancel?.({ kind: 'hook', reason: 'smart-avatar: project excluded' }, { keepInbox: true })
      } catch {
        // best effort
      }
      this.running.delete(sessionId)
    }
    const removedTaskIds = new Set()
    for (const [taskId, task] of Object.entries(this.state.tasks)) {
      if (task.projectId !== project.id) continue
      removedTaskIds.add(taskId)
      this.clearPendingForTask(taskId)
      delete this.state.tasks[taskId]
    }
    for (const [sessionId, meta] of Object.entries(this.state.sessions)) {
      if (meta.projectId === project.id) delete this.state.sessions[sessionId]
    }
    const affectedDays = new Set()
    for (const [date, day] of Object.entries(this.state.days)) {
      let touched = false
      if (day.projects?.[project.id]) {
        delete day.projects[project.id]
        affectedDays.add(date)
        touched = true
      }
      if (Array.isArray(day.items)) {
        const kept = day.items.filter((item) => item.projectId !== project.id)
        if (kept.length !== day.items.length) {
          day.items = kept
          affectedDays.add(date)
          touched = true
        }
      }
      if (touched && Object.keys(day.projects || {}).length === 0 && (!day.items || day.items.length === 0)) {
        delete this.state.days[date]
      }
    }
    for (const date of affectedDays) delete this.state.summaries[date]
    for (const ruleId of Object.keys(this.state.rules)) {
      const rule = this.state.rules[ruleId]
      if (rule.scopeProjectId === project.id || rule.source === 'history') delete this.state.rules[ruleId]
    }
    this.state.habits.approvals.recent = this.state.habits.approvals.recent.filter((entry) => entry.projectId !== project.id)
    this.state.habits.questions.recent = this.state.habits.questions.recent.filter((entry) => entry.projectId !== project.id)
    this.state.habits.userSamples = this.state.habits.userSamples.filter((entry) => entry.projectId !== project.id)
    this.state.habits.approvals.total = this.state.habits.approvals.recent.length
    this.state.habits.approvals.byTool = {}
    for (const entry of this.state.habits.approvals.recent) {
      const tool = entry.toolName || 'unknown'
      if (!this.state.habits.approvals.byTool[tool]) this.state.habits.approvals.byTool[tool] = { allowed: 0, rejected: 0, other: 0 }
      if (entry.outcome === 'allowed-once') this.state.habits.approvals.byTool[tool].allowed += 1
      else if (entry.outcome === 'rejected') this.state.habits.approvals.byTool[tool].rejected += 1
      else this.state.habits.approvals.byTool[tool].other += 1
    }
    this.state.habits.questions.total = this.state.habits.questions.recent.length
    this.state.audits = this.state.audits.filter((entry) => entry.projectId !== project.id)
    this.state.chat.messages = this.state.chat.messages.filter((message) =>
      !Array.isArray(message.taskIds) || !message.taskIds.some((taskId) => removedTaskIds.has(taskId)),
    )
    this.state.chat.pending = null
    this.store.markDirty()
  }

  async mergeProjects(source, target) {
    if (source.excluded || target.excluded) throw new Error('已排除的项目不能合并，请先恢复后再操作。')
    for (const base of projectBasePaths(source)) {
      if (pathKeyOf(base.path) === pathKeyOf(target.path)) continue
      if (!target.aliases.some((alias) => pathKeyOf(alias.path) === base.pathKey)) {
        target.aliases.push({ path: base.path, pathKey: base.pathKey })
      }
    }
    for (const alias of target.aliases) {
      if (pathKeyOf(alias.path) === pathKeyOf(target.path)) delete alias.pathKey
    }
    target.aliases = target.aliases.map((alias) => ({ path: alias.path, pathKey: alias.pathKey || pathKeyOf(alias.path) }))
    target.updatedAt = Date.now()
    for (const task of Object.values(this.state.tasks)) {
      if (task.projectId === source.id) task.projectId = target.id
    }
    for (const meta of Object.values(this.state.sessions)) {
      if (meta.projectId === source.id) meta.projectId = target.id
    }
    for (const rule of Object.values(this.state.rules)) {
      if (rule.scopeProjectId === source.id) rule.scopeProjectId = target.id
    }
    for (const [date, day] of Object.entries(this.state.days)) {
      if (day.projects?.[source.id]) {
        const sourceDay = day.projects[source.id]
        const targetDay = day.projects[target.id] || { sessions: {} }
        targetDay.sessions = { ...(sourceDay.sessions || {}), ...(targetDay.sessions || {}) }
        day.projects[target.id] = targetDay
        delete day.projects[source.id]
      }
      for (const item of day.items || []) {
        if (item.projectId === source.id) item.projectId = target.id
      }
    }
    for (const entry of this.state.audits) {
      if (entry.projectId === source.id) entry.projectId = target.id
    }
    for (const entry of this.state.habits.approvals.recent) {
      if (entry.projectId === source.id) entry.projectId = target.id
    }
    for (const entry of this.state.habits.questions.recent) {
      if (entry.projectId === source.id) entry.projectId = target.id
    }
    for (const entry of this.state.habits.userSamples) {
      if (entry.projectId === source.id) entry.projectId = target.id
    }
    delete this.state.projects[source.id]
    this.store.markDirty()
  }

  async ruleAction(id, action, payload = {}) {
    const rule = this.state.rules[id]
    if (!rule) throw new Error('规则不存在。')
    const now = Date.now()
    if (action === 'enable') {
      if (rule.kind === 'approval') {
        if (unsafeApprovalRule(rule)) throw new Error('跨工作区或工作区外访问不属于低风险，不能启用自动审批。')
        rule.tools = Array.isArray(rule.tools)
          ? rule.tools.map((tool) => String(tool).toLowerCase()).filter((tool) => SAFE_RULE_TOOLS.includes(tool))
          : []
        if (rule.tools.length === 0) throw new Error('这条审批规则还没有可用的低风险工具。')
      }
      rule.status = 'enabled'
      rule.confirmedAt ||= now
      rule.updatedAt = now
    } else if (action === 'disable') {
      rule.status = 'disabled'
      rule.updatedAt = now
    } else if (action === 'reject') {
      rule.status = 'rejected'
      rule.confirmedAt = null
      rule.updatedAt = now
    } else if (action === 'delete') {
      delete this.state.rules[id]
    } else if (action === 'update') {
      if (typeof payload.title === 'string' && payload.title.trim()) rule.title = clip(payload.title, 80)
      if (typeof payload.description === 'string') rule.description = clip(payload.description, 300)
      if (rule.kind === 'guidance' && typeof payload.instruction === 'string') {
        const instruction = clip(payload.instruction, 600)
        if (!instruction) throw new Error('规则指令不能为空。')
        rule.instruction = instruction
      }
      if (rule.kind === 'approval' && Array.isArray(payload.tools)) {
        const tools = [...new Set(payload.tools.map((tool) => String(tool).toLowerCase()).filter((tool) => SAFE_RULE_TOOLS.includes(tool)))]
        if (tools.length === 0) throw new Error('至少选择一种低风险工具。')
        rule.tools = tools
      }
      rule.updatedAt = now
    } else {
      throw new Error('未知的规则操作。')
    }
    this.store.markDirty()
    await this.store.save()
    return this.clientState()
  }

  async settingsAction(patch = {}) {
    const settings = { ...this.settings }
    if (typeof patch.summaryTime === 'string') {
      const next = normaliseTimeOfDay(patch.summaryTime)
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(patch.summaryTime)) throw new Error('总结时间格式应为 HH:MM。')
      settings.summaryTime = next
    }
    if (typeof patch.timezone === 'string') {
      const candidate = patch.timezone.trim()
      try {
        if (!candidate) throw new Error('empty')
        new Intl.DateTimeFormat('en-US', { timeZone: candidate }).format(0)
      } catch {
        throw new Error('时区必须是有效的 IANA 名称，例如 Australia/Perth。')
      }
      settings.timezone = candidate
    }
    if (typeof patch.autoSummary === 'boolean') settings.autoSummary = patch.autoSummary
    if (patch.retentionDays !== undefined) {
      const value = Number(patch.retentionDays)
      if (!Number.isFinite(value) || value < 7 || value > 365) throw new Error('数据保留天数应在 7 到 365 之间。')
      settings.retentionDays = Math.trunc(value)
    }
    if (patch.maxConcurrent !== undefined) {
      const value = Number(patch.maxConcurrent)
      if (!Number.isFinite(value) || value < 1 || value > 6) throw new Error('同时推进的任务数量应在 1 到 6 之间。')
      settings.maxConcurrent = Math.trunc(value)
    }
    if (patch.maxAutoApprovalsPerDay !== undefined) {
      const value = Number(patch.maxAutoApprovalsPerDay)
      if (!Number.isFinite(value) || value < 0 || value > 500) throw new Error('每日自动审批上限应在 0 到 500 之间。')
      settings.maxAutoApprovalsPerDay = Math.trunc(value)
    }
    this.store.state.settings = settings
    this.store.prune()
    this.store.markDirty()
    await this.store.save()
    this.requestTick('settings')
    return this.clientState()
  }

  // ---------------------------------------------------------------------------
  // Daily summaries and habit analysis
  // ---------------------------------------------------------------------------

  currentDate() {
    return todayKey(this.settings.timezone)
  }

  fallbackSummary(date) {
    const day = this.state.days[date]
    if (!day || !day.projects || Object.keys(day.projects).length === 0) return EMPTY_SUMMARY
    const projects = Object.values(day.projects)
    const sessions = projects.reduce((sum, project) => sum + Object.keys(project.sessions || {}).length, 0)
    const approvals = projects.reduce((sum, project) => sum + Object.values(project.sessions || {}).reduce((inner, session) => inner + (session.approvals || 0), 0), 0)
    const tasks = Object.values(this.state.tasks).filter((task) => {
      const stamp = task.completedAt || task.updatedAt || task.createdAt || 0
      return todayKey(this.settings.timezone, stamp) === date
    })
    const lines = [
      '## 今日概览',
      `今天在 ${projects.length} 个项目、${sessions} 个会话中有记录，发生 ${approvals} 次审批；当前记录了 ${tasks.length} 个任务。`,
    ]
    const active = tasks.filter((task) => ACTIVE_TASK_STATUSES.has(task.status))
    if (active.length > 0) {
      lines.push('', '## 待处理任务', ...active.slice(0, 8).map((task) => `- ${task.title}（${task.status}）`))
    }
    lines.push('', '> 这是自动统计的简版总结；点击“生成今日总结”可以让分身生成更完整的日报。')
    return lines.join('\n')
  }

  async generateSummary(date, options = {}) {
    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(String(date)) ? String(date) : this.currentDate()
    if (this.summaryBusy) throw new Error('正在生成总结，请稍候。')
    this.summaryBusy = true
    this.summaryAttempts.set(safeDate, Date.now())
    try {
      const day = this.state.days[safeDate]
      const hasActivity = day && day.projects && Object.keys(day.projects).length > 0
      if (!hasActivity) {
        const summary = {
          text: EMPTY_SUMMARY,
          generatedAt: Date.now(),
          ai: false,
          empty: true,
          model: '',
        }
        this.state.summaries[safeDate] = summary
        this.store.markDirty()
        await this.store.save()
        return summary
      }
      const { system, prompt } = buildSummaryRequest(this.state, safeDate)
      try {
        const result = await this.llm.complete({ system, prompt, maxTokens: 2400 })
        const summary = {
          text: result.text,
          generatedAt: Date.now(),
          ai: true,
          empty: false,
          model: `${result.provider}/${result.model}`,
        }
        this.state.summaries[safeDate] = summary
        this.store.markDirty()
        await this.store.save()
        return summary
      } catch (error) {
        if (options.throwOnError) throw error
        const summary = {
          text: this.fallbackSummary(safeDate),
          generatedAt: Date.now(),
          ai: false,
          empty: false,
          model: '',
          error: clip(String(error?.message || error), 200),
        }
        this.state.summaries[safeDate] = summary
        this.store.markDirty()
        await this.store.save()
        this.log('warn', `daily summary fell back: ${String(error?.message || error)}`)
        return summary
      }
    } finally {
      this.summaryBusy = false
    }
  }

  async checkDailySummary() {
    if (this.disposed || this.summaryBusy || this.settings.autoSummary === false) return
    const timezone = this.settings.timezone
    const now = Date.now()
    const parts = localParts(timezone, now)
    const today = `${parts.year}-${parts.month}-${parts.day}`
    const nowMinutes = Number(parts.hour) * 60 + Number(parts.minute)
    const [hour, minute] = String(this.settings.summaryTime || '22:00').split(':').map(Number)
    const targetMinutes = hour * 60 + minute
    const yesterday = todayKey(timezone, now - 24 * 60 * 60 * 1000)
    const candidates = []
    if (!this.state.summaries[today] && nowMinutes >= targetMinutes) candidates.push(today)
    if (!this.state.summaries[yesterday] && this.state.days[yesterday]?.projects && Object.keys(this.state.days[yesterday].projects).length > 0) {
      candidates.push(yesterday)
    }
    for (const date of candidates) {
      const attempt = this.summaryAttempts.get(date) || 0
      if (now - attempt < 10 * 60 * 1000) continue
      try {
        await this.generateSummary(date)
        void this.maybeAnalyzeRules({ auto: true })
      } catch (error) {
        this.log('warn', `scheduled summary failed: ${String(error?.message || error)}`)
      }
      break
    }
  }

  analysisSignature() {
    return `${this.state.habits.approvals.total}:${this.state.habits.questions.total}:${this.state.habits.userSamples.length}`
  }

  async maybeAnalyzeRules(options = {}) {
    const force = options.force === true
    const total = this.state.habits.approvals.total + this.state.habits.questions.total + this.state.habits.userSamples.length
    if (total === 0) return { skipped: true, reason: 'empty', created: [] }
    const signature = this.analysisSignature()
    if (!force && this.state.meta.lastAnalysisSignature === signature) {
      return { skipped: true, reason: 'unchanged', created: [] }
    }
    if (this.analysisBusy) return { skipped: true, reason: 'busy', created: [] }
    this.analysisBusy = true
    this.state.meta.lastAnalysisAttemptAt = Date.now()
    try {
      const { system, prompt } = buildHabitRequest(this.state)
      const result = await this.llm.completeJson({ system, prompt, maxTokens: 3200 })
      const normalized = normaliseRulesResult(result.value, this.state)
      for (const rule of normalized.rules) this.state.rules[rule.id] = rule
      const candidates = Object.values(this.state.rules)
        .filter((rule) => rule.source === 'history' && rule.status === 'candidate')
        .sort((left, right) => (right.createdAt || 0) - (left.createdAt || 0))
      for (const rule of candidates.slice(20)) {
        rule.status = 'rejected'
        rule.updatedAt = Date.now()
      }
      this.state.meta.lastRuleAnalysisAt = Date.now()
      this.state.meta.lastAnalysisSignature = signature
      this.state.meta.lastAnalysisError = ''
      this.store.markDirty()
      await this.store.save()
      if (normalized.rules.length > 0) {
        this.appendChat('assistant', `我从最近的行为里提炼了 ${normalized.rules.length} 条候选规则，已放在“习惯”页，只有你确认后才会用于托管。`, {
          notice: true,
        })
      }
      return { skipped: false, created: normalized.rules }
    } catch (error) {
      const message = String(error?.message || error)
      this.state.meta.lastAnalysisError = clip(message, 500)
      this.store.markDirty()
      void this.store.save()
      this.log('warn', `rule analysis failed: ${message}`)
      if (options.throwOnError) throw error
      return { skipped: false, error: String(error?.message || error), created: [] }
    } finally {
      this.analysisBusy = false
    }
  }

  maybePrune() {
    const day = this.currentDate()
    if (this.lastPruneDay === day) return
    this.lastPruneDay = day
    this.store.prune()
  }

  async backfillHistory() {
    if (this.backfillBusy) return
    if (this.state.meta.historyScanAt && this.state.meta.userBackfillAt && Number(this.state.meta.userBackfillVersion || 0) >= 2) return
    const query = this.ctx.get('sessionQuery')
    if (!query?.listSessions || !query?.readSession) return
    this.backfillBusy = true
    try {
      const since = Date.now() - 14 * 24 * 60 * 60 * 1000
      const records = await query.listSessions()
      const selected = records
        .filter((record) =>
          record &&
          record.header &&
          record.header.origin !== 'subagent' &&
          record.header.origin !== 'side' &&
          record.header.cwd &&
          Number(record.header.createdAt || 0) >= since,
        )
        .slice(0, 32)
      const pendingApprovals = new Map()
      const pendingQuestions = new Map()
      let sessionsSeen = 0
      let approvalsSeen = 0
      for (const record of selected) {
        try {
          const snapshot = await query.readSession(record.header.id)
          sessionsSeen += 1
          const project = this.ensureProjectForPath(record.header.cwd)
          if (!project || project.excluded) continue
          const titleEvent = [...snapshot.events].reverse().find((event) => event.type === 'session/title')
          const title = clip(titleEvent?.data?.title || record.header.id.slice(0, 12), 120)
          const existing = this.state.sessions[record.header.id]
          const userEvents = snapshot.events
            .filter((event) => event.type === 'user/message' && event.data?.source?.kind === 'user')
            .map((event) => ({ at: Number(event.time) || Date.now(), text: cleanHumanText(messageText(event.data?.content)) }))
            .filter((entry) => entry.text.trim())
          const lastUser = userEvents[userEvents.length - 1]
          const lastUserText = lastUser?.text || ''
          const meta = existing || {
            id: record.header.id,
            projectId: project.id,
            title,
            cwd: record.header.cwd,
            origin: record.header.origin || '',
            createdAt: record.header.createdAt || Date.now(),
            lastActiveAt: Number(record.header.createdAt || Date.now()),
            lastAssistantText: '',
            lastUser: '',
            todos: [],
          }
          meta.title = title
          meta.projectId = project.id
          meta.lastUser = safeExcerpt(lastUserText, 320)
          this.state.sessions[record.header.id] = meta
          for (const entry of userEvents.slice(-3)) {
            this.recordUserSample(project.id, entry.text, entry.at, record.header.id)
          }
          const toolCalls = new Map()
          for (const event of snapshot.events) {
            if (event.type === 'tool/call' && event.data?.callId) {
              toolCalls.set(String(event.data.callId), { name: event.data.name, args: event.data.arguments })
            }
          }
          for (const event of snapshot.events) {
            if (event.type === 'tool/call' && event.data?.name === 'ask_user_question') {
              const callId = String(event.data.callId || '')
              if (callId) pendingQuestions.set(callId, event.data.arguments)
            }
            if (event.type === 'tool/result' && event.data?.message?.toolCallId) {
              const callId = String(event.data.message.toolCallId)
              const rawArgs = pendingQuestions.get(callId)
              if (!rawArgs) continue
              pendingQuestions.delete(callId)
              let questions = []
              try {
                questions = JSON.parse(rawArgs).questions || []
              } catch {
                questions = []
              }
              const answerTextValue = messageText(event.data.message.content)
              if (questions.length > 0 && answerTextValue) {
                const at = Number(event.time) || Date.now()
                const summary = safeExcerpt(questions.map((question) => question.question).join(' / '), 300)
                const duplicate = this.state.habits.questions.recent.some((existing) =>
                  existing.sessionId === record.header.id &&
                  existing.summary === summary &&
                  Math.abs(Number(existing.at || 0) - at) < 60_000,
                )
                if (duplicate) continue
                this.state.habits.questions.total += 1
                this.state.habits.questions.recent.push({
                  at,
                  projectId: project.id,
                  sessionId: record.header.id,
                  questions: questions.slice(0, 4).map((question) => ({ id: clip(question.id, 40), question: safeExcerpt(question.question, 240) })),
                  answers: [{ id: 'historical', selected: [safeExcerpt(answerTextValue, 300)] }],
                  summary,
                })
              }
            }
            if (event.type === 'approval/asked') {
              const call = toolCalls.get(String(event.data?.callId || ''))
              pendingApprovals.set(String(event.data?.id || ''), {
                sessionId: record.header.id,
                projectId: project.id,
                toolName: String(event.data?.toolName || ''),
                callId: event.data?.callId ? String(event.data.callId) : '',
                risk: classifyRisk(event.data?.toolName, call?.args, event.data?.reason, project.path),
                reason: event.data?.reason || '',
                at: Number(event.time) || Date.now(),
              })
            }
            if (event.type === 'approval/decided') {
              const info = pendingApprovals.get(String(event.data?.id || ''))
              if (!info) continue
              pendingApprovals.delete(String(event.data?.id || ''))
              approvalsSeen += 1
              this.recordApprovalSample({
                at: Number(event.time) || Date.now(),
                projectId: info.projectId,
                sessionId: info.sessionId,
                toolName: info.toolName,
                callId: info.callId,
                riskLevel: info.risk.level,
                riskCategory: info.risk.category,
                outcome: String(event.data?.outcome || 'unavailable'),
                by: 'user',
                detail: safeExcerpt(info.reason || info.risk.summary, 240),
              })
            }
          }
        } catch (error) {
          this.log('warn', `history read skipped for ${record.header.id}: ${String(error?.message || error)}`)
        }
      }
      this.state.habits.userSamples = this.state.habits.userSamples.slice(-200)
      this.state.habits.questions.recent = this.state.habits.questions.recent.slice(-150)
      this.state.meta.historyScanAt = Date.now()
      this.state.meta.userBackfillAt = Date.now()
      this.state.meta.userBackfillVersion = 2
      this.store.markDirty()
      await this.store.save()
      this.log('info', `history scan finished: ${sessionsSeen} sessions, ${approvalsSeen} approvals`)
      void this.maybeAnalyzeRules({ auto: true })
    } catch (error) {
      this.log('warn', `history scan failed: ${String(error?.message || error)}`)
    } finally {
      this.backfillBusy = false
    }
  }

  // ---------------------------------------------------------------------------
  // Client state
  // ---------------------------------------------------------------------------

  taskWaiting(task) {
    for (const entry of this.pendingApprovals.values()) {
      if (entry.taskId === task.id) return true
    }
    for (const entry of this.pendingQuestions.values()) {
      if (entry.taskId === task.id) return true
    }
    return false
  }

  clientState() {
    const state = this.state
    const now = Date.now()
    const timezone = this.settings.timezone
    const today = todayKey(timezone, now)
    const day = state.days[today]
    const todayItems = (day?.items || []).slice(-120).map((item) => ({ ...item, sessionTitle: state.sessions[item.sessionId]?.title || '' }))
    const projects = Object.values(state.projects).map((project) => {
      const todaySessions = Object.keys(day?.projects?.[project.id]?.sessions || {}).length
      const activeTasks = Object.values(state.tasks).filter((task) => task.projectId === project.id && ACTIVE_TASK_STATUSES.has(task.status)).length
      const lastSessionAt = Math.max(0, ...Object.values(state.sessions).filter((session) => session.projectId === project.id).map((session) => session.lastActiveAt || 0))
      return {
        ...project,
        stats: { todaySessions, activeTasks, lastSessionAt },
      }
    }).sort((left, right) => Number(left.excluded) - Number(right.excluded) || (right.stats.lastSessionAt - left.stats.lastSessionAt) || left.name.localeCompare(right.name))
    const tasks = Object.values(state.tasks)
      .sort((left, right) => {
        const activeLeft = ACTIVE_TASK_STATUSES.has(left.status) ? 0 : 1
        const activeRight = ACTIVE_TASK_STATUSES.has(right.status) ? 0 : 1
        return activeLeft - activeRight || (right.updatedAt || 0) - (left.updatedAt || 0)
      })
      .map((task) => ({
        ...task,
        projectName: state.projects[task.projectId]?.name || '未知项目',
        waiting: this.taskWaiting(task),
      }))
    const rules = Object.values(state.rules).sort((left, right) => {
      const order = { candidate: 0, enabled: 1, disabled: 2, rejected: 3 }
      return (order[left.status] ?? 9) - (order[right.status] ?? 9) || (right.updatedAt || 0) - (left.updatedAt || 0)
    })
    const pending = [
      ...Array.from(this.pendingApprovals.values()),
      ...Array.from(this.pendingQuestions.values()),
    ]
    const recentSummaries = Object.entries(state.summaries)
      .sort((left, right) => right[0].localeCompare(left[0]))
      .slice(0, 7)
      .map(([date, summary]) => ({ date, ...summary }))
    const todaySummary = state.summaries[today] || null
    const activeTaskCount = tasks.filter((task) => ACTIVE_TASK_STATUSES.has(task.status)).length
    const runningTaskCount = tasks.filter((task) =>
      task.status === 'running' && task.source !== 'goal' && task.control !== 'dsh-goal',
    ).length
    return {
      now,
      today,
      timezone,
      settings: { ...this.settings },
      projects,
      tasks,
      rules,
      pending,
      chat: {
        messages: state.chat.messages.slice(-60),
        pending: state.chat.pending,
      },
      todaySummary,
      fallbackSummary: this.fallbackSummary(today),
      summaries: recentSummaries,
      todayItems,
      todayProjects: Object.entries(day?.projects || {}).map(([projectId, project]) => ({
        projectId,
        name: state.projects[projectId]?.name || '项目',
        sessions: Object.entries(project.sessions || {}).map(([sessionId, session]) => ({
          sessionId,
          ...session,
          title: state.sessions[sessionId]?.title || session.title || sessionId.slice(0, 12),
        })),
      })),
      habits: {
        approvalTotal: state.habits.approvals.total,
        approvalByTool: state.habits.approvals.byTool,
        recentApprovals: state.habits.approvals.recent.slice(-20).reverse(),
        questionTotal: state.habits.questions.total,
        recentQuestions: state.habits.questions.recent.slice(-10).reverse(),
        userSampleCount: state.habits.userSamples.length,
        recentUserSamples: state.habits.userSamples.slice(-12).reverse(),
      },
      audits: state.audits.slice(-80).reverse(),
      counts: {
        activeTasks: activeTaskCount,
        runningTasks: runningTaskCount,
        projects: projects.filter((project) => !project.excluded).length,
        pending: pending.length,
        candidates: rules.filter((rule) => rule.status === 'candidate').length,
      },
      capabilities: {
        llm: Boolean(this.ctx.get('llm')),
        sessionController: Boolean(this.ctx.get('sessionController')),
        historyScanAt: state.meta.historyScanAt || 0,
        lastRuleAnalysisAt: state.meta.lastRuleAnalysisAt || 0,
        lastAnalysisError: state.meta.lastAnalysisError || '',
      },
    }
  }

  exportData() {
    return {
      exportedAt: new Date().toISOString(),
      version: this.state.version,
      settings: this.state.settings,
      projects: this.state.projects,
      tasks: this.state.tasks,
      rules: this.state.rules,
      summaries: this.state.summaries,
      habits: this.state.habits,
      audits: this.state.audits,
      chat: this.state.chat,
      sessions: this.state.sessions,
      days: this.state.days,
    }
  }

  async resetData() {
    for (const sessionId of Array.from(this.running.keys())) {
      try {
        this.agentForSession(sessionId)?.cancel?.({ kind: 'hook', reason: 'smart-avatar: data reset' }, { keepInbox: true })
      } catch {
        // Clearing the task and mode state is still the safe outcome.
      }
    }
    this.running.clear()
    this.pendingApprovals.clear()
    this.pendingQuestions.clear()
    this.approvalAsked.clear()
    this.autoMarkers.clear()
    this.toolCalls.clear()
    const fresh = createFreshState()
    this.store.replace(fresh)
    this.registerProjects()
    this.touchLiveSessions()
    await this.syncLiveTodos()
    this.syncGoalsFromLiveAgents()
    this.store.markDirty()
    await this.store.save()
    return this.clientState()
  }
}

function relayFailure(kind, reason) {
  if (kind === 'error' || kind === 'blocked') return true
  if (kind === 'aborted' && reason?.reason?.kind !== 'user') return true
  return false
}

function createFreshState() {
  return createDefaultState(Date.now())
}
