import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  DEFAULT_TIMEZONE,
  clampInt,
  nowMs,
  normaliseTimeOfDay,
  normalizeKey,
  safeTimeZone,
  stableId,
} from './util.js'

export const STATE_VERSION = 2

function builtinRule(now) {
  return {
    id: 'rule_builtin_lowrisk',
    kind: 'approval',
    title: '低风险项目内操作自动审批',
    description: '只读查询、项目内局部编辑和严格白名单测试命令。中高风险操作永远交给你确认。',
    instruction: '',
    tools: ['read', 'glob', 'grep', 'write', 'edit', 'pwsh', 'bash'],
    maxRisk: 'low',
    scopeProjectId: null,
    status: 'candidate',
    source: 'default',
    evidence: ['这是内置的安全建议，不是从历史自动推断的。需要你确认后才会生效。'],
    fingerprint: 'default:builtin-lowrisk',
    createdAt: now,
    updatedAt: now,
    confirmedAt: null,
  }
}

export function defaultSettings() {
  return {
    managed: false,
    timezone: DEFAULT_TIMEZONE,
    summaryTime: '22:00',
    autoSummary: true,
    retentionDays: 90,
    maxConcurrent: 2,
    maxAutoApprovalsPerDay: 30,
  }
}

export function createDefaultState(now = nowMs()) {
  return {
    version: STATE_VERSION,
    meta: {
      createdAt: now,
      historyScanAt: 0,
      userBackfillAt: 0,
      userBackfillVersion: 0,
      lastRuleAnalysisAt: 0,
      lastAnalysisAttemptAt: 0,
      lastAnalysisError: '',
      lastAnalysisSignature: '',
    },
    settings: defaultSettings(),
    projects: {},
    tasks: {},
    chat: { messages: [], pending: null },
    rules: { [builtinRule(now).id]: builtinRule(now) },
    habits: {
      approvals: { total: 0, byTool: {}, recent: [] },
      questions: { total: 0, recent: [] },
      userSamples: [],
    },
    days: {},
    summaries: {},
    audits: [],
    sessions: {},
  }
}

function ensureObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function normalizeState(raw) {
  const base = createDefaultState()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base
  // Version 1 was the pre-release development state. It contained no user
  // data worth migrating, so start with a clean store when it is encountered.
  if (Number(raw.version || 0) < 2) return base
  const state = { ...base, ...raw }
  state.version = STATE_VERSION
  state.settings = { ...base.settings, ...ensureObject(raw.settings) }
  state.settings.timezone = safeTimeZone(state.settings.timezone)
  state.settings.summaryTime = normaliseTimeOfDay(state.settings.summaryTime)
  state.settings.retentionDays = clampInt(state.settings.retentionDays, 7, 365, 90)
  state.settings.maxConcurrent = clampInt(state.settings.maxConcurrent, 1, 6, 2)
  state.settings.maxAutoApprovalsPerDay = clampInt(state.settings.maxAutoApprovalsPerDay, 0, 500, 30)
  state.settings.autoSummary = state.settings.autoSummary !== false
  state.settings.managed = state.settings.managed === true
  state.meta = { ...base.meta, ...ensureObject(raw.meta) }
  state.projects = ensureObject(raw.projects)
  state.tasks = ensureObject(raw.tasks)
  state.rules = ensureObject(raw.rules)
  state.chat = { messages: [], pending: null, ...ensureObject(raw.chat) }
  if (!Array.isArray(state.chat.messages)) state.chat.messages = []
  state.habits = {
    approvals: { total: 0, byTool: {}, recent: [], ...ensureObject(raw.habits?.approvals) },
    questions: { total: 0, recent: [], ...ensureObject(raw.habits?.questions) },
    userSamples: Array.isArray(raw.habits?.userSamples) ? raw.habits.userSamples : [],
  }
  if (!ensureObject(state.habits.approvals.byTool)) state.habits.approvals.byTool = {}
  if (!Array.isArray(state.habits.approvals.recent)) state.habits.approvals.recent = []
  if (!Array.isArray(state.habits.questions.recent)) state.habits.questions.recent = []
  state.days = ensureObject(raw.days)
  state.summaries = ensureObject(raw.summaries)
  state.audits = Array.isArray(raw.audits) ? raw.audits : []
  state.sessions = ensureObject(raw.sessions)
  if (!state.settings.managed) state.settings.managed = false
  return state
}

export function stateFilePath() {
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(home, 'storages', 'smart-avatar', 'state.json')
}

