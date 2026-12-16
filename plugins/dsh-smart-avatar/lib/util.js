import crypto from 'node:crypto'
import path from 'node:path'

export const DEFAULT_TIMEZONE = 'Australia/Perth'

export function nowMs() {
  return Date.now()
}

export function makeId(prefix) {
  return `${prefix}_${crypto.randomUUID()}`
}

export function stableId(prefix, value) {
  return `${prefix}_${crypto.createHash('sha1').update(String(value)).digest('hex').slice(0, 12)}`
}

export function clip(text, limit = 300) {
  const value = String(text ?? '').replace(/\s+/g, ' ').trim()
  return value.length <= limit ? value : `${value.slice(0, Math.max(0, limit - 1))}…`
}

export function redact(text) {
  let value = String(text ?? '')
  value = value.replace(/\b(?:sk|pk|rk|ak)-[A-Za-z0-9_-]{10,}\b/g, '[已脱敏]')
  value = value.replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}\b/gi, 'Bearer [已脱敏]')
  value = value.replace(
    /((?:api[_-]?key|access[_-]?token|refresh[_-]?token|secret|password|passwd|token)\s*[:=]\s*)([^\s,;'"]+)/gi,
    '$1[已脱敏]',
  )
  return value
}

export function safeExcerpt(text, limit = 260) {
  return clip(redact(text), limit)
}

export function normalizeKey(text) {
  return String(text ?? '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '').trim()
}

export function pathKeyOf(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  const resolved = path.resolve(raw)
  return (process.platform === 'win32' ? resolved.toLowerCase() : resolved).replace(/[\\/]+$/, '')
}

export function samePath(left, right) {
  return pathKeyOf(left) === pathKeyOf(right)
}

export function isPathInside(target, root) {
  if (!target || !root) return false
  const rel = path.relative(path.resolve(root), path.resolve(target))
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

export function messageText(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  const parts = []
  for (const block of content) {
    if (block && block.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
      parts.push(block.text)
    }
  }
  return parts.join('\n')
}

export function safeTimeZone(value) {
  const candidate = typeof value === 'string' && value.trim() ? value.trim() : DEFAULT_TIMEZONE
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: candidate }).format(0)
    return candidate
  } catch {
    return DEFAULT_TIMEZONE
  }
}

export function todayKey(timezone, time = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTimeZone(timezone),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(time))
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${map.year}-${map.month}-${map.day}`
}

export function localParts(timezone, time = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTimeZone(timezone),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  }).formatToParts(new Date(time))
  return Object.fromEntries(parts.map((part) => [part.type, part.value]))
}

export function localStamp(timezone, time = Date.now()) {
  const p = localParts(timezone, time)
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`
}

export function localDateTimeString(timezone, time = Date.now()) {
  const p = localParts(timezone, time)
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute} (${p.weekday})`
}

export function timezoneOffsetLabel(timezone, time = Date.now()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: safeTimeZone(timezone),
      timeZoneName: 'shortOffset',
    }).formatToParts(new Date(time))
    return parts.find((part) => part.type === 'timeZoneName')?.value || timezone
  } catch {
    return timezone
  }
}

export function clampInt(value, min, max, fallback) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, Math.trunc(number)))
}

export function normaliseTimeOfDay(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value ?? '')) ? String(value) : '22:00'
}

export function normalizeTodos(raw) {
  if (!Array.isArray(raw)) return []
  const statuses = new Set(['pending', 'in_progress', 'completed'])
  return raw
    .filter((item) => item && typeof item.content === 'string' && item.content.trim())
    .slice(0, 40)
    .map((item) => ({
      content: clip(item.content, 200),
      status: statuses.has(item.status) ? item.status : 'pending',
    }))
}

export function parseLooseJson(text) {
  const source = String(text ?? '').trim()
  if (!source) throw new Error('模型没有返回内容。')
  const unfenced = source.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
  const candidates = [unfenced]
  const first = unfenced.indexOf('{')
  const last = unfenced.lastIndexOf('}')
  if (first >= 0 && last > first) candidates.push(unfenced.slice(first, last + 1))
  const firstArray = unfenced.indexOf('[')
  const lastArray = unfenced.lastIndexOf(']')
  if (firstArray >= 0 && lastArray > firstArray) candidates.push(unfenced.slice(firstArray, lastArray + 1))
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate)
    } catch {
      // Try the next bounded form.
    }
  }
  const start = unfenced.search(/[{[]/)
  if (start >= 0) {
    const open = unfenced[start]
    const close = open === '{' ? '}' : ']'
    let depth = 0
    let inString = false
    let escaped = false
    for (let index = start; index < unfenced.length; index += 1) {
      const character = unfenced[index]
      if (inString) {
        if (escaped) escaped = false
        else if (character === '\\') escaped = true
        else if (character === '"') inString = false
        continue
      }
      if (character === '"') {
        inString = true
      } else if (character === open) {
        depth += 1
      } else if (character === close) {
        depth -= 1
        if (depth === 0) {
          try {
            return JSON.parse(unfenced.slice(start, index + 1))
          } catch {
            break
          }
        }
      }
    }
  }
  throw new Error(`模型返回的内容不是有效 JSON：${clip(source, 160)}`)
}
