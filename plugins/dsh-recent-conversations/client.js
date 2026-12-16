/**
 * dsh-recent-sessions — Client half.
 *
 * Renders a "Recent" list above the Workspaces region in the left sidebar:
 * the five most recently active conversations, with a Load more button that
 * reveals five more per click. The component lives in the shell overlay slot
 * only to receive the standard session/workspace hooks; its DOM is portalled
 * into the sidebar itself so it follows the column layout and theme.
 */
window.__ModuleLoader__.load({
  id: 'dsh-recent-conversations',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement

    const NS = 'recent-sessions'
    const PAGE = 5

    const DICT = {
      zh: {
        title: '最近',
        collapse: '收起',
        expand: '展开',
        more: '加载更多',
        untitled: '未命名对话',
        justNow: '刚刚',
        minutes: '{n} 分钟前',
        hours: '{n} 小时前',
        days: '{n} 天前',
      },
      en: {
        title: 'Recent',
        collapse: 'Collapse',
        expand: 'Expand',
        more: 'Load more',
        untitled: 'Untitled conversation',
        justNow: 'just now',
        minutes: '{n}m ago',
        hours: '{n}h ago',
        days: '{n}d ago',
      },
    }

    const CSS = `
.dsh-recent-host{flex:none;min-width:0;box-sizing:border-box}
.dsh-recent-section{display:flex;flex-direction:column;gap:1px;padding:0 0 2px}
.dsh-recent-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 6px 2px 8px}
.dsh-recent-title{font-size:12px;line-height:16px;font-weight:500;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}
.dsh-recent-toggle{flex:none;height:22px;padding:0 6px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));font:inherit;font-size:11px;line-height:22px;cursor:pointer}
.dsh-recent-toggle:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08));color:var(--dsw-alias-label-primary)}
.dsh-recent-row{display:flex;align-items:center;gap:8px;width:100%;min-height:32px;padding:6px 8px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:18px;text-align:left;cursor:pointer}
.dsh-recent-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}
.dsh-recent-row[aria-current="true"]{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08));font-weight:500}
.dsh-recent-name{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-recent-time{flex:none;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}
.dsh-recent-more{height:28px;margin:2px 8px 0;padding:0 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer}
.dsh-recent-more:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08));color:var(--dsw-alias-label-primary)}
`

    let pluginCtx = null
    let hostEl = null
    const COLLAPSED_KEY = 'dsh-recent-sessions:collapsed'
    const LIMIT_KEY = 'dsh-recent-sessions:limit'

    function readCollapsed() {
      try {
        return window.localStorage.getItem(COLLAPSED_KEY) === '1'
      } catch (error) {
        return false
      }
    }

    function storeCollapsed(value) {
      try {
        window.localStorage.setItem(COLLAPSED_KEY, value ? '1' : '0')
      } catch (error) {
        // Persistence is optional.
      }
    }

    function activeLocaleId() {
      try {
        const locale = pluginCtx && pluginCtx.get('locale')
        if (locale && typeof locale.getLocale === 'function') {
          const snapshot = locale.getLocale()
          if (snapshot && typeof snapshot.active === 'string') return snapshot.active
        }
      } catch (error) {
        // Fall through to the default locale.
      }
      return 'zh-CN'
    }

    function fallbackT(key, args) {
      const dict = /^zh/i.test(activeLocaleId()) ? DICT.zh : DICT.en
      const raw = dict[key] ?? DICT.zh[key] ?? key
      return args ? raw.replace(/\{(\w+)\}/g, (_, name) => String(args[name] ?? '')) : raw
    }

    function getT() {
      const locale = pluginCtx && pluginCtx.get('locale')
      if (locale && typeof locale.bind === 'function') {
        try {
          const bound = locale.bind(NS)
          if (typeof bound === 'function') {
            return (key, args) => {
              let text
              try {
                text = bound(key, args)
              } catch (error) {
                text = undefined
              }
              if (typeof text === 'string' && text !== key) return text
              return fallbackT(key, args)
            }
          }
        } catch (error) {
          // Fall through to the built-in dictionaries.
        }
      }
      return fallbackT
    }

    function ensureStyles() {
      if (typeof document === 'undefined') return () => {}
      const existing = document.querySelector('style[data-dsh-recent-sessions]')
      if (existing) return () => {}
      const el = document.createElement('style')
      el.setAttribute('data-dsh-recent-sessions', '')
      el.textContent = CSS
      document.head.appendChild(el)
      return () => el.remove()
    }

    /** Keep our section mounted as the first child of the Workspaces region. */
    function ensureHost() {
      if (typeof document === 'undefined') return null
      const slot = document.querySelector('[data-slot="sidebar.workspaces"]')
      const region = slot && slot.parentElement
      if (!region) return null
      if (!hostEl) {
        hostEl = document.createElement('div')
        hostEl.className = 'dsh-recent-host'
        hostEl.setAttribute('data-dsh-recent-sessions-host', '')
      }
      if (region.firstElementChild !== hostEl) region.insertBefore(hostEl, region.firstChild)
      // The sidebar marks its scrollport only while the wide column is shown.
      hostEl.hidden = !document.querySelector('[data-sidebar-scrollport]')
      return hostEl
    }

    function openSession(sessionId) {
      try {
        const ui = pluginCtx && (pluginCtx.get('uiWorkspace') || pluginCtx.uiWorkspace)
        if (ui && typeof ui.openSession === 'function') ui.openSession(sessionId)
      } catch (error) {
        // Navigation failure must not break the list.
      }
    }

    function currentConversationId(list) {
      const byId = list && list.byId ? list.byId : {}
      let row = Object.values(byId).find((item) => item && item.retainedBy && (item.retainedBy.mainView || 0) > 0)
      const seen = new Set()
      while (row && (row.origin === 'subagent' || row.origin === 'side') && row.parentId && !seen.has(row.id)) {
        seen.add(row.id)
        row = byId[row.parentId]
      }
      return row ? row.id : ''
    }

    function buildRows(sessions, workspaces) {
      if (!sessions || !sessions.byId) return []
      const rawArchived = workspaces && workspaces.archivedSessionIds
      const archived = rawArchived instanceof Set
        ? rawArchived
        : new Set(Array.isArray(rawArchived) ? rawArchived : rawArchived ? Array.from(rawArchived) : [])
      const currentId = currentConversationId(sessions)
      const ids = Array.isArray(sessions.ids) ? sessions.ids : Object.keys(sessions.byId)
      const rows = []
      for (const id of ids) {
        const summary = sessions.byId[id]
        if (!summary || summary.blank) continue
        if (summary.origin === 'subagent' || summary.origin === 'side') continue
        if (archived.has(id)) continue
        rows.push({
          id,
          title: String(summary.title || summary.displayTitle || summary.name || '').trim(),
          updatedAt: Number(summary.updatedAt || 0),
          current: id === currentId,
        })
      }
      rows.sort((left, right) => right.updatedAt - left.updatedAt || (left.id < right.id ? 1 : left.id > right.id ? -1 : 0))
      return rows
    }

    function timeText(ms, now, t) {
      if (!ms) return ''
      const diff = Math.max(0, now - ms)
      const minutes = Math.floor(diff / 60000)
      if (minutes < 1) return t('justNow')
      if (minutes < 60) return t('minutes', { n: minutes })
      const hours = Math.floor(minutes / 60)
      if (hours < 24) return t('hours', { n: hours })
      const days = Math.floor(hours / 24)
      if (days < 30) return t('days', { n: days })
      const date = new Date(ms)
      const today = new Date(now)
      const month = date.getMonth() + 1
      const day = date.getDate()
      return date.getFullYear() === today.getFullYear()
        ? `${month}/${day}`
        : `${date.getFullYear()}/${month}/${day}`
    }

    function RecentSidebar(props) {
      const t = getT()

      // Re-render when the locale dictionary registers or the language switches.
      React.useSyncExternalStore(
        React.useCallback((onChange) => {
          const locale = pluginCtx && pluginCtx.get('locale')
          if (!locale || typeof locale.subscribe !== 'function') return () => {}
          return locale.subscribe(onChange)
        }, []),
        React.useCallback(() => {
          const locale = pluginCtx && pluginCtx.get('locale')
          const snapshot = locale && typeof locale.getSnapshot === 'function' ? locale.getSnapshot() : null
          return snapshot && typeof snapshot.revision === 'number' ? snapshot.revision : 0
        }, []),
        () => 0,
      )

      const sessions = typeof props.useSessions === 'function' ? props.useSessions((snapshot) => snapshot) : undefined
      const workspaces = typeof props.useWorkspaces === 'function' ? props.useWorkspaces((snapshot) => snapshot) : undefined
      const [limit, setLimit] = React.useState(PAGE)
      const [host, setHost] = React.useState(null)
      const [now, setNow] = React.useState(() => Date.now())
      const [collapsed, setCollapsed] = React.useState(() => readCollapsed())

      const toggleCollapsed = () => {
        const next = !collapsed
        storeCollapsed(next)
        if (next) {
          setLimit(PAGE)
          try {
            window.localStorage.removeItem(LIMIT_KEY)
          } catch (error) {
            // Cleanup of an older preference is optional.
          }
        }
        setCollapsed(next)
      }

      React.useEffect(() => {
        const update = () => {
          const el = ensureHost()
          if (el) setHost((current) => (current === el ? current : el))
        }
        update()
        const timer = window.setInterval(update, 500)
        return () => window.clearInterval(timer)
      }, [])

      React.useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 60000)
        return () => window.clearInterval(timer)
      }, [])

      if (!host) return null

      const rows = buildRows(sessions, workspaces)
      if (rows.length === 0) return ReactDOM.createPortal(null, host)
      const visible = rows.slice(0, limit)
      const canLoadMore = rows.length > visible.length

      return ReactDOM.createPortal(
        h(
          'section',
          { className: 'dsh-recent-section', 'aria-label': t('title') },
          h(
            'div',
            { className: 'dsh-recent-head' },
            h('span', { className: 'dsh-recent-title' }, t('title')),
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-recent-toggle',
                'aria-expanded': collapsed ? 'false' : 'true',
                onClick: toggleCollapsed,
              },
              collapsed ? t('expand') : t('collapse'),
            ),
          ),
          !collapsed ? visible.map((row) =>
            h(
              'button',
              {
                key: row.id,
                type: 'button',
                className: 'dsh-recent-row',
                title: row.title || t('untitled'),
                'aria-current': row.current ? 'true' : undefined,
                onClick: () => openSession(row.id),
              },
              h('span', { className: 'dsh-recent-name' }, row.title || t('untitled')),
              row.updatedAt ? h('span', { className: 'dsh-recent-time' }, timeText(row.updatedAt, now, t)) : null,
            ),
          ) : null,
          !collapsed && canLoadMore
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-recent-more',
                  onClick: () => setLimit((value) => value + PAGE),
                },
                t('more'),
              )
            : null,
        ),
        host,
      )
    }

    return {
      inject: ['slots', 'uiWorkspace'],
      apply(ctx) {
        pluginCtx = ctx

        ctx.effect(() => ensureStyles(), 'recent-sessions styles')

        ctx.effect(() => {
          const locale = ctx.get('locale')
          if (!locale || typeof locale.register !== 'function') return () => {}
          return locale.register(NS, { zh: DICT.zh, en: DICT.en })
        }, 'recent-sessions dictionaries')

        ctx.effect(() => () => {
          if (hostEl) {
            hostEl.remove()
            hostEl = null
          }
        }, 'recent-sessions sidebar host')

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'recent-sessions',
              order: 61,
              label: () => getT()('title'),
            },
            RecentSidebar,
          ),
        )
      },
    }
  },
})
