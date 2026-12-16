import { spawn } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Host-side bridge for the desktop widget: mirrors pending approvals and
 * finished turns into ~/.dsh/message-box-live.json, which the companion
 * Windows widget polls. On Windows the widget is unpacked to
 * ~/.dsh/message-box-widget and started automatically; the in-app message box
 * remains the full UI.
 */
const LIVE_FILE = path.join(homedir(), '.dsh', 'message-box-live.json')
const WIDGET_DIR = path.join(homedir(), '.dsh', 'message-box-widget')
const WIDGET_PID_FILE = path.join(homedir(), '.dsh', 'message-box-widget.pid')
const WIDGET_DISABLED_FILE = path.join(homedir(), '.dsh', 'message-box-widget.disabled')
const DONE_TTL_MS = 20 * 60 * 1000

const approvals = new Map()
const done = new Map()

function labelOf(session, fallback) {
  const cwd = session && session.header && session.header.cwd
  if (typeof cwd === 'string' && cwd !== '') {
    const base = path.basename(cwd)
    if (base) return base
  }
  return String(fallback || '').slice(0, 8)
}

function flush() {
  const now = Date.now()
  for (const [key, item] of done) {
    if (now - item.since > DONE_TTL_MS) done.delete(key)
  }
  const items = [...approvals.values(), ...done.values()]
  const payload = JSON.stringify({ updatedAt: now, items }, null, 2)
  try {
    mkdirSync(path.dirname(LIVE_FILE), { recursive: true })
    const tmp = `${LIVE_FILE}.${process.pid}.tmp`
    writeFileSync(tmp, payload, 'utf8')
    renameSync(tmp, LIVE_FILE)
  } catch {
    // Best effort: the widget simply shows the previous snapshot.
  }
}

function approvalId(request) {
  const session = String(request.agent && request.agent.id ? request.agent.id : 'session')
  const call = request.callId ? String(request.callId) : String(Date.now())
  return `approval:${session}:${call}`
}

function toolKind(tool) {
  const name = String(tool || '').toLowerCase()
  if (/bash|pwsh|shell|terminal|exec|command/.test(name)) return '执行终端命令'
  if (/write|edit|str.replace|fs|file/.test(name)) return '修改文件'
  if (/plugin|install|market/.test(name)) return '安装或管理插件'
  if (/web|fetch|search|http/.test(name)) return '访问网络'
  if (/subagent|skill|task|workflow/.test(name)) return '调用子任务'
  if (/present|deliver/.test(name)) return '提交交付物'
  return tool ? `调用工具 ${tool}` : '未知操作'
}

function extractDetail(text) {
  if (!text) return ''
  const fenced = text.match(/```[^\n]*\n([\s\S]*?)```/)
  if (fenced) return fenced[1].trim().slice(0, 600)
  const tick = text.match(/`([^`]{4,})`/)
  if (tick) return tick[1].trim().slice(0, 600)
  const after = text.match(/(?:command|cmd|script)\s*[:：]\s*(.+)$/i)
  if (after) return after[1].trim().slice(0, 600)
  const pathMatch = text.match(/[A-Za-z]:\\[^\s"'`]+|(?:\/[\w.\-]+){2,}/)
  return pathMatch ? pathMatch[0].trim().slice(0, 600) : ''
}

