/**
 * Remote Assist — Host half.
 *
 * Two small reverse proxies make a full DSH Web UI usable across a LAN:
 *
 *   1. share server  0.0.0.0:<random>  (this DSH)  ← Bearer <access code>
 *   2. viewer server 127.0.0.1:<random> (the viewer) ← capability token in /t/<token>/...
 *
 * The viewer panel embeds the second proxy. The viewer proxy strips its token
 * path and forwards to the first proxy, which strips the Bearer credential and
 * forwards to this DSH's loopback Web server with a server-side browser cookie.
 * The result is the remote DSH's own UI, not a reimplementation of it.
 */

import http from 'node:http'
import https from 'node:https'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { hostname as osHostname, networkInterfaces } from 'node:os'
import { brotliDecompressSync, gunzipSync, inflateSync } from 'node:zlib'

export const inject = ['webServer', 'connection']

const API_BASE = '/remote-assist/api'
const TOKEN_PATH = /^\/t\/([A-Za-z0-9_-]+)(\/.*)?$/
const HOP_BY_HOP = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'proxy-connection',
])

export function apply(ctx, config = {}) {
  const shareConfig = {
    port: Number.isInteger(config?.port) ? config.port : 0,
    bindHost: typeof config?.bindHost === 'string' && config.bindHost ? config.bindHost : '0.0.0.0',
  }

  /** @type {null | {server: import('node:http').Server, port: number, key: string, cookie: string, dshOrigin: string, hostname: string, startedAt: number, sockets: Set<import('node:net').Socket>}} */
  let share = null
  let shareStarting = null
  let launchSearch = null
  const connections = new Map()
  const connectionsByToken = new Map()

  const viewer = {
    server: null,
    port: null,
    ready: null,
    sockets: new Set(),
  }

  ctx.effect(
    () =>
      ctx.on('webserver/entry-url', (_baseUrl, entries) => {
        const scan = () => {
          for (const entry of Array.isArray(entries) ? entries : []) {
            if (!entry || typeof entry.url !== 'string') continue
            try {
              const url = new URL(entry.url)
              if (url.searchParams.has('token')) launchSearch = url.search
            } catch {
              // ignore malformed entries
            }
          }
        }
        scan()
        queueMicrotask(scan)
      }),
    'remote-assist: launch entry URL',
  )

  // ---------------------------------------------------------------------------
  // Small helpers
  // ---------------------------------------------------------------------------

  function log(level, message) {
    try {
      ctx.logger?.[level]?.(`[remote-assist] ${message}`)
    } catch {
      // logging must never be the reason a proxy fails
    }
  }

  function json(res, status, value) {
    const body = Buffer.from(`${JSON.stringify(value)}\n`, 'utf8')
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'content-length': String(body.length),
      'cache-control': 'no-store',
    })
    res.end(body)
  }

  function fail(res, status, code, message) {
    json(res, status, { error: code, message })
  }

  function secureEqual(a, b) {
    const left = createHash('sha256').update(String(a)).digest()
    const right = createHash('sha256').update(String(b)).digest()
    return timingSafeEqual(left, right)
  }

  function readBody(req, limit = 1_048_576) {
    return new Promise((resolve, reject) => {
      const chunks = []
      let size = 0
      req.on('data', (chunk) => {
        size += chunk.length
        if (size > limit) {
          reject(new Error('request body too large'))
          req.destroy()
          return
        }
        chunks.push(chunk)
      })
      req.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8')
        if (!text.trim()) return resolve({})
        try {
          resolve(JSON.parse(text))
        } catch {
          reject(new Error('request body is not valid JSON'))
        }
      })
      req.on('error', reject)
    })
  }

  function requestJson(target, options = {}) {
    return new Promise((resolve, reject) => {
      const url = new URL(target)
      const mod = url.protocol === 'https:' ? https : http
      const req = mod.request(
        {
          protocol: url.protocol,
          hostname: url.hostname,
          port: url.port || undefined,
          path: `${url.pathname}${url.search}`,
          method: options.method || 'GET',
          headers: {
            accept: 'application/json, text/plain, */*',
            ...(options.headers || {}),
          },
          timeout: options.timeoutMs || 5000,
          rejectUnauthorized: false,
        },
        (res) => {
          const chunks = []
          res.on('data', (chunk) => chunks.push(chunk))
          res.on('end', () => {
            resolve({
              status: res.statusCode || 0,
              headers: res.headers,
              text: Buffer.concat(chunks).toString('utf8'),
            })
          })
        },
      )
      req.on('timeout', () => req.destroy(new Error('request timed out')))
      req.on('error', reject)
      if (options.body !== undefined) req.write(options.body)
      req.end()
    })
  }

  function normalizeBase(input) {
    let value = String(input || '').trim()
    if (!value) throw new Error('请输入远程地址。')
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = `http://${value}`
    let url
    try {
      url = new URL(value)
    } catch {
      throw new Error('远程地址格式不正确。')
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('远程地址必须以 http:// 或 https:// 开头。')
    }
    if (url.username || url.password) throw new Error('远程地址中不要包含账号或密码。')
    if (url.pathname !== '/' || url.search || url.hash) {
      throw new Error('远程地址只填写主机和端口，例如 192.168.1.20:45871。')
    }
    return url.origin
  }

  function lanAddresses() {
    const seen = new Set()
    const result = []
    for (const entries of Object.values(networkInterfaces())) {
      for (const entry of entries || []) {
        if (entry.family !== 'IPv4' || entry.internal) continue
        if (entry.address.startsWith('169.254.')) continue
        if (seen.has(entry.address)) continue
        seen.add(entry.address)
        result.push(entry.address)
      }
    }
    const rank = (address) => {
      if (address.startsWith('192.168.')) return 0
      if (address.startsWith('10.')) return 1
      if (/^172\.(1[6-9]|2\d|3[01])\./.test(address)) return 2
      return 3
    }
    result.sort((left, right) => rank(left) - rank(right) || left.localeCompare(right))
    return result
  }

  function viewerReady() {
    if (viewer.port) return Promise.resolve(viewer.port)
    return Promise.race([
      Promise.resolve(viewer.ready).then(() => {
        if (!viewer.port) throw new Error('查看器代理尚未启动。')
        return viewer.port
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('查看器代理启动超时。')), 3000)),
    ])
  }

  function publicConnection(conn) {
    return {
      id: conn.id,
      name: conn.name,
      address: conn.address,
      remoteHost: conn.remoteHost,
      createdAt: conn.createdAt,
      viewerUrl: viewer.port ? `http://127.0.0.1:${viewer.port}/t/${conn.token}/` : null,
    }
  }

  async function status() {
    try {
      await viewerReady()
    } catch {
      // status should still answer while the viewer is starting or failed
    }
    return {
      share: share
        ? {
            active: true,
            port: share.port,
            key: share.key,
            hostname: share.hostname,
            startedAt: share.startedAt,
            urls: shareUrls(share.port),
          }
        : { active: false },
      viewer: { port: viewer.port, ready: Boolean(viewer.port) },
      connections: [...connections.values()].map(publicConnection),
    }
  }

  function shareUrls(port) {
    const urls = lanAddresses().map((address) => `http://${address}:${port}`)
    return urls.length > 0 ? urls : [`http://127.0.0.1:${port}`]
  }

  // ---------------------------------------------------------------------------
  // HTML injection: make absolute /api calls stay under the viewer mount.
  // ---------------------------------------------------------------------------

  function injectHtml(html, prefix) {
    const prefixLiteral = JSON.stringify(prefix)
    const script = `<script>(function(){var P=${prefixLiteral};function fix(v){if(typeof v!=="string")return v;try{var u=new URL(v,location.href);if(u.origin===location.origin&&(u.pathname==="/api"||u.pathname.indexOf("/api/")===0)){return P+u.pathname.slice(1)+u.search+u.hash}}catch(e){}return v}var f=window.fetch;if(f){window.fetch=function(input,init){try{if(typeof input==="string"){input=fix(input)}else if(input&&typeof input==="object"&&typeof input.url==="string"){var fixed=fix(input.url);if(fixed!==input.url)input=new Request(fixed,input)}}catch(e){}return f.call(this,input,init)}}var open=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(method,url){var args=Array.prototype.slice.call(arguments);args[1]=fix(args[1]);return open.apply(this,args)};window.__DSH_REMOTE_ASSIST_PREFIX__=P})();</script>`
    let out = String(html)
    if (!/<base[\s>]/i.test(out)) {
      out = out.replace(/<head([^>]*)>/i, `<head$1><base href="./">`)
    }
    if (/<head[^>]*>/i.test(out)) {
      out = out.replace(/<head([^>]*)>/i, `<head$1>${script}`)
    } else {
      out = script + out
    }
    return out
  }

  // ---------------------------------------------------------------------------
  // Reverse proxy
  // ---------------------------------------------------------------------------

  function copyRequestHeaders(req, target, extra) {
    const headers = { ...req.headers }
    for (const name of HOP_BY_HOP) delete headers[name]
    delete headers.host
    delete headers.origin
    delete headers.referer
    delete headers.cookie
    delete headers.authorization
    delete headers['sec-fetch-site']
    delete headers['x-forwarded-for']
    delete headers['x-forwarded-host']
    delete headers['x-forwarded-proto']
    Object.assign(headers, extra || {})
    headers.host = target.host
    headers.origin = target.origin
    headers['sec-fetch-site'] = 'same-origin'
    return headers
  }

  function forwardHttp(req, res, options) {
    let target
    try {
      target = new URL(options.baseUrl)
    } catch {
      fail(res, 502, 'bad-upstream', '远程地址无效。')
      return
    }

    const headers = copyRequestHeaders(req, target, options.headers)
    if (options.injectHtml) headers['accept-encoding'] = 'identity'

    const mod = target.protocol === 'https:' ? https : http
    const upstream = mod.request(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port || undefined,
        method: req.method || 'GET',
        path: options.path || '/',
        headers,
        rejectUnauthorized: false,
      },
      (upstreamRes) => {
        const statusCode = upstreamRes.statusCode || 502
        const responseHeaders = {}
        for (let index = 0; index < upstreamRes.rawHeaders.length; index += 2) {
          const name = upstreamRes.rawHeaders[index].toLowerCase()
          const value = upstreamRes.rawHeaders[index + 1]
          if (HOP_BY_HOP.has(name)) continue
          if (name === 'set-cookie') continue
          if (name === 'x-frame-options') continue
          if (name === 'content-security-policy') continue
          if (name === 'content-security-policy-report-only') continue
          responseHeaders[name] = value
        }
        responseHeaders['referrer-policy'] = 'no-referrer'

        const contentType = String(upstreamRes.headers['content-type'] || '').toLowerCase()
        if (options.injectHtml && contentType.includes('text/html')) {
          const chunks = []
          upstreamRes.on('data', (chunk) => chunks.push(chunk))
          upstreamRes.on('end', () => {
            let body
            try {
              let buffer = Buffer.concat(chunks)
              const encoding = String(upstreamRes.headers['content-encoding'] || '').toLowerCase()
              if (encoding === 'gzip') buffer = gunzipSync(buffer)
              else if (encoding === 'deflate') buffer = inflateSync(buffer)
              else if (encoding === 'br') buffer = brotliDecompressSync(buffer)
              delete responseHeaders['content-encoding']
              body = injectHtml(buffer.toString('utf8'), options.prefix)
            } catch (error) {
              fail(res, 502, 'inject-failed', `无法注入查看器脚本：${error.message}`)
              return
            }
            const payload = Buffer.from(body, 'utf8')
            responseHeaders['content-length'] = String(payload.length)
            responseHeaders['cache-control'] = 'no-store'
            res.writeHead(statusCode, responseHeaders)
            res.end(payload)
          })
          upstreamRes.on('error', (error) => {
            if (!res.headersSent) fail(res, 502, 'upstream-error', error.message)
            else res.destroy()
          })
          return
        }

        if (options.injectHtml) responseHeaders['cache-control'] = 'no-store'
        res.writeHead(statusCode, responseHeaders)
        upstreamRes.pipe(res)
      },
    )

    upstream.on('error', (error) => {
      if (!res.headersSent) fail(res, 502, 'upstream-unreachable', error.message)
      else res.destroy()
    })
    req.pipe(upstream)
  }

  function forwardUpgrade(req, socket, head, options) {
    let target
    try {
      target = new URL(options.baseUrl)
    } catch {
      socket.end('HTTP/1.1 502 Bad Gateway\r\nconnection: close\r\n\r\n')
      return
    }

    const headers = copyRequestHeaders(req, target, options.headers)
    // copyRequestHeaders removes hop-by-hop fields for ordinary HTTP, but an
    // upgrade handshake needs these two back or Node never emits 'upgrade'.
    headers.connection = 'Upgrade'
    headers.upgrade = req.headers.upgrade || 'websocket'
    const mod = target.protocol === 'https:' ? https : http
    const upstream = mod.request(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port || undefined,
        method: 'GET',
        path: options.path || '/',
        headers,
        rejectUnauthorized: false,
      },
      (upstreamRes) => {
        const chunks = []
        upstreamRes.on('data', (chunk) => chunks.push(chunk))
        upstreamRes.on('end', () => {
          const body = Buffer.concat(chunks)
          const type = upstreamRes.headers['content-type'] || 'text/plain; charset=utf-8'
          socket.write(
            `HTTP/1.1 ${upstreamRes.statusCode || 502} ${upstreamRes.statusMessage || 'Error'}\r\n` +
              `content-type: ${type}\r\ncontent-length: ${body.length}\r\nconnection: close\r\n\r\n`,
          )
          socket.end(body)
        })
      },
    )

    upstream.on('upgrade', (upstreamRes, upstreamSocket, upstreamHead) => {
      const lines = [`HTTP/1.1 ${upstreamRes.statusCode || 101} ${upstreamRes.statusMessage || 'Switching Protocols'}`]
      for (let index = 0; index < upstreamRes.rawHeaders.length; index += 2) {
        lines.push(`${upstreamRes.rawHeaders[index]}: ${upstreamRes.rawHeaders[index + 1]}`)
      }
      socket.write(`${lines.join('\r\n')}\r\n\r\n`)
      if (upstreamHead?.length) socket.write(upstreamHead)
      if (head?.length) upstreamSocket.write(head)

      const close = () => {
        try {
          upstreamSocket.destroy()
        } catch {
          // ignore
        }
        try {
          socket.destroy()
        } catch {
          // ignore
        }
      }
      upstreamSocket.on('error', close)
      socket.on('error', close)
      upstreamSocket.on('close', close)
      socket.on('close', close)
      upstreamSocket.pipe(socket)
      socket.pipe(upstreamSocket)
      options.onSocket?.(socket)
    })

    upstream.on('error', () => {
      if (!socket.destroyed) socket.end('HTTP/1.1 502 Bad Gateway\r\nconnection: close\r\n\r\n')
    })
    upstream.end()
  }

  // ---------------------------------------------------------------------------
  // Share server (LAN side)
  // ---------------------------------------------------------------------------

  function shareAuthorized(req) {
    if (!share) return false
    let presented = ''
    const auth = req.headers.authorization
    if (typeof auth === 'string' && /^Bearer\s+/i.test(auth)) {
      presented = auth.replace(/^Bearer\s+/i, '').trim()
    }
    if (!presented) {
      try {
        const url = new URL(req.url || '/', 'http://dsh.invalid')
        presented = url.searchParams.get('key') || ''
      } catch {
        presented = ''
      }
    }
    return presented.length > 0 && secureEqual(presented, share.key)
  }

  function handleShareHttp(req, res) {
    if (!shareAuthorized(req)) {
      fail(res, 401, 'unauthorized', '访问码不正确。')
      return
    }
    const url = new URL(req.url || '/', 'http://dsh.invalid')
    if (url.pathname === '/__remote_assist__/status') {
      json(res, 200, {
        ok: true,
        host: share.hostname,
        port: share.port,
        startedAt: share.startedAt,
        version: 1,
      })
      return
    }
    if (url.pathname === '/__remote_assist__/ping') {
      json(res, 200, { ok: true })
      return
    }
    forwardHttp(req, res, {
      baseUrl: share.dshOrigin,
      path: `${url.pathname}${url.search}`,
      headers: {
        cookie: share.cookie,
        origin: share.dshOrigin,
      },
      injectHtml: false,
    })
  }

  function handleShareUpgrade(req, socket, head) {
    if (!shareAuthorized(req)) {
      socket.end('HTTP/1.1 401 Unauthorized\r\nconnection: close\r\n\r\n')
      return
    }
    const url = new URL(req.url || '/', 'http://dsh.invalid')
    forwardUpgrade(req, socket, head, {
      baseUrl: share.dshOrigin,
      path: `${url.pathname}${url.search}`,
      headers: {
        cookie: share.cookie,
        origin: share.dshOrigin,
      },
      onSocket: (upstreamSocket) => {
        share?.sockets.add(upstreamSocket)
        upstreamSocket.on('close', () => share?.sockets.delete(upstreamSocket))
      },
    })
  }

  function createShareServer() {
    const server = http.createServer(handleShareHttp)
    server.on('upgrade', handleShareUpgrade)
    server.on('connection', (socket) => {
      share?.sockets.add(socket)
      socket.on('close', () => share?.sockets.delete(socket))
    })
    return server
  }

  function stopShare() {
    if (!share) return
    const previous = share
    share = null
    try {
      previous.server.close()
    } catch {
      // ignore
    }
    try {
      previous.server.closeAllConnections?.()
    } catch {
      // ignore
    }
    for (const socket of previous.sockets) {
      try {
        socket.destroy()
      } catch {
        // ignore
      }
    }
    previous.sockets.clear()
    log('info', 'sharing stopped')
  }

  async function resolveShareCredential(cookieHint) {
    const origin = ctx.webServer.getOrigin()
    const candidate = typeof cookieHint === 'string' ? cookieHint.trim() : ''
    const isDshPage = (text) => /__DSH_BOOT__|DeepSeek Harness|id="root"/i.test(text)

    // The normal path: the browser that clicked "start sharing" already holds
    // this authority's page Cookie. Reuse it instead of minting another one.
    if (candidate) {
      const probe = await requestJson(new URL('/', origin).href, {
        headers: { accept: 'text/html', cookie: candidate },
      })
      if (probe.status === 200 && isDshPage(probe.text)) return { origin, cookie: candidate }
    }

    // A remote or non-loopback page may hold a Cookie for another authority.
    // Fall back to the launch token contributed by the authentication plugin
    // through webserver/entry-url.
    if (launchSearch) {
      const tokenUrl = new URL('/', origin)
      tokenUrl.search = launchSearch
      const auth = await requestJson(tokenUrl.href, { headers: { accept: 'text/html' } })
      const raw = auth.headers['set-cookie']
      const cookies = Array.isArray(raw) ? raw : raw ? [raw] : []
      const cookie = cookies
        .map((value) => String(value).split(';', 1)[0].trim())
        .filter(Boolean)
        .join('; ')
      if (cookie) {
        const probe = await requestJson(new URL('/', origin).href, {
          headers: { accept: 'text/html', cookie },
        })
        if (probe.status === 200 && isDshPage(probe.text)) return { origin, cookie }
      }
    }

    throw new Error(
      '无法建立共享会话。请从本机 127.0.0.1 打开这个 DSH 后再试；如果刚更新插件，请重启 DSH。',
    )
  }

  function startShare(cookieHint) {
    if (share) return status()
    if (!shareStarting) {
      shareStarting = startShareOnce(cookieHint).finally(() => {
        shareStarting = null
      })
    }
    return shareStarting
  }

  async function startShareOnce(cookieHint) {
    if (share) return status()
    const { origin, cookie } = await resolveShareCredential(cookieHint)
    const key = randomBytes(24).toString('base64url')
    const state = {
      server: null,
      port: 0,
      key,
      cookie,
      dshOrigin: origin,
      hostname: osHostname(),
      startedAt: Date.now(),
      sockets: new Set(),
    }
    const server = createShareServer(state)
    state.server = server
    const port = Number.isInteger(shareConfig.port) && shareConfig.port > 0 ? shareConfig.port : 0
    share = state
    try {
      await new Promise((resolve, reject) => {
        const onError = (error) => {
          server.off('listening', onListening)
          reject(error)
        }
        const onListening = () => {
          server.off('error', onError)
          resolve()
        }
        server.once('error', onError)
        server.once('listening', onListening)
        server.listen(port, shareConfig.bindHost)
      })
      const address = server.address()
      state.port = typeof address === 'object' && address ? address.port : port
      log('info', `sharing on ${shareConfig.bindHost}:${state.port}`)
      return status()
    } catch (error) {
      share = null
      try {
        server.close()
      } catch {
        // ignore
      }
      throw new Error(`无法开启共享端口：${error.message}`)
    }
  }

  async function rotateShare() {
    if (!share) throw new Error('当前没有开启共享。')
    share.key = randomBytes(24).toString('base64url')
    // The viewer proxy keeps connections in memory; update the ones that point
    // at this machine so an open remote view keeps working after rotation.
    for (const conn of connections.values()) {
      try {
        const url = new URL(conn.baseUrl)
        if (Number(url.port || (url.protocol === 'https:' ? 443 : 80)) === share.port) {
          conn.key = share.key
        }
      } catch {
        // ignore
      }
    }
    return status()
  }

  // ---------------------------------------------------------------------------
  // Viewer server (local side)
  // ---------------------------------------------------------------------------

  function resolveViewerToken(url) {
    const match = TOKEN_PATH.exec(url.pathname)
    if (!match) return null
    const connection = connectionsByToken.get(match[1])
    if (!connection) return null
    return { connection, token: match[1], rest: match[2], pathname: url.pathname }
  }

  function handleViewerHttp(req, res) {
    const url = new URL(req.url || '/', 'http://dsh.invalid')
    const resolved = resolveViewerToken(url)
    if (!resolved) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
      res.end('Remote Assist viewer not found.\n')
      return
    }
    if (resolved.rest === undefined) {
      res.writeHead(308, { location: `/t/${resolved.token}/`, 'cache-control': 'no-store' })
      res.end()
      return
    }
    const { connection, rest } = resolved
    const socket = req.socket
    connection.sockets.add(socket)
    socket.on('close', () => connection.sockets.delete(socket))
    forwardHttp(req, res, {
      baseUrl: connection.baseUrl,
      path: `${rest}${url.search}`,
      headers: {
        authorization: `Bearer ${connection.key}`,
      },
      prefix: `/t/${resolved.token}/`,
      injectHtml: true,
    })
  }

  function handleViewerUpgrade(req, socket, head) {
    const url = new URL(req.url || '/', 'http://dsh.invalid')
    const resolved = resolveViewerToken(url)
    if (!resolved || resolved.rest === undefined) {
      socket.destroy()
      return
    }
    forwardUpgrade(req, socket, head, {
      baseUrl: resolved.connection.baseUrl,
      path: `${resolved.rest}${url.search}`,
      headers: {
        authorization: `Bearer ${resolved.connection.key}`,
      },
      onSocket: (upstreamSocket) => {
        resolved.connection.sockets.add(upstreamSocket)
        upstreamSocket.on('close', () => resolved.connection.sockets.delete(upstreamSocket))
      },
    })
  }

  // ---------------------------------------------------------------------------
  // Management API
  // ---------------------------------------------------------------------------

  function isOwnerPeer(peer) {
    return Boolean(peer && peer.principal && peer.principal.kind === 'owner')
  }

  function localAuthorized(req, peer) {
    if (isOwnerPeer(peer)) return true
    try {
      const admission = ctx.connection.admit({
        headers: req.headers,
        method: req.method,
        url: req.url,
        socket: req.socket,
      })
      return isOwnerPeer(admission && admission.peer)
    } catch {
      return false
    }
  }

  async function addConnection(body) {
    const base = normalizeBase(body?.address)
    const key = String(body?.key || '').trim()
    if (!key) throw new Error('请输入访问码。')
    const checked = await requestJson(new URL('/__remote_assist__/status', base).href, {
      headers: { authorization: `Bearer ${key}` },
      timeoutMs: 6000,
    })
    if (checked.status === 401) throw new Error('访问码不正确。')
    if (checked.status !== 200) throw new Error(`远程 DSH 没有响应（HTTP ${checked.status}）。`)
    let remote = {}
    try {
      remote = JSON.parse(checked.text)
    } catch {
      throw new Error('远程返回了无法识别的数据，请确认地址指向另一台 DSH 的远程协助共享端口。')
    }
    if (!remote || remote.ok !== true) throw new Error('远程没有开启远程协助共享。')

    await viewerReady()
    const id = `conn_${randomBytes(6).toString('hex')}`
    const token = randomBytes(24).toString('base64url')
    const connection = {
      id,
      name: String(body?.name || '').trim() || remote.host || base,
      address: base,
      baseUrl: base,
      key,
      token,
      remoteHost: remote.host || base,
      createdAt: Date.now(),
      sockets: new Set(),
    }
    connections.set(id, connection)
    connectionsByToken.set(token, connection)
    return publicConnection(connection)
  }

  function removeConnection(id) {
    const connection = connections.get(id)
    if (!connection) return false
    connections.delete(id)
    connectionsByToken.delete(connection.token)
    for (const socket of connection.sockets) {
      try {
        socket.destroy()
      } catch {
        // ignore
      }
    }
    connection.sockets.clear()
    return true
  }

  async function handleApi(req, res, peer) {
    if (!localAuthorized(req, peer)) {
      fail(res, 401, 'unauthorized', '需要已登录的 DSH 页面。')
      return
    }

    let url
    try {
      url = new URL(req.url || '/', 'http://dsh.invalid')
    } catch {
      fail(res, 400, 'bad-request', '无效的请求地址。')
      return
    }
    const suffix = url.pathname.slice(API_BASE.length) || '/'

    try {
      if (suffix === '/status' && req.method === 'GET') {
        json(res, 200, await status())
        return
      }
      if (suffix === '/share/start' && req.method === 'POST') {
        json(res, 200, await startShare(req.headers.cookie))
        return
      }
      if (suffix === '/share/stop' && req.method === 'POST') {
        stopShare()
        json(res, 200, await status())
        return
      }
      if (suffix === '/share/rotate' && req.method === 'POST') {
        json(res, 200, await rotateShare())
        return
      }
      if (suffix === '/connections' && req.method === 'POST') {
        const body = await readBody(req)
        const connection = await addConnection(body)
        json(res, 200, { connection, status: await status() })
        return
      }

      const match = /^\/connections\/([^/]+)$/.exec(suffix)
      if (match && req.method === 'DELETE') {
        const removed = removeConnection(decodeURIComponent(match[1]))
        if (!removed) {
          fail(res, 404, 'not-found', '连接不存在。')
          return
        }
        json(res, 200, await status())
        return
      }

      fail(res, 404, 'not-found', '未知的远程协助操作。')
    } catch (error) {
      fail(res, 400, 'operation-failed', error instanceof Error ? error.message : String(error))
    }
  }

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------

  ctx.effect(() => {
    const disposers = [
      ctx.webServer.register({ kind: 'exact', path: API_BASE, handler: handleApi, auth: 'required' }),
      ctx.webServer.register({ kind: 'prefix', path: API_BASE, handler: handleApi, auth: 'required' }),
    ]
    return () => {
      for (const dispose of disposers) {
        try {
          dispose()
        } catch {
          // ignore
        }
      }
    }
  }, 'remote-assist: management routes')

  ctx.effect(() => {
    const server = http.createServer(handleViewerHttp)
    viewer.server = server
    server.on('upgrade', handleViewerUpgrade)
    server.on('connection', (socket) => {
      viewer.sockets.add(socket)
      socket.on('close', () => viewer.sockets.delete(socket))
    })
    viewer.ready = new Promise((resolve, reject) => {
      const onError = (error) => {
        server.off('listening', onListening)
        reject(error)
      }
      const onListening = () => {
        server.off('error', onError)
        resolve()
      }
      server.once('error', onError)
      server.once('listening', onListening)
      server.listen(0, '127.0.0.1')
    })
    viewer.ready.catch(() => {})
    viewer.ready.then(() => {
      const address = server.address()
      viewer.port = typeof address === 'object' && address ? address.port : null
      log('info', `viewer proxy on 127.0.0.1:${viewer.port}`)
    }, (error) => {
      log('warn', `viewer proxy failed: ${error.message}`)
    })
    return () => {
      try {
        server.close()
      } catch {
        // ignore
      }
      try {
        server.closeAllConnections?.()
      } catch {
        // ignore
      }
      for (const socket of viewer.sockets) {
        try {
          socket.destroy()
        } catch {
          // ignore
        }
      }
      viewer.sockets.clear()
      viewer.port = null
    }
  }, 'remote-assist: viewer proxy')

  ctx.effect(() => () => {
    stopShare()
    for (const connection of connections.values()) {
      for (const socket of connection.sockets) {
        try {
          socket.destroy()
        } catch {
          // ignore
        }
      }
      connection.sockets.clear()
    }
    connections.clear()
    connectionsByToken.clear()
  }, 'remote-assist: lifecycle')
}
