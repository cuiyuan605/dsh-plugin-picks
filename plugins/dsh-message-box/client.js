window.__ModuleLoader__.load({
  id: 'dsh-message-box',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'message-box'
    const POS_KEY = 'dsh-message-box:position:v1'

    const DICT = {
      zh: {
        title: '消息盒子',
        back: '返回上一个对话',
        empty: '暂时没有新消息',
        emptyHint: '对话执行完成或需要你审批时，会出现在这里',
        approvalMeta: '等待审批 · {tool}',
        opLabel: '操作',
        detailLabel: '内容',
        noteLabel: '说明',
        approvalHint: '「允许一次」只放行这一次；「拒绝」会阻止这次操作。',
        approvalDefaultNote: '该操作超出当前权限范围，需要你确认。',
        kindShell: '执行终端命令',
        kindFile: '修改文件',
        kindPlugin: '安装或管理插件',
        kindNet: '访问网络',
        kindTask: '调用子任务',
        kindPresent: '提交交付物',
        kindUnknown: '未知操作',
        kindTool: '调用工具 {tool}',
        noteShell: '这条命令需要在沙箱外或更高权限下执行，执行前需要你确认。',
        noteFile: '这次操作会修改工作区之外的文件或目录，需要你确认。',
        notePlugin: '这次操作会安装、更新或移除插件，需要你确认。',
        noteNet: '这次操作会访问外部网络，需要你确认。',
        noteTask: '这次操作会启动子任务或提交交付物，需要你确认。',
        noteDefault: '该操作超出当前权限范围，需要你确认。',
        questionMeta: '等待你回答',
        doneMeta: '对话已完成',
        allow: '允许一次',
        reject: '拒绝',
        open: '打开对话',
        footer: '审批后任务会继续执行',
        untitled: '未命名对话',
        close: '关闭',
        dragHint: '拖动可调整位置',
      },
      en: {
        title: 'Message box',
        back: 'Back to previous conversation',
        empty: 'No new messages',
        emptyHint: 'Finished conversations and approval requests show up here',
        approvalMeta: 'Waiting for approval · {tool}',
        opLabel: 'Action',
        detailLabel: 'Content',
        noteLabel: 'Why',
        approvalHint: 'Allow once covers this request only; Reject blocks it.',
        approvalDefaultNote: 'This operation exceeds the current permission scope and needs your confirmation.',
        kindShell: 'Run a terminal command',
        kindFile: 'Modify files',
        kindPlugin: 'Install or manage plugins',
        kindNet: 'Access the network',
        kindTask: 'Run a sub-task',
        kindPresent: 'Present deliverables',
        kindUnknown: 'Unknown operation',
        kindTool: 'Call tool {tool}',
        noteShell: 'This command needs to run outside the sandbox or with higher privileges.',
        noteFile: 'This operation modifies files or folders outside the workspace.',
        notePlugin: 'This operation installs, updates, or removes plugins.',
        noteNet: 'This operation accesses the external network.',
        noteTask: 'This operation starts a sub-task or presents deliverables.',
        noteDefault: 'This operation exceeds the current permission scope.',
        questionMeta: 'Waiting for your answer',
        doneMeta: 'Conversation finished',
        allow: 'Allow once',
        reject: 'Reject',
        open: 'Open',
        footer: 'The task continues after you answer',
        untitled: 'Untitled conversation',
        close: 'Close',
        dragHint: 'Drag to move',
      },
    }

    const CSS = `
.dsh-mb-root{position:fixed;z-index:40;width:44px;height:44px;pointer-events:none;font-family:var(--dsw-font-family,inherit)}
.dsh-mb-root>*{pointer-events:auto}
.dsh-mb-bell{position:relative;width:44px;height:44px;border-radius:50%;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);display:flex;align-items:center;justify-content:center;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:var(--dsw-shadow-lv2,0 4px 12px rgba(0,0,0,.12));transition:background .15s ease,transform .15s ease}
.dsh-mb-bell:hover{background:var(--dsw-alias-bg-layer-2);transform:translateY(-1px)}
.dsh-mb-bell:active{cursor:grabbing}
.dsh-mb-bell[aria-expanded="true"]{background:var(--dsw-alias-bg-layer-2)}
.dsh-mb-badge{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--dsw-alias-state-error-primary);color:#fff;font-size:11px;line-height:18px;text-align:center;box-shadow:0 0 0 2px var(--dsw-alias-bg-base);pointer-events:none}
.dsh-mb-panel{position:fixed;max-height:min(62vh,540px);display:flex;flex-direction:column;background:var(--dsw-alias-bg-overlay);border:1px solid var(--dsw-alias-border-l2);border-radius:16px;box-shadow:var(--dsw-shadow-lv3,0 12px 32px rgba(0,0,0,.18));overflow:hidden}
.dsh-mb-head{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--dsw-alias-border-l1);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
.dsh-mb-head:active{cursor:grabbing}
.dsh-mb-title{flex:1;font-size:14px;font-weight:600;color:var(--dsw-alias-label-primary)}
.dsh-mb-count{font-size:12px;color:var(--dsw-alias-label-secondary)}
.dsh-mb-close{width:26px;height:26px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:16px;line-height:1}
.dsh-mb-close:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.1));color:var(--dsw-alias-label-primary)}
.dsh-mb-list{overflow:auto;padding:6px}
.dsh-mb-back{display:flex;align-items:center;gap:6px;width:100%;padding:7px 9px;margin:0 0 4px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;text-align:left;cursor:pointer}
.dsh-mb-back:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08));color:var(--dsw-alias-label-primary)}
.dsh-mb-back span:last-child{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-mb-item{display:flex;gap:10px;padding:10px;border-radius:10px;cursor:pointer}
.dsh-mb-item:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}
.dsh-mb-ico{width:26px;height:26px;border-radius:8px;flex:none;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.dsh-mb-ico[data-kind="approval"],.dsh-mb-ico[data-kind="question"]{background:var(--dsw-alias-state-warn-secondary,rgba(201,138,46,.18));color:var(--dsw-alias-state-warn-primary)}
.dsh-mb-ico[data-kind="done"]{background:var(--dsw-alias-state-success-tertiary,rgba(47,154,116,.16));color:var(--dsw-alias-state-success-primary)}
.dsh-mb-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.dsh-mb-name{font-size:13px;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-mb-meta{font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-mb-explain{display:flex;flex-direction:column;gap:3px;margin-top:2px}
.dsh-mb-line{font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.dsh-mb-line b{color:var(--dsw-alias-label-primary);font-weight:500;margin-right:4px}
.dsh-mb-code{margin:2px 0;padding:6px 8px;border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-family:ui-monospace,Consolas,monospace;font-size:11px;line-height:1.5;white-space:pre-wrap;word-break:break-all;max-height:76px;overflow:hidden}
.dsh-mb-hint{font-size:11px;line-height:1.5;color:var(--dsw-alias-state-warn-primary)}
.dsh-mb-actions{display:flex;gap:6px;margin-top:4px}
.dsh-mb-btn{height:26px;padding:0 10px;border-radius:7px;font-size:12px;cursor:pointer;border:1px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-primary)}
.dsh-mb-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}
.dsh-mb-btn[disabled]{opacity:.5;cursor:default}
.dsh-mb-btn-primary{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:#fff}
.dsh-mb-btn-primary:hover{background:var(--dsw-alias-brand-primary);filter:brightness(1.06)}
.dsh-mb-empty{padding:30px 16px;text-align:center;display:flex;flex-direction:column;gap:6px}
.dsh-mb-empty-title{font-size:13px;color:var(--dsw-alias-label-primary)}
.dsh-mb-empty-hint{font-size:12px;color:var(--dsw-alias-label-secondary)}
.dsh-mb-foot{padding:8px 14px;border-top:1px solid var(--dsw-alias-border-l1);font-size:11px;color:var(--dsw-alias-label-secondary)}
`

    /** Plugin context captured for locale lookup and navigation. */
    let pluginCtx = null

    function ensureStyles() {
      if (typeof document === 'undefined') return () => {}
      const found = document.querySelector('style[data-message-box]')
      if (found) return () => {}
      const tag = document.createElement('style')
      tag.setAttribute('data-message-box', '')
      tag.textContent = CSS
      document.head.appendChild(tag)
      return () => tag.remove()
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
          // Fall through to the built-in dictionary.
        }
      }
      return fallbackT
    }

    function openConversation(sessionId) {
      try {
        const ui = pluginCtx && pluginCtx.get('uiWorkspace')
        if (ui && typeof ui.openSession === 'function') ui.openSession(sessionId)
      } catch (error) {
        // Navigation failure must not break the inbox.
      }
    }

    function sessionIdOf(row) {
      const key = row && typeof row.getAttribute === 'function' ? row.getAttribute('data-row-key') : ''
      return typeof key === 'string' && key.startsWith('session:') ? key.slice('session:'.length) : ''
    }

    /** The conversation the user is currently looking at, read from the sidebar's selected row. */
    function activeSessionId() {
      try {
        return sessionIdOf(document.querySelector('[role="treeitem"][data-row-key^="session:"][aria-selected="true"]'))
      } catch (error) {
        return ''
      }
    }

    /** Scroll the sidebar's workspace tree so the given session row is visible. */
    function revealSession(sessionId) {
      if (!sessionId || typeof document === 'undefined') return
      const attempt = () => {
        try {
          const escaped = window.CSS && typeof window.CSS.escape === 'function' ? window.CSS.escape(sessionId) : sessionId
          const row = document.querySelector('[data-row-key="session:' + escaped + '"]')
          if (row && typeof row.scrollIntoView === 'function') row.scrollIntoView({ block: 'center', behavior: 'smooth' })
        } catch (error) {
          // The row is not rendered while its workspace group is collapsed.
        }
      }
      window.setTimeout(attempt, 80)
      window.setTimeout(attempt, 260)
      window.setTimeout(attempt, 520)
    }

    function viewport() {
      if (typeof window === 'undefined') return { w: 1200, h: 800 }
      return { w: window.innerWidth || 1200, h: window.innerHeight || 800 }
    }

    function clampPos(position, size) {
      const v = size || viewport()
      return {
        right: Math.min(Math.max(8, position.right), Math.max(8, v.w - 52)),
        bottom: Math.min(Math.max(8, position.bottom), Math.max(8, v.h - 52)),
      }
    }

    function defaultPos() {
      return { right: 24, bottom: 24 }
    }

    function readStoredPos() {
      const v = viewport()
      try {
        const raw = window.localStorage.getItem(POS_KEY)
        if (raw) {
          const parsed = JSON.parse(raw)
          if (Number.isFinite(parsed && parsed.right) && Number.isFinite(parsed && parsed.bottom)) {
            return clampPos(parsed, v)
          }
          if (Number.isFinite(parsed && parsed.left) && Number.isFinite(parsed && parsed.top)) {
            return clampPos({ right: v.w - parsed.left - 44, bottom: v.h - parsed.top - 44 }, v)
          }
        }
      } catch (error) {
        // Stored geometry is optional.
      }
      return defaultPos()
    }

    function storePos(position) {
      try {
        window.localStorage.setItem(POS_KEY, JSON.stringify(position))
      } catch (error) {
        // Persistence is optional.
      }
    }

    /** Read one standard snapshot hook without depending on its selector shape. */
    function readHook(hook, fallback) {
      if (typeof hook !== 'function') return fallback
      try {
        return hook((snapshot) => snapshot)
      } catch (error) {
        return fallback
      }
    }

    function eachStatus(status, visit) {
      if (!status) return
      if (typeof status.forEach === 'function') {
        status.forEach((value, key) => visit(key, value))
        return
      }
      if (typeof status === 'object') {
        for (const key of Object.keys(status)) visit(key, status[key])
      }
    }

    function buildItems(sessions, status, t) {
      const byId = sessions && sessions.byId ? sessions.byId : {}
      const items = []
      eachStatus(status, (sessionId, state) => {
        if (!state) return
        const row = byId[sessionId] || {}
        const title = row.title || row.displayTitle || row.name || t('untitled')
        const updatedAt = Number(row.updatedAt || row.time || row.lastUpdated || 0)
        const interaction = state.pendingInteraction
        if (interaction) {
          const kind = interaction.kind === 'approval' ? 'approval' : 'question'
          items.push({
            key: `${kind}:${sessionId}`,
            kind,
            sessionId,
            title,
            interaction,
            toolName: interaction.toolName,
            reason: interaction.reason,
            updatedAt,
          })
          return
        }
        if (state.completionUnread) {
          items.push({ key: `done:${sessionId}`, kind: 'done', sessionId, title, updatedAt })
        }
      })
      const rank = { approval: 0, question: 1, done: 2 }
      items.sort((left, right) => {
        if (rank[left.kind] !== rank[right.kind]) return rank[left.kind] - rank[right.kind]
        return right.updatedAt - left.updatedAt
      })
      return items
    }

    /** Official DeepSeek fish-mark geometry (MIT, from dsh-client-ui-primitives). */
    const FISH_PATH = 'M22.9168 1.43018C22.6713 1.31018 22.5658 1.53918 22.4223 1.65519C22.3733 1.69269 22.3318 1.74169 22.2903 1.78669C21.9317 2.1697 21.5127 2.42121 20.9657 2.39121C20.1657 2.34621 19.4827 2.59771 18.8787 3.20973C18.7502 2.45521 18.3236 2.0047 17.6746 1.71569C17.3351 1.56568 16.9916 1.41518 16.7536 1.08867C16.5876 0.856163 16.5421 0.597155 16.4591 0.341647C16.4061 0.187643 16.3536 0.0301382 16.1761 0.00363739C15.9836 -0.0263635 15.9081 0.135141 15.8326 0.270145C15.5306 0.822162 15.4136 1.43018 15.4251 2.0462C15.4516 3.43174 16.0366 4.53527 17.1991 5.3203C17.3311 5.4103 17.3651 5.5003 17.3236 5.63181C17.2441 5.90231 17.1501 6.16482 17.0671 6.43533C17.0141 6.60784 16.9351 6.64584 16.7501 6.57033C16.1121 6.30383 15.5611 5.90931 15.074 5.4328C14.2475 4.63328 13.5 3.75075 12.568 3.05973C12.349 2.89822 12.13 2.74822 11.9034 2.60522C10.9524 1.68169 12.028 0.923165 12.277 0.833162C12.5375 0.739159 12.3675 0.41615 11.5259 0.42015C10.6844 0.42365 9.91439 0.705658 8.93286 1.08117C8.78935 1.13767 8.63835 1.17867 8.48384 1.21267C7.59332 1.04367 6.66829 1.00617 5.70226 1.11517C3.88321 1.31768 2.43016 2.1777 1.36213 3.64575C0.0790928 5.4103 -0.222916 7.41536 0.146595 9.50642C0.535106 11.7105 1.66014 13.535 3.38869 14.9616C5.18125 16.4406 7.24581 17.1657 9.60138 17.0266C11.0319 16.9441 12.6245 16.7526 14.421 15.2321C14.874 15.4576 15.3496 15.5476 16.1381 15.6151C16.7456 15.6716 17.3306 15.5851 17.7836 15.4911C18.4931 15.3411 18.4441 14.6841 18.1876 14.5636C16.1081 13.595 16.5646 13.9891 16.1496 13.67C17.2061 12.42 18.8202 10.1979 19.3182 7.17235C19.3672 6.83834 19.4297 6.36783 19.4222 6.09732C19.4182 5.93231 19.4562 5.86831 19.6447 5.84931C20.1657 5.78931 20.6712 5.64681 21.1357 5.3913C22.4833 4.65528 23.0268 3.44624 23.1548 1.9972C23.1738 1.77569 23.1508 1.54668 22.9168 1.43018ZM11.1749 14.4736C9.15936 12.889 8.18184 12.3675 7.77832 12.39C7.40081 12.4125 7.46881 12.8445 7.55182 13.126C7.63882 13.404 7.75182 13.5955 7.91033 13.8396C8.01983 14.0011 8.09533 14.2411 7.80083 14.4216C7.15181 14.8231 6.02327 14.2866 5.97027 14.2601C4.65673 13.4865 3.5587 12.4655 2.78467 11.069C2.03715 9.72493 1.60314 8.28289 1.53164 6.74384C1.51264 6.37233 1.62214 6.24082 1.99215 6.17332C2.47916 6.08332 2.98118 6.06432 3.46769 6.13582C5.52476 6.43633 7.27581 7.35586 8.74385 8.8129C9.58188 9.64243 10.2159 10.634 10.8689 11.6025C11.5634 12.631 12.3105 13.611 13.262 14.4146C13.598 14.6961 13.866 14.9101 14.1225 15.0681C13.349 15.1546 12.058 15.1731 11.1749 14.4746L11.1749 14.4736ZM12.141 8.25988C12.141 8.09488 12.273 7.96338 12.439 7.96338C12.4765 7.96338 12.5105 7.97088 12.541 7.98188C12.5825 7.99688 12.6205 8.01938 12.6505 8.05338C12.7035 8.10588 12.7335 8.18088 12.7335 8.25988C12.7335 8.42489 12.6015 8.55639 12.4355 8.55639C12.2695 8.55639 12.141 8.42489 12.141 8.25988ZM15.1415 9.79893C14.949 9.87793 14.7565 9.94544 14.5715 9.95294C14.2845 9.96794 13.9715 9.85143 13.8015 9.70893C13.5375 9.48742 13.3485 9.36342 13.2695 8.97691C13.2355 8.8119 13.2545 8.55639 13.2845 8.40989C13.3525 8.09438 13.277 7.89187 13.0545 7.70787C12.8735 7.55786 12.643 7.51636 12.39 7.51636C12.2955 7.51636 12.209 7.47486 12.1445 7.44136C12.039 7.38886 11.9519 7.25735 12.035 7.09585C12.0615 7.04335 12.19 6.91584 12.22 6.89334C12.5635 6.69784 12.9595 6.76184 13.326 6.90834C13.6655 7.04735 13.9225 7.30236 14.292 7.66287C14.6695 8.09838 14.7375 8.21838 14.9525 8.54539C15.1225 8.8009 15.277 9.06341 15.3831 9.36392C15.4471 9.55142 15.3641 9.70493 15.1415 9.79893Z'

    function BellIcon() {
      return h(
        'svg',
        { viewBox: '0 0 24 24', width: 21, height: 21, fill: 'none', 'aria-hidden': 'true' },
        h('rect', {
          x: 3.4,
          y: 2.6,
          width: 17.2,
          height: 9,
          rx: 3,
          stroke: 'currentColor',
          strokeWidth: 1.3,
        }),
        h('path', {
          d: 'M7.1 11.6 L5.6 14.4 L11.2 11.6',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinejoin: 'round',
        }),
        h('g', { transform: 'translate(6.2,14.2) scale(0.5)', fill: 'currentColor' }, h('path', { d: FISH_PATH })),
      )
    }

    function MessageBox(props) {
      // Re-render when the locale registry changes: dictionaries can register after the first render,
      // and the first paint otherwise keeps showing the raw keys.
      React.useSyncExternalStore(
        React.useCallback((onChange) => {
          const locale = pluginCtx && pluginCtx.get('locale')
          if (!locale || typeof locale.subscribe !== 'function') return () => {}
          return locale.subscribe(onChange)
        }, []),
        React.useCallback(() => {
          const locale = pluginCtx && pluginCtx.get('locale')
          if (!locale || typeof locale.getSnapshot !== 'function') return 0
          const snapshot = locale.getSnapshot()
          return snapshot && typeof snapshot.revision === 'number' ? snapshot.revision : 0
        }, []),
        () => 0,
      )
      const t = getT()
      const sessions = readHook(props && props.useSessions, undefined)
      const status = readHook(props && props.useSessionStatus, undefined)
      const [open, setOpen] = React.useState(false)
      const [busy, setBusy] = React.useState(null)
      const backRef = React.useRef([])
      const [backCount, setBackCount] = React.useState(0)
      const [size, setSize] = React.useState(() => viewport())
      const [pos, setPos] = React.useState(() => readStoredPos())
      const items = buildItems(sessions, status, t)
      const count = items.length

      const posRef = React.useRef(pos)
      posRef.current = pos
      const sizeRef = React.useRef(size)
      sizeRef.current = size
      const dragRef = React.useRef(null)
      const suppressClickRef = React.useRef(false)
      const rootRef = React.useRef(null)

      React.useEffect(() => {
        const onResize = () => {
          const next = viewport()
          setSize(next)
          setPos((current) => clampPos(current, next))
        }
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
      }, [])

      React.useEffect(() => {
        if (!open) return undefined
        const onKey = (event) => {
          if (event.key === 'Escape') setOpen(false)
        }
        const onPointerDown = (event) => {
          const root = rootRef.current
          if (root && !root.contains(event.target)) setOpen(false)
        }
        window.addEventListener('keydown', onKey)
        document.addEventListener('pointerdown', onPointerDown, true)
        return () => {
          window.removeEventListener('keydown', onKey)
          document.removeEventListener('pointerdown', onPointerDown, true)
        }
      }, [open])

      const beginDrag = (event, allowClick) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return
        suppressClickRef.current = false
        dragRef.current = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          right: posRef.current.right,
          bottom: posRef.current.bottom,
          moved: false,
          allowClick,
        }
      }

      const moveDrag = (event) => {
        const drag = dragRef.current
        if (!drag || drag.id !== event.pointerId) return
        const dx = event.clientX - drag.x
        const dy = event.clientY - drag.y
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true
        if (!drag.moved) return
        setPos(clampPos({ right: drag.right - dx, bottom: drag.bottom - dy }, sizeRef.current))
      }

      const endDrag = (event) => {
        const drag = dragRef.current
        if (!drag || drag.id !== event.pointerId) return
        dragRef.current = null
        try {
          event.currentTarget.releasePointerCapture(event.pointerId)
        } catch (error) {
          // Capture may already be released.
        }
        if (!drag.moved) return
        if (drag.allowClick) {
          suppressClickRef.current = true
          window.setTimeout(() => {
            suppressClickRef.current = false
          }, 0)
        }
        storePos(posRef.current)
      }

      const bellPointerDown = (event) => {
        beginDrag(event, true)
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch (error) {
          // Pointer capture is a convenience.
        }
      }

      const headPointerDown = (event) => {
        const target = event.target
        if (target && target.closest && target.closest('button')) return
        event.preventDefault()
        beginDrag(event, false)
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch (error) {
          // Pointer capture is a convenience.
        }
      }

      const toggleOpen = () => {
        if (suppressClickRef.current) {
          suppressClickRef.current = false
          return
        }
        setOpen((value) => !value)
      }

      const openItem = (item) => {
        const current = activeSessionId()
        if (current && current !== item.sessionId) {
          backRef.current.push(current)
          if (backRef.current.length > 20) backRef.current.shift()
          setBackCount(backRef.current.length)
        }
        openConversation(item.sessionId)
        revealSession(item.sessionId)
        setOpen(false)
      }

      const goBack = () => {
        const previous = backRef.current.pop()
        setBackCount(backRef.current.length)
        if (!previous) return
        openConversation(previous)
        revealSession(previous)
      }

      const answer = async (item, outcome) => {
        const interaction = item.interaction
        if (!interaction || typeof interaction.answer !== 'function') return
        if (interaction.answerable === false) return
        setBusy(item.key)
        try {
          await interaction.answer(outcome)
        } catch (error) {
          // A withdrawn or replaced request simply disappears from the list.
        } finally {
          setBusy(null)
        }
      }

      const describeTool = (tool) => {
        const name = String(tool || '').toLowerCase()
        if (/bash|pwsh|shell|terminal|exec|command/.test(name)) return t('kindShell')
        if (/write|edit|str.replace|fs|file/.test(name)) return t('kindFile')
        if (/plugin|install|market/.test(name)) return t('kindPlugin')
        if (/web|fetch|search|http/.test(name)) return t('kindNet')
        if (/subagent|skill|task|workflow/.test(name)) return t('kindTask')
        if (/present|deliver/.test(name)) return t('kindPresent')
        return tool ? t('kindTool', { tool }) : t('kindUnknown')
      }

      const extractDetail = (text) => {
        if (!text) return ''
        const fenced = text.match(/```[^\n]*\n([\s\S]*?)```/)
        if (fenced) return fenced[1].trim().slice(0, 600)
        const tick = text.match(/`([^`]{4,})`/)
        if (tick) return tick[1].trim().slice(0, 600)
        const after = text.match(/(?:command|cmd|script)\s*[:：]\s*(.+)$/i)
        if (after) return after[1].trim().slice(0, 600)
        const pathMatch = text.match(/[A-Za-z]:\\[^\s"'`]+|(?:\/[\w.\-]+){2,}/)
        if (pathMatch) return pathMatch[0].trim().slice(0, 600)
        return ''
      }

      const approvalNote = (tool, raw) => {
        const trimmed = String(raw || '').replace(/`+/g, '').replace(/\s+/g, ' ').trim()
        if (/[\u4e00-\u9fff]/.test(trimmed)) return trimmed
        const name = String(tool || '').toLowerCase()
        if (/bash|pwsh|shell|terminal|exec|command/.test(name)) return t('noteShell')
        if (/write|edit|str.replace|fs|file/.test(name)) return t('noteFile')
        if (/plugin|install|market/.test(name)) return t('notePlugin')
        if (/web|fetch|search|http/.test(name)) return t('noteNet')
        if (/subagent|skill|task|workflow/.test(name)) return t('noteTask')
        return t('noteDefault')
      }

      const explainApproval = (item) => {
        const raw = typeof item.reason === 'string' ? item.reason : ''
        return {
          op: describeTool(item.toolName),
          detail: extractDetail(raw),
          note: approvalNote(item.toolName, raw),
        }
      }

      const metaOf = (item) => {
        if (item.kind === 'approval') {
          const reason = typeof item.reason === 'string' && item.reason !== '' ? item.reason : null
          return reason || t('approvalMeta', { tool: item.toolName || 'tool' })
        }
        if (item.kind === 'question') return t('questionMeta')
        return t('doneMeta')
      }

      const row = (item) => {
        const info = item.kind === 'approval' ? explainApproval(item) : null
        return h(
          'div',
          {
            key: item.key,
            className: 'dsh-mb-item',
            role: 'button',
            tabIndex: 0,
            onClick: () => openItem(item),
            onKeyDown: (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                openItem(item)
              }
            },
          },
          h('div', { className: 'dsh-mb-ico', 'data-kind': item.kind, 'aria-hidden': 'true' },
            item.kind === 'done' ? '✓' : '!'),
          h(
            'div',
            { className: 'dsh-mb-main' },
            h('div', { className: 'dsh-mb-name', title: item.title }, item.title),
            item.kind === 'approval'
              ? h('div', { className: 'dsh-mb-explain' }, [
                  h('div', { className: 'dsh-mb-line' }, [h('b', {}, t('opLabel')), info.op]),
                  info.detail
                    ? h('div', { className: 'dsh-mb-code', title: info.detail }, info.detail)
                    : null,
                  h('div', { className: 'dsh-mb-line' }, [h('b', {}, t('noteLabel')), info.note]),
                  h('div', { className: 'dsh-mb-hint' }, t('approvalHint')),
                ])
              : h('div', { className: 'dsh-mb-meta' }, metaOf(item)),
            item.kind === 'approval'
              ? h(
                  'div',
                  { className: 'dsh-mb-actions' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsh-mb-btn dsh-mb-btn-primary',
                      disabled: busy === item.key || item.interaction.answerable === false,
                      onClick: (event) => {
                        event.stopPropagation()
                        answer(item, 'allowed-once')
                      },
                    },
                    t('allow'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsh-mb-btn',
                      disabled: busy === item.key || item.interaction.answerable === false,
                      onClick: (event) => {
                        event.stopPropagation()
                        answer(item, 'rejected')
                      },
                    },
                    t('reject'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsh-mb-btn',
                      onClick: (event) => {
                        event.stopPropagation()
                        openItem(item)
                      },
                    },
                    t('open'),
                  ),
                )
              : h(
                  'div',
                  { className: 'dsh-mb-actions' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsh-mb-btn',
                      onClick: (event) => {
                        event.stopPropagation()
                        openItem(item)
                      },
                    },
                    t('open'),
                  ),
                ),
          ),
        )
      }

      const panelWidth = Math.max(240, Math.min(360, size.w - 32))
      const bellTop = size.h - pos.bottom - 44
      const panelRight = Math.max(
        12,
        Math.min(pos.right, Math.max(12, size.w - panelWidth - 12)),
      )
      const panelMaxHeight = Math.min(Math.round((size.h || 800) * 0.62), 540)
      const openUp = bellTop >= panelMaxHeight + 24
      const panelStyle = openUp
        ? { right: panelRight + 'px', bottom: Math.max(12, pos.bottom + 54) + 'px', width: panelWidth + 'px' }
        : {
            right: panelRight + 'px',
            top: Math.max(12, Math.min(bellTop + 54, Math.max(12, size.h - 180))) + 'px',
            width: panelWidth + 'px',
            maxHeight: Math.max(160, size.h - bellTop - 54 - 16) + 'px',
          }

      return h(
        'div',
        {
          ref: rootRef,
          className: 'dsh-mb-root',
          'data-message-box-root': '',
          style: { right: pos.right + 'px', bottom: pos.bottom + 'px' },
        },
        open
          ? h(
              'div',
              { className: 'dsh-mb-panel', role: 'dialog', 'aria-label': t('title'), style: panelStyle },
              h(
                'div',
                {
                  className: 'dsh-mb-head',
                  onPointerDown: headPointerDown,
                  onPointerMove: moveDrag,
                  onPointerUp: endDrag,
                  onPointerCancel: endDrag,
                },
                h('div', { className: 'dsh-mb-title' }, t('title')),
                count > 0 ? h('div', { className: 'dsh-mb-count' }, String(count)) : null,
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-mb-close',
                    'aria-label': t('close'),
                    onClick: () => setOpen(false),
                  },
                  '×',
                ),
              ),
              h(
                'div',
                { className: 'dsh-mb-list' },
                backCount > 0
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'dsh-mb-back',
                        title: t('back'),
                        onClick: goBack,
                      },
                      h('span', { 'aria-hidden': 'true' }, '←'),
                      h('span', {}, t('back')),
                    )
                  : null,
                count === 0 && backCount === 0
                  ? h(
                      'div',
                      { className: 'dsh-mb-empty' },
                      h('div', { className: 'dsh-mb-empty-title' }, t('empty')),
                      h('div', { className: 'dsh-mb-empty-hint' }, t('emptyHint')),
                    )
                  : items.map(row),
              ),
              count > 0 ? h('div', { className: 'dsh-mb-foot' }, t('footer')) : null,
            )
          : null,
        h(
          'button',
          {
            type: 'button',
            className: 'dsh-mb-bell',
            'aria-label': t('title'),
            'aria-expanded': open ? 'true' : 'false',
            title: t('title') + ' · ' + t('dragHint'),
            onClick: toggleOpen,
            onPointerDown: bellPointerDown,
            onPointerMove: moveDrag,
            onPointerUp: endDrag,
            onPointerCancel: endDrag,
          },
          h(BellIcon),
          count > 0 ? h('span', { className: 'dsh-mb-badge' }, count > 9 ? '9+' : String(count)) : null,
        ),
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        pluginCtx = ctx

        ctx.effect(() => ensureStyles(), 'message-box styles')

        ctx.effect(() => {
          const locale = ctx.get('locale')
          if (!locale || typeof locale.register !== 'function') return () => {}
          return locale.register(NS, { zh: DICT.zh, en: DICT.en })
        }, 'message-box dictionaries')

        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'message-box',
              order: 60,
              label: () => getT()('title'),
            },
            MessageBox,
          ),
        )
      },
    }
  },
})