function approvalNote(tool, reason) {
  const trimmed = String(reason || '').replace(/`+/g, '').replace(/\s+/g, ' ').trim()
  if (/[\u4e00-\u9fff]/.test(trimmed)) return trimmed
  const name = String(tool || '').toLowerCase()
  if (/bash|pwsh|shell|terminal|exec|command/.test(name)) return '这条命令需要在沙箱外或更高权限下执行，执行前需要你确认。'
  if (/write|edit|str.replace|fs|file/.test(name)) return '这次操作会修改工作区之外的文件或目录，需要你确认。'
  if (/plugin|install|market/.test(name)) return '这次操作会安装、更新或移除插件，需要你确认。'
  if (/web|fetch|search|http/.test(name)) return '这次操作会访问外部网络，需要你确认。'
  if (/subagent|skill|task|workflow/.test(name)) return '这次操作会启动子任务或提交交付物，需要你确认。'
  return '该操作超出当前权限范围，需要你确认。'
}

function widgetAsset(name) {
  return fileURLToPath(new URL(`./widget/${name}`, import.meta.url))
}

function ensureWidgetFiles() {
  mkdirSync(WIDGET_DIR, { recursive: true })
  for (const name of ['widget.ps1', 'whale.svg']) {
    copyFileSync(widgetAsset(name), path.join(WIDGET_DIR, name))
  }
}

function runningWidgetPid() {
  try {
    const pid = Number(JSON.parse(readFileSync(WIDGET_PID_FILE, 'utf8')).pid)
    if (!Number.isInteger(pid) || pid <= 0) return 0
    process.kill(pid, 0)
    return pid
  } catch {
    return 0
  }
}

function startWidget() {
  if (process.platform !== 'win32') return null
  if (existsSync(WIDGET_DISABLED_FILE)) return null
  if (runningWidgetPid() !== 0) return null
  try {
    ensureWidgetFiles()
  } catch {
    return null
  }
  try {
    const child = spawn('powershell.exe', [
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-WindowStyle',
      'Hidden',
      '-File',
      path.join(WIDGET_DIR, 'widget.ps1'),
    ], { stdio: 'ignore', windowsHide: true })
    child.unref()
    if (child.pid) {
      writeFileSync(WIDGET_PID_FILE, JSON.stringify({ pid: child.pid, since: Date.now() }), 'utf8')
      return child.pid
    }
  } catch {
    // The widget is optional; the in-app box still works without it.
  }
  return null
}

function stopWidget(pid) {
  if (!pid) return
  try {
    process.kill(pid)
  } catch {
    // Already gone.
  }
  try {
    rmSync(WIDGET_PID_FILE, { force: true })
  } catch {
    // Nothing to clean up.
  }
}

export function apply(ctx) {
  flush()
  const widgetPid = startWidget()

  ctx.on('approval/request', async function (request, next) {
    const id = approvalId(request)
    const display = request.displayReason && typeof request.displayReason.zh === 'string'
      ? request.displayReason.zh
      : ''
    const reason = typeof request.reason === 'string' ? request.reason : ''
    const tool = String(request.toolName || '')
    approvals.set(id, {
      id,
      kind: 'approval',
      sessionId: String(request.agent && request.agent.id ? request.agent.id : ''),
      label: labelOf(undefined, request.agent && request.agent.id ? String(request.agent.id) : '会话'),
      tool,
      reason,
      displayReason: display,
      op: toolKind(tool),
      detail: extractDetail(reason),
      note: display || approvalNote(tool, reason),
      since: Date.now(),
    })
    flush()
    try {
      return await next()
    } finally {
      approvals.delete(id)
      flush()
    }
  })

  ctx.on('session/event', (session, event) => {
    const sessionId = String(session && session.id ? session.id : '')
    if (event.type === 'turn/start') {
      if (done.delete(`done:${sessionId}`)) flush()
      return
    }
    if (event.type === 'turn/end' && event.data && event.data.reason && event.data.reason.kind === 'completed') {
      done.set(`done:${sessionId}`, {
        id: `done:${sessionId}`,
        kind: 'done',
        sessionId,
        label: labelOf(session, sessionId),
        tool: '',
        reason: '',
        displayReason: '',
        op: '',
        detail: '',
        note: '对话已完成',
        since: Date.now(),
      })
      flush()
    }
  })

  ctx.effect(() => () => {
    stopWidget(widgetPid)
    approvals.clear()
    done.clear()
    try {
      rmSync(LIVE_FILE, { force: true })
    } catch {
      // Leaving a stale snapshot is harmless.
    }
  }, 'message-box live bridge')
}
