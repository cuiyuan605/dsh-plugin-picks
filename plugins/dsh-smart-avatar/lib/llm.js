import crypto from 'node:crypto'
import { clip, parseLooseJson } from './util.js'

const DEFAULT_TIMEOUT_MS = 90_000

function abortScope(timeoutMs, outer) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error('模型请求超时。')), timeoutMs)
  const onAbort = () => controller.abort(outer?.reason ?? new Error('请求已取消。'))
  if (outer) {
    if (outer.aborted) onAbort()
    else outer.addEventListener('abort', onAbort, { once: true })
  }
  return {
    signal: controller.signal,
    dispose() {
      clearTimeout(timer)
      outer?.removeEventListener('abort', onAbort)
    },
  }
}

function routeOf(ctx) {
  try {
    const selection = ctx.get('agentDefaultModel')?.currentSelection?.()
    if (selection && typeof selection === 'object' && selection.provider && selection.model) {
      return { provider: selection.provider, model: selection.model, reasoningEffort: selection.reasoningEffort }
    }
  } catch {
    // A deployment without the selection service reports a model-route error.
  }
  return null
}

export function createLlmClient(ctx, logger) {
  async function complete({ system, prompt, maxTokens = 2000, signal, timeoutMs = DEFAULT_TIMEOUT_MS }) {
    const llm = ctx.get('llm')
    if (!llm) throw new Error('模型服务不可用。')
    const route = routeOf(ctx)
    if (!route) throw new Error('无法确定当前默认模型，请先在 DSH 中配置模型。')
    const scope = abortScope(timeoutMs, signal)
    try {
      const request = { provider: route.provider, model: route.model, maxTokens }
      let prepared
      try {
        // Background summaries, rule suggestions, and planning benefit from low
        // latency much more than from maximum reasoning. Fall back to the
        // adapter default when the route does not accept this effort name.
        prepared = await llm.prepareCall({ ...request, reasoningEffort: 'low' }, scope.signal)
      } catch (error) {
        if (error && error.code === 'UNSUPPORTED_REASONING_EFFORT') {
          prepared = await llm.prepareCall(request, scope.signal)
        } else {
          throw error
        }
      }
      const options = {
        ...prepared.config,
        system,
        messages: [
          {
            id: `smart-avatar-${crypto.randomUUID()}`,
            role: 'user',
            content: [{ type: 'text', text: prompt }],
            source: { kind: 'user' },
          },
        ],
        signal: scope.signal,
      }
      let text = ''
      let failure = ''
      for await (const chunk of prepared.stream(options)) {
        if (!chunk || typeof chunk !== 'object') continue
        if (chunk.type === 'text-delta' && typeof chunk.text === 'string') text += chunk.text
        if (chunk.type === 'finish' && chunk.reason) {
          if (chunk.reason.kind === 'error') failure = chunk.reason.failure?.message || '模型请求失败。'
          else if (chunk.reason.kind === 'aborted') failure = chunk.reason.failure?.message || '模型请求已取消。'
        }
      }
      if (failure) throw new Error(failure)
      if (!text.trim()) throw new Error('模型没有返回文本。')
      return {
        text: text.trim(),
        provider: prepared.config.provider || route.provider,
        model: prepared.config.model || route.model,
      }
    } finally {
      scope.dispose()
    }
  }

  async function completeJson({ system, prompt, maxTokens = 2400, signal }) {
    const first = await complete({ system, prompt, maxTokens, signal })
    try {
      return { ...first, value: parseLooseJson(first.text) }
    } catch (error) {
      logger?.warn?.(`[smart-avatar] JSON parse failed, retrying once: ${clip(String(error?.message ?? error), 200)}`)
      const second = await complete({
        system: `${system}\n\n上次输出不是可解析的 JSON。请严格只输出一个 JSON 对象，不要 Markdown、代码块或额外文字。`,
        prompt,
        maxTokens,
        signal,
      })
      return { ...second, value: parseLooseJson(second.text) }
    }
  }

  return { complete, completeJson }
}
