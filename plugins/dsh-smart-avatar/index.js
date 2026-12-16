import { createLlmClient } from './lib/llm.js'
import { SmartAvatarRuntime } from './lib/runtime.js'
import { createStore } from './lib/store.js'

export const inject = ['webServer', 'connection']

const API_BASE = '/smart-avatar/api'
const VERSION = '1.0.0'

function sendJson(res, status, value) {
  const body = Buffer.from(`${JSON.stringify(value)}\n`, 'utf8')
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(body.length),
    'cache-control': 'no-store',
  })
  res.end(body)
}

function sendFailure(res, status, code, message) {
  sendJson(res, status, { error: code, message })
}

function readBody(req, limit = 1_048_576) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('请求内容过大。'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8')
      if (!text.trim()) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(text))
      } catch {
        reject(new Error('请求内容不是有效的 JSON。'))
      }
    })
    req.on('error', reject)
  })
}

function isOwner(peer) {
  return Boolean(peer && peer.principal && peer.principal.kind === 'owner')
}

function authorized(ctx, req, peer) {
  if (isOwner(peer)) return true
  try {
    const admission = ctx.connection.admit({
      headers: req.headers,
      method: req.method,
      url: req.url,
      socket: req.socket,
    })
    return isOwner(admission && admission.peer)
  } catch {
    return false
  }
}

export function apply(ctx, config = {}) {
  const logger = ctx.logger
  const store = createStore({ logger })
  store.load()
  store.prune()
  const llm = createLlmClient(ctx, logger)
  const runtime = new SmartAvatarRuntime({ ctx, store, llm, logger })

  const started = runtime.start().catch((error) => {
    logger?.error?.(`[smart-avatar] startup failed: ${String(error?.stack || error)}`)
  })

  ctx.effect(() => () => {
    runtime.stop()
    store.close()
  }, 'smart-avatar: state and listeners')

  async function handleApi(req, res, peer) {
    if (!authorized(ctx, req, peer)) {
      sendFailure(res, 401, 'unauthorized', '需要已登录的 DSH 页面。')
      return
    }
    let url
    try {
      url = new URL(req.url || '/', 'http://dsh.invalid')
    } catch {
      sendFailure(res, 400, 'bad-request', '无效的请求地址。')
      return
    }
    const suffix = url.pathname.slice(API_BASE.length) || '/'
    try {
      if (suffix === '/state' && (req.method === 'GET' || req.method === 'HEAD')) {
        sendJson(res, 200, runtime.clientState())
        return
      }
      if (suffix === '/export' && req.method === 'GET') {
        const body = Buffer.from(`${JSON.stringify(runtime.exportData(), null, 2)}\n`, 'utf8')
        res.writeHead(200, {
          'content-type': 'application/json; charset=utf-8',
          'content-disposition': `attachment; filename="smart-avatar-${new Date().toISOString().slice(0, 10)}.json"`,
          'content-length': String(body.length),
          'cache-control': 'no-store',
        })
        res.end(body)
        return
      }
      if (suffix === '/chat' && req.method === 'POST') {
        const body = await readBody(req)
        const result = await runtime.chat(body.text)
        sendJson(res, 200, { ok: true, ...result })
        return
      }
      if (suffix === '/mode' && req.method === 'POST') {
        const body = await readBody(req)
        await runtime.setManaged(body.managed === true)
        sendJson(res, 200, { ok: true, state: runtime.clientState() })
        return
      }
      if (suffix === '/task' && req.method === 'POST') {
        const body = await readBody(req)
        const state = await runtime.taskAction(body.id, body.action, body.patch || {})
        sendJson(res, 200, { ok: true, state })
        return
      }
      if (suffix === '/project' && req.method === 'POST') {
        const body = await readBody(req)
        const state = await runtime.projectAction(body.id, body.action, body)
        sendJson(res, 200, { ok: true, state })
        return
      }
      if (suffix === '/rule' && req.method === 'POST') {
        const body = await readBody(req)
        const state = await runtime.ruleAction(body.id, body.action, body)
        sendJson(res, 200, { ok: true, state })
        return
      }
      if (suffix === '/rules/analyze' && req.method === 'POST') {
        const result = await runtime.maybeAnalyzeRules({ force: true, throwOnError: true })
        sendJson(res, 200, {
          ok: true,
          created: result.created?.length || 0,
          skipped: result.skipped === true,
          reason: result.reason || '',
          state: runtime.clientState(),
        })
        return
      }
      if (suffix === '/summary' && req.method === 'POST') {
        const body = await readBody(req)
        const summary = await runtime.generateSummary(body.date, { throwOnError: true })
        void runtime.maybeAnalyzeRules({ auto: true })
        sendJson(res, 200, { ok: true, summary, state: runtime.clientState() })
        return
      }
      if (suffix === '/settings' && req.method === 'POST') {
        const body = await readBody(req)
        const state = await runtime.settingsAction(body.patch && typeof body.patch === 'object' ? body.patch : body)
        sendJson(res, 200, { ok: true, state })
        return
      }
      if (suffix === '/reset' && req.method === 'POST') {
        const body = await readBody(req)
        if (body.confirm !== true) {
          sendFailure(res, 400, 'confirmation-required', '需要明确确认后才能清空数据。')
          return
        }
        const state = await runtime.resetData()
        sendJson(res, 200, { ok: true, state })
        return
      }
      sendFailure(res, 404, 'not-found', '未知的分身操作。')
    } catch (error) {
      const message = String(error?.message || error)
      logger?.warn?.(`[smart-avatar] API ${suffix} failed: ${message}`)
      sendFailure(res, 400, 'operation-failed', message)
    }
  }

  ctx.effect(() => {
    const disposers = [
      ctx.webServer.register({ kind: 'prefix', path: API_BASE, handler: handleApi, auth: 'required' }),
      ctx.webServer.register({ kind: 'exact', path: API_BASE, handler: handleApi, auth: 'required' }),
    ]
    return () => {
      for (const dispose of disposers) {
        try { dispose() } catch { /* ignore */ }
      }
    }
  }, 'smart-avatar: API routes')

  logger?.info?.(`[smart-avatar] v${VERSION} ready; state at ${store.filePath}`)
  void started
}