export function createStore(options = {}) {
  const logger = options.logger
  const filePath = options.filePath || stateFilePath()
  const directory = path.dirname(filePath)
  const tempPath = `${filePath}.${process.pid}.tmp`
  let state = createDefaultState()
  let dirty = false
  let timer = null
  let saveChain = Promise.resolve()
  let closed = false

  function load() {
    try {
      fs.mkdirSync(directory, { recursive: true })
      if (!fs.existsSync(filePath)) {
        state = createDefaultState()
        dirty = true
        return state
      }
      const text = fs.readFileSync(filePath, 'utf8')
      const parsed = JSON.parse(text)
      state = normalizeState(parsed)
      if (parsed.version !== STATE_VERSION) dirty = true
      return state
    } catch (error) {
      logger?.warn?.(`[smart-avatar] could not load state: ${String(error?.message ?? error)}`)
      try {
        if (fs.existsSync(filePath)) {
          fs.copyFileSync(filePath, `${filePath}.corrupt-${Date.now()}.json`)
        }
      } catch {
        // A corrupt-state backup is best effort.
      }
      state = createDefaultState()
      dirty = true
      return state
    }
  }

  function serialise() {
    return `${JSON.stringify(state, null, 2)}\n`
  }

  async function writeAtomic(text) {
    fs.mkdirSync(directory, { recursive: true })
    await fs.promises.writeFile(tempPath, text, 'utf8')
    try {
      await fs.promises.rename(tempPath, filePath)
    } catch {
      try {
        await fs.promises.rm(filePath, { force: true })
      } catch {
        // ignore and retry the rename once
      }
      await fs.promises.rename(tempPath, filePath)
    }
  }

  function saveSync() {
    if (closed) return
    dirty = false
    try {
      fs.mkdirSync(directory, { recursive: true })
      fs.writeFileSync(tempPath, serialise(), 'utf8')
      try {
        fs.renameSync(tempPath, filePath)
      } catch {
        try {
          fs.rmSync(filePath, { force: true })
        } catch {
          // ignore
        }
        fs.renameSync(tempPath, filePath)
      }
    } catch (error) {
      dirty = true
      logger?.warn?.(`[smart-avatar] could not save state: ${String(error?.message ?? error)}`)
    }
  }

  function save() {
    if (closed) return Promise.resolve()
    dirty = false
    saveChain = saveChain.then(async () => {
      try {
        await writeAtomic(serialise())
      } catch (error) {
        dirty = true
        logger?.warn?.(`[smart-avatar] could not save state: ${String(error?.message ?? error)}`)
      }
    })
    return saveChain
  }

  function markDirty(delay = 1500) {
    dirty = true
    if (closed || timer) return
    timer = setTimeout(() => {
      timer = null
      void save()
    }, delay)
    timer.unref?.()
  }

  function close() {
    closed = true
    if (timer) clearTimeout(timer)
    timer = null
    if (dirty) saveSync()
  }

  function prune() {
    const settings = state.settings
    const now = nowMs()
    const retentionMs = settings.retentionDays * 24 * 60 * 60 * 1000
    const cutoffDay = new Date(now - retentionMs).toISOString().slice(0, 10)
    for (const date of Object.keys(state.days)) {
      if (date < cutoffDay) delete state.days[date]
    }
    for (const date of Object.keys(state.summaries)) {
      if (date < cutoffDay) delete state.summaries[date]
    }
    state.audits = state.audits.filter((entry) => entry && now - Number(entry.at || 0) <= retentionMs)
    if (state.audits.length > 3000) state.audits = state.audits.slice(-3000)
    state.habits.approvals.recent = state.habits.approvals.recent.filter((entry) => now - Number(entry?.at || 0) <= retentionMs).slice(-200)
    state.habits.questions.recent = state.habits.questions.recent.filter((entry) => now - Number(entry?.at || 0) <= retentionMs).slice(-150)
    state.habits.userSamples = state.habits.userSamples.filter((entry) => now - Number(entry?.at || 0) <= retentionMs).slice(-200)
    state.chat.messages = state.chat.messages.filter((message) => now - Number(message?.at || 0) <= retentionMs).slice(-100)
    for (const [id, task] of Object.entries(state.tasks)) {
      if (['completed', 'cancelled'].includes(task.status) && task.completedAt && now - task.completedAt > settings.retentionDays * 86400000) {
        delete state.tasks[id]
      }
    }
    for (const [id, session] of Object.entries(state.sessions)) {
      if (session.lastActiveAt && now - session.lastActiveAt > settings.retentionDays * 86400000) {
        const referenced = Object.values(state.tasks).some((task) => task.sessionId === id || task.sourceSessionId === id)
        if (!referenced) delete state.sessions[id]
      }
    }
    for (const project of Object.values(state.projects)) {
      project.excluded = project.excluded === true
      project.managed = project.managed === true
      if (!Array.isArray(project.aliases)) project.aliases = []
    }
    dirty = true
  }

  return {
    get state() {
      return state
    },
    replace(next, options2 = {}) {
      state = normalizeState(next)
      if (options2.markDirty !== false) markDirty()
    },
    load,
    save,
    saveSync,
    markDirty,
    close,
    prune,
    filePath,
  }
}

export function addAudit(state, entry) {
  state.audits.push({
    id: stableId('a', `${Date.now()}:${state.audits.length}:${entry.kind}:${entry.text}`),
    at: Date.now(),
    ...entry,
  })
  if (state.audits.length > 3000) state.audits = state.audits.slice(-3000)
}

export function ensureProjectShape(project) {
  if (!project || typeof project !== 'object') return null
  project.aliases = Array.isArray(project.aliases) ? project.aliases.filter((alias) => alias && alias.path) : []
  project.excluded = project.excluded === true
  project.managed = project.managed === true
  project.name = String(project.name || path.basename(project.path || '') || '未命名项目')
  return project
}
