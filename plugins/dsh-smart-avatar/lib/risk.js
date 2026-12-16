import path from 'node:path'
import { clip, isPathInside, redact, safeExcerpt } from './util.js'

export const SAFE_RULE_TOOLS = Object.freeze([
  'read',
  'glob',
  'grep',
  'write',
  'edit',
  'pwsh',
  'bash',
  'read_file',
  'write_file',
  'edit_file',
])

const READ_TOOLS = new Set(['read', 'read_file', 'read_image', 'glob', 'grep', 'ls', 'list', 'list_files', 'search_files', 'stat'])
const EDIT_TOOLS = new Set(['write', 'edit', 'write_file', 'edit_file', 'str_replace_editor'])
const SHELL_TOOL = /(?:^|[_\-.])?(?:bash|pwsh|powershell|shell|terminal|exec|command)(?:$|[_\-.])/i
const DELETE_TOOL = /(delete|remove|trash|purge|destroy|drop)/i
const HIGH_TOOL = /(plugin|market|install|package|skill|mcp|credential|credential|account|permission|sandbox)/i
const DELEGATION_TOOL = /(subagent|workflow|agent[-_]?team|team_task|workflow)/i
const NETWORK_TOOL = /(web|fetch|http|browser)/i
const SENSITIVE_PATH = /(?:^|[\\/])(?:\.env(?:\.[^\\/]*)?|\.git(?:[\\/]|$)|\.ssh(?:[\\/]|$)|id_rsa|id_ed25519|credentials?(?:\.|$)|secrets?(?:\.|$)|\.npmrc|\.pypirc|token|password)/i
const DANGEROUS_COMMAND = /(?:git\s+push|git\s+reset\s+--hard|npm\s+publish|pnpm\s+publish|yarn\s+publish|docker\s+push|kubectl\s+(?:apply|delete|create|replace)|terraform\s+(?:apply|destroy)|deploy\b|release\b|publish\b|rm\s+-rf|Remove-Item[\s\S]*-Recurse|(?:^|\s)del\s+\/|diskpart\b|shutdown\b|reboot\b|reg\s+delete|Set-ExecutionPolicy|curl\b[\s\S]*\|\s*(?:sh|bash)|wget\b[\s\S]*\|\s*(?:sh|bash)|Invoke-WebRequest\b|iwr\b|ssh\b|scp\b|(?:npm|pnpm|yarn)\s+install\b|pip\s+install\b|winget\b|choco\b|scoop\b|sudo\b|takeown\b|icacls\b|chmod\s+-R|chown\b)/i
const SAFE_TEST = /^(?:(?:npm|pnpm|yarn)\s+(?:run\s+)?(?:test|tests|lint|build|typecheck|check)|pytest|py\.test|python\s+-m\s+pytest|go\s+test|cargo\s+test|dotnet\s+test|mvn\s+test|gradle\s+test)(?:\s+[A-Za-z0-9_./@:=+\-]+)*$/i
const SHELL_META = /[;&|<>`$()\r\n"']/
const SUSPICIOUS_REASON = /(?:删除|delete|remove|推送|push|发布|publish|deploy|部署|install|安装|凭据|密码|password|token|secret|支付|payment|权限|permission|网络|network)/i

export function parseToolArgs(raw) {
  if (raw && typeof raw === 'object') return raw
  if (typeof raw !== 'string' || !raw.trim()) return null
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return { raw }
  }
}

function firstString(args, keys) {
  if (!args || typeof args !== 'object') return ''
  for (const key of keys) {
    if (typeof args[key] === 'string' && args[key].trim()) return args[key]
  }
  return ''
}

export function extractPath(args) {
  return firstString(args, ['path', 'file_path', 'absolute_path', 'target_file', 'filename', 'file', 'cwd', 'working_directory'])
}

export function extractCommand(args) {
  return firstString(args, ['command', 'cmd', 'script', 'input'])
}

function resolveInside(value, projectPath, basePath = projectPath) {
  if (!value || !projectPath) return { path: value, inside: false }
  const full = path.isAbsolute(value) ? value : path.resolve(basePath, value)
  return { path: full, inside: isPathInside(full, projectPath) }
}

function safeRunner(command, args, projectPath, basePath) {
  if (!command || SHELL_META.test(command)) return null
  if (!SAFE_TEST.test(command.trim())) return null
  const cwd = extractPath(args)
  if (cwd) {
    const resolved = resolveInside(cwd, projectPath, basePath)
    if (!resolved.inside) return null
  }
  return command.trim()
}

export function classifyRisk(toolName, rawArgs, reason, projectPath, resolveBase = projectPath) {
  const name = String(toolName || '').trim()
  const lower = name.toLowerCase()
  const args = parseToolArgs(rawArgs)
  const argsPath = extractPath(args)
  const command = extractCommand(args)
  const safePath = argsPath ? `：${redact(argsPath)}` : ''
  const reasonHasDanger = typeof reason === 'string' && DANGEROUS_COMMAND.test(reason)
  const reasonHasSuspicion = typeof reason === 'string' && SUSPICIOUS_REASON.test(reason)
  let level = 'medium'
  let category = 'unknown'
  let label = name || '未知工具'

  if (!name) return { level: 'medium', category, summary: '未知工具操作', toolName: name }
  if (DELETE_TOOL.test(lower) || DELEGATION_TOOL.test(lower) || HIGH_TOOL.test(lower)) {
    level = 'high'
    category = DELETE_TOOL.test(lower) ? 'delete' : (DELEGATION_TOOL.test(lower) ? 'delegation' : 'system')
    label = `${name} 操作`
  } else if (READ_TOOLS.has(lower)) {
    if (argsPath) {
      const resolved = resolveInside(argsPath, projectPath, resolveBase)
      if (SENSITIVE_PATH.test(resolved.path)) {
        level = 'medium'
        category = 'credential'
      } else if (resolved.inside) {
        level = 'low'
        category = 'read'
      } else {
        level = 'medium'
        category = 'read-outside'
      }
    } else {
      level = 'low'
      category = 'read'
    }
    label = `读取${safePath}`
  } else if (EDIT_TOOLS.has(lower)) {
    if (!argsPath) {
      level = 'medium'
      category = 'edit-unknown'
    } else {
      const resolved = resolveInside(argsPath, projectPath, resolveBase)
      if (SENSITIVE_PATH.test(resolved.path)) {
        level = 'medium'
        category = 'credential'
      } else if (resolved.inside) {
        level = 'low'
        category = 'edit'
      } else {
        level = 'high'
        category = 'edit-outside'
      }
    }
    label = `修改文件${safePath}`
  } else if (SHELL_TOOL.test(lower)) {
    const runner = safeRunner(command, args, projectPath, resolveBase)
    if (runner && !DANGEROUS_COMMAND.test(runner)) {
      level = 'low'
      category = 'test'
      label = `运行项目测试：${clip(redact(runner), 120)}`
    } else {
      level = DANGEROUS_COMMAND.test(command) || reasonHasDanger ? 'high' : 'medium'
      category = 'shell'
      label = '执行终端命令'
    }
  } else if (NETWORK_TOOL.test(lower)) {
    level = 'medium'
    category = 'network'
    label = '访问网络'
  } else {
    level = 'medium'
    category = 'unknown'
    label = `调用工具 ${name}`
  }

  if (level === 'low' && reasonHasSuspicion) level = reasonHasDanger ? 'high' : 'medium'
  if (level !== 'low' && reasonHasDanger) level = 'high'

  return {
    level,
    category,
    toolName: name,
    summary: label,
    args: argsPath ? clip(redact(argsPath), 180) : '',
  }
}

export function summarizeToolCall(toolName, rawArgs) {
  const name = String(toolName || 'unknown')
  const args = parseToolArgs(rawArgs)
  const pathValue = extractPath(args)
  const command = extractCommand(args)
  if (pathValue) return clip(`${name} ${redact(pathValue)}`, 220)
  if (command) return clip(`${name} ${redact(command)}`, 220)
  return name
}

export function ruleMatchesTool(rule, toolName) {
  const target = String(toolName || '').toLowerCase()
  if (!target) return false
  const tools = Array.isArray(rule?.tools) ? rule.tools : []
  return tools.some((item) => {
    const pattern = String(item || '').trim().toLowerCase()
    if (!pattern) return false
    if (pattern === '*') return true
    if (!pattern.includes('*')) return pattern === target
    return new RegExp(`^${pattern.split('*').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`).test(target)
  })
}

export function riskToText(level) {
  if (level === 'low') return '低风险'
  if (level === 'high') return '高风险'
  return '中风险'
}

export function toolApprovalSummary(risk, req) {
  const detail = req?.reason ? safeExcerpt(req.reason, 180) : ''
  return clip([risk?.summary, detail].filter(Boolean).join(' · '), 260)
}
