window.__ModuleLoader__.load({
  id: 'dsh-remote-assist',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    const NS = 'remote-assist'
    const DICT = {
      en: {
        nav: 'Remote Assist',
        title: 'Remote Assist',
        subtitle: 'Share this DSH on the LAN, or take control of another one from here.',
        'tab.connect': 'Connect',
        'tab.share': 'Share',
        'common.copy': 'Copy',
        'common.copied': 'Copied',
        'common.loading': 'Loading…',
        'common.retry': 'Retry',
        'common.cancel': 'Cancel',
        'share.title': 'Share this device',
        'share.subtitle': 'The other DSH connects to this address with the access code.',
        'share.active': 'Sharing is on',
        'share.inactive': 'Sharing is off',
        'share.start': 'Start sharing',
        'share.stop': 'Stop sharing',
        'share.rotate': 'New access code',
        'share.address': 'LAN address',
        'share.code': 'Access code',
        'share.started': 'Sharing started.',
        'share.stopped': 'Sharing stopped.',
        'share.rotated': 'A new access code was generated. Connections already open elsewhere may need to reconnect.',
        'share.warn': 'Anyone who has this address and access code can open and operate this DSH. Use it only on a trusted LAN, and stop sharing when you are done.',
        'share.firewall': 'If the other computer cannot reach this address, allow the port in the Windows firewall or the host firewall.',
        'share.noLan': 'No LAN address was found. Connect this computer to the same network as the other DSH first.',
        'share.host': 'This device',
        'connect.title': 'Connect to another DSH',
        'connect.subtitle': 'Enter the address and access code shown in the other DSH’s Remote Assist panel.',
        'connect.address': 'Remote address',
        'connect.addressPlaceholder': '192.168.1.20:45871',
        'connect.code': 'Access code',
        'connect.codePlaceholder': 'Paste the access code',
        'connect.name': 'Name (optional)',
        'connect.namePlaceholder': 'Office PC',
        'connect.add': 'Connect',
        'connect.connecting': 'Connecting…',
        'connect.required': 'Enter both the remote address and the access code.',
        'connect.empty': 'No remote connections yet.',
        'connect.emptyHint': 'Add the other DSH above to open its full interface here.',
        'connect.open': 'Open in new tab',
        'connect.reload': 'Reload',
        'connect.back': 'All connections',
        'connect.remove': 'Disconnect',
        'connect.connected': 'Connected',
        'connect.failed': 'Connection failed',
        'connect.viewerMissing': 'The viewer proxy is not ready. Restart the DSH Web UI and try again.',
        'copy.failed': 'Could not copy. Select the text and copy it manually.',
        'error.title': 'Remote Assist could not load',
      },
      zh: {
        nav: '远程协助',
        title: '远程协助',
        subtitle: '把本机 DSH 共享到局域网，或从这里直接操作另一台 DSH。',
        'tab.connect': '连接',
        'tab.share': '共享',
        'common.copy': '复制',
        'common.copied': '已复制',
        'common.loading': '加载中…',
        'common.retry': '重试',
        'common.cancel': '取消',
        'share.title': '共享本机',
        'share.subtitle': '另一台 DSH 使用下面的地址和访问码连接到这里。',
        'share.active': '共享已开启',
        'share.inactive': '共享未开启',
        'share.start': '开启共享',
        'share.stop': '停止共享',
        'share.rotate': '更换访问码',
        'share.address': '局域网地址',
        'share.code': '访问码',
        'share.started': '共享已开启。',
        'share.stopped': '共享已停止。',
        'share.rotated': '已生成新的访问码。其他设备上已经打开的连接可能需要重新连接。',
        'share.warn': '任何拿到这个地址和访问码的人都可以打开并操作本机 DSH。请只在可信的局域网中使用，用完及时停止共享。',
        'share.firewall': '如果另一台电脑连不上，请在 Windows 防火墙或主机防火墙中放行这个端口。',
        'share.noLan': '没有找到局域网地址。请先把这台电脑接入与另一台 DSH 相同的网络。',
        'share.host': '本机',
        'connect.title': '连接另一台 DSH',
        'connect.subtitle': '输入另一台 DSH“远程协助”面板中显示的地址和访问码。',
        'connect.address': '远程地址',
        'connect.addressPlaceholder': '192.168.1.20:45871',
        'connect.code': '访问码',
        'connect.codePlaceholder': '粘贴访问码',
        'connect.name': '名称（可选）',
        'connect.namePlaceholder': '办公室电脑',
        'connect.add': '连接',
        'connect.connecting': '连接中…',
        'connect.required': '请填写远程地址和访问码。',
        'connect.empty': '还没有远程连接。',
        'connect.emptyHint': '在上方添加另一台 DSH，就能在这里打开它的完整界面。',
        'connect.open': '在新标签页打开',
        'connect.reload': '刷新',
        'connect.back': '全部连接',
        'connect.remove': '断开',
        'connect.connected': '已连接',
        'connect.failed': '连接失败',
        'connect.viewerMissing': '查看器代理尚未就绪。请重启 DSH Web UI 后再试。',
        'copy.failed': '复制失败，请手动选择文本复制。',
        'error.title': '远程协助加载失败',
      },
    }

    const CSS = `
.dsra-root {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 1.5;
}
.dsra-head {
  padding: 18px 22px 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  flex: none;
}
.dsra-head h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 650;
  letter-spacing: -0.01em;
}
.dsra-head p {
  margin: 4px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12.5px;
}
.dsra-tabs {
  display: flex;
  gap: 4px;
  padding: 8px 22px 0;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  flex: none;
}
.dsra-tab {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  border-radius: 8px 8px 0 0;
  padding: 8px 14px 9px;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  border-bottom: 2px solid transparent;
}
.dsra-tab:hover { color: var(--dsw-alias-label-primary); }
.dsra-tab.active {
  color: var(--dsw-alias-label-primary);
  border-bottom-color: var(--dsw-alias-brand-primary);
  font-weight: 600;
}
.dsra-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 18px 22px 26px;
}
.dsra-body.viewing {
  padding: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.dsra-card {
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 14px;
}
.dsra-card-head {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  justify-content: space-between;
}
.dsra-card-head h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 650;
}
.dsra-card-head p {
  margin: 3px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12.5px;
}
.dsra-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  padding: 3px 9px;
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary);
}
.dsra-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--dsw-alias-state-idle-primary);
  flex: none;
}
.dsra-dot.on { background: var(--dsw-alias-state-success-primary); }
.dsra-field { margin-top: 12px; }
.dsra-label {
  display: block;
  margin-bottom: 5px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
.dsra-input {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  border-radius: 8px;
  padding: 9px 10px;
  font: inherit;
  font-size: 13px;
  outline: none;
}
.dsra-input:focus { border-color: var(--dsw-alias-brand-primary); }
.dsra-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 14px;
}
.dsra-btn {
  appearance: none;
  border: 1px solid var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  border-radius: 8px;
  padding: 7px 13px;
  font: inherit;
  font-size: 12.5px;
  font-weight: 650;
  cursor: pointer;
  white-space: nowrap;
}
.dsra-btn:hover { background: var(--dsw-alias-bg-layer-1); }
.dsra-btn:disabled { opacity: .55; cursor: default; }
.dsra-btn.secondary {
  background: transparent;
  color: var(--dsw-alias-label-primary);
  border-color: var(--dsw-alias-border-l2);
  font-weight: 500;
}
.dsra-btn.secondary:hover { background: var(--dsw-alias-bg-layer-2); }
.dsra-btn.danger {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-state-error-primary);
  border-color: var(--dsw-alias-border-l2);
  font-weight: 500;
}
.dsra-btn.danger:hover { background: var(--dsw-alias-bg-layer-1); }
.dsra-copy {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-top: 8px;
}
.dsra-code {
  flex: 1;
  min-width: 0;
  overflow: auto;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  padding: 7px 9px;
}
.dsra-copy .dsra-btn { padding: 6px 10px; font-size: 12px; }
.dsra-hint {
  margin: 10px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.55;
}
.dsra-warn {
  border: 1px solid var(--dsw-alias-state-warn-primary);
  border-radius: 10px;
  padding: 10px 12px;
  margin: 0 0 14px;
  color: var(--dsw-alias-label-primary);
  font-size: 12.5px;
  line-height: 1.55;
}
.dsra-error {
  border: 1px solid var(--dsw-alias-state-error-primary);
  border-radius: 10px;
  padding: 10px 12px;
  margin: 0 0 14px;
  color: var(--dsw-alias-state-error-primary);
  font-size: 12.5px;
  line-height: 1.55;
  white-space: pre-wrap;
}
.dsra-ok {
  border: 1px solid var(--dsw-alias-state-success-primary);
  border-radius: 10px;
  padding: 10px 12px;
  margin: 0 0 14px;
  color: var(--dsw-alias-label-primary);
  font-size: 12.5px;
  line-height: 1.55;
}
.dsra-list { display: flex; flex-direction: column; gap: 8px; }
.dsra-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  box-sizing: border-box;
  text-align: left;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  border-radius: 10px;
  padding: 11px 12px;
  font: inherit;
  cursor: pointer;
}
.dsra-row:hover { border-color: var(--dsw-alias-border-l2); }
.dsra-row-main { min-width: 0; }
.dsra-row-title {
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsra-row-sub {
  margin-top: 2px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsra-empty {
  border: 1px dashed var(--dsw-alias-border-l2);
  border-radius: 12px;
  padding: 22px 16px;
  text-align: center;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}
.dsra-empty strong {
  display: block;
  color: var(--dsw-alias-label-primary);
  font-size: 13.5px;
  margin-bottom: 3px;
}
.dsra-viewer {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.dsra-viewerbar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  background: var(--dsw-alias-bg-layer-1);
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.dsra-viewer-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 12.5px;
  font-weight: 600;
}
.dsra-viewer-title .dsra-muted {
  color: var(--dsw-alias-label-secondary);
  font-weight: 400;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsra-viewer-actions { display: flex; gap: 6px; flex: none; }
.dsra-viewer-actions .dsra-btn { padding: 5px 9px; font-size: 12px; }
.dsra-frame {
  flex: 1;
  min-height: 0;
  width: 100%;
  border: 0;
  background: #fff;
}
.dsra-loading {
  padding: 28px 16px;
  text-align: center;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}
.dsra-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
`

    async function callApi(path, init = {}) {
      const response = await fetch(`/remote-assist/api${path}`, {
        credentials: 'same-origin',
        ...init,
        headers: {
          'content-type': 'application/json',
          ...(init.headers || {}),
        },
      })
      let data = null
      try {
        data = await response.json()
      } catch {
        // keep data null; the status text below is more useful
      }
      if (!response.ok) {
        throw new Error((data && data.message) || `HTTP ${response.status}`)
      }
      return data
    }

    async function copyText(text) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text)
          return true
        }
      } catch {
        // fall through
      }
      return false
    }

    function NavIcon({ size = 20, active = false }) {
      const color = active ? 'var(--dsw-alias-brand-primary)' : 'currentColor'
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: color,
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('rect', { x: 2.8, y: 3.8, width: 12.4, height: 9.4, rx: 2 }),
        h('path', { d: 'M6.8 17.2h5.2M9.4 13.2v4' }),
        h('rect', { x: 12.4, y: 10.6, width: 8.8, height: 7.8, rx: 2 }),
        h('path', { d: 'M15.4 14.5h3.2M15.4 16.9h2' }),
      )
    }

    function Panel({ t }) {
      const [tab, setTab] = useState('connect')
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [selectedId, setSelectedId] = useState(null)
      const [reloadKey, setReloadKey] = useState(0)
      const [form, setForm] = useState({ address: '', key: '', name: '' })
      const [busy, setBusy] = useState('')
      const [notice, setNotice] = useState(null)
      const [copied, setCopied] = useState('')
      const timer = useRef(null)

      const refresh = useCallback(async (quiet = false) => {
        if (!quiet) setLoading(true)
        try {
          const next = await callApi('/status')
          setData(next)
          setError('')
          setLoading(false)
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : String(cause))
          setLoading(false)
        }
      }, [])

      useEffect(() => {
        refresh()
        const interval = setInterval(() => refresh(true), 5000)
        return () => clearInterval(interval)
      }, [refresh])

      useEffect(() => {
        return () => {
          if (timer.current) clearTimeout(timer.current)
        }
      }, [])

      useEffect(() => {
        if (data && selectedId && !data.connections.some((connection) => connection.id === selectedId)) {
          setSelectedId(null)
        }
      }, [data, selectedId])

      const selected = useMemo(
        () => (data ? data.connections.find((connection) => connection.id === selectedId) || null : null),
        [data, selectedId],
      )
      const share = data?.share

      const flash = useCallback((kind, text) => {
        setNotice({ kind, text })
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => setNotice(null), 5000)
      }, [])

      const doCopy = useCallback(async (key, text) => {
        const ok = await copyText(text)
        if (!ok) {
          flash('error', t('copy.failed'))
          return
        }
        setCopied(key)
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => setCopied(''), 1600)
      }, [flash, t])

      const startShare = useCallback(async () => {
        setBusy('share-start')
        setNotice(null)
        try {
          const next = await callApi('/share/start', { method: 'POST' })
          setData(next)
          flash('ok', t('share.started'))
        } catch (cause) {
          flash('error', cause instanceof Error ? cause.message : String(cause))
        } finally {
          setBusy('')
        }
      }, [flash, t])

      const stopShare = useCallback(async () => {
        setBusy('share-stop')
        setNotice(null)
        try {
          const next = await callApi('/share/stop', { method: 'POST' })
          setData(next)
          flash('ok', t('share.stopped'))
        } catch (cause) {
          flash('error', cause instanceof Error ? cause.message : String(cause))
        } finally {
          setBusy('')
        }
      }, [flash, t])

      const rotateShare = useCallback(async () => {
        setBusy('share-rotate')
        setNotice(null)
        try {
          const next = await callApi('/share/rotate', { method: 'POST' })
          setData(next)
          flash('ok', t('share.rotated'))
        } catch (cause) {
          flash('error', cause instanceof Error ? cause.message : String(cause))
        } finally {
          setBusy('')
        }
      }, [flash, t])

      const connect = useCallback(async () => {
        if (!form.address.trim() || !form.key.trim()) {
          flash('error', t('connect.required'))
          return
        }
        setBusy('connect')
        setNotice(null)
        try {
          const result = await callApi('/connections', {
            method: 'POST',
            body: JSON.stringify(form),
          })
          setData(result.status)
          setSelectedId(result.connection.id)
          setForm({ address: '', key: '', name: '' })
          setReloadKey((value) => value + 1)
          setTab('connect')
        } catch (cause) {
          flash('error', cause instanceof Error ? cause.message : String(cause))
        } finally {
          setBusy('')
        }
      }, [flash, form, t])

      const disconnect = useCallback(async (id) => {
        setBusy(`remove-${id}`)
        setNotice(null)
        try {
          const next = await callApi(`/connections/${encodeURIComponent(id)}`, { method: 'DELETE' })
          setData(next)
          if (selectedId === id) setSelectedId(null)
        } catch (cause) {
          flash('error', cause instanceof Error ? cause.message : String(cause))
        } finally {
          setBusy('')
        }
      }, [flash, selectedId, t])

      const onSubmit = (event) => {
        event.preventDefault()
        connect()
      }

      const renderNotice = () => {
        if (!notice) return null
        return h('div', { className: notice.kind === 'error' ? 'dsra-error' : 'dsra-ok' }, notice.text)
      }

      if (loading && !data) {
        return h(
          'div',
          { className: 'dsra-root' },
          h('style', null, CSS),
          h('div', { className: 'dsra-head' }, h('h1', null, t('title')), h('p', null, t('subtitle'))),
          h('div', { className: 'dsra-loading' }, t('common.loading')),
        )
      }

      if (!data) {
        return h(
          'div',
          { className: 'dsra-root' },
          h('style', null, CSS),
          h('div', { className: 'dsra-head' }, h('h1', null, t('title')), h('p', null, t('subtitle'))),
          h(
            'div',
            { className: 'dsra-body' },
            h('div', { className: 'dsra-error' }, `${t('error.title')}: ${error}`),
            h('div', { className: 'dsra-actions' }, h('button', { type: 'button', className: 'dsra-btn', onClick: () => refresh() }, t('common.retry'))),
          ),
        )
      }

      const renderShare = () => {
        const active = Boolean(share && share.active)
        return h(
          'div',
          null,
          h(
            'div',
            { className: 'dsra-card' },
            h(
              'div',
              { className: 'dsra-card-head' },
              h(
                'div',
                null,
                h('h3', null, t('share.title')),
                h('p', null, t('share.subtitle')),
              ),
              h(
                'span',
                { className: 'dsra-pill' },
                h('span', { className: `dsra-dot${active ? ' on' : ''}` }),
                active ? t('share.active') : t('share.inactive'),
              ),
            ),
            active
              ? h(
                  'div',
                  null,
                  h('div', { className: 'dsra-field' }, h('span', { className: 'dsra-label' }, t('share.address'))),
                  ...(share.urls || []).map((url, index) =>
                    h(
                      'div',
                      { className: 'dsra-copy', key: `url-${index}` },
                      h('code', { className: 'dsra-code' }, url),
                      h(
                        'button',
                        { type: 'button', className: 'dsra-btn secondary', onClick: () => doCopy(`url-${index}`, url) },
                        copied === `url-${index}` ? t('common.copied') : t('common.copy'),
                      ),
                    ),
                  ),
                  h('div', { className: 'dsra-field' }, h('span', { className: 'dsra-label' }, t('share.code'))),
                  h(
                    'div',
                    { className: 'dsra-copy' },
                    h('code', { className: 'dsra-code' }, share.key),
                    h(
                      'button',
                      { type: 'button', className: 'dsra-btn secondary', onClick: () => doCopy('key', share.key) },
                      copied === 'key' ? t('common.copied') : t('common.copy'),
                    ),
                  ),
                  h(
                    'div',
                    { className: 'dsra-actions' },
                    h(
                      'button',
                      { type: 'button', className: 'dsra-btn danger', disabled: busy === 'share-stop', onClick: stopShare },
                      t('share.stop'),
                    ),
                    h(
                      'button',
                      { type: 'button', className: 'dsra-btn secondary', disabled: busy === 'share-rotate', onClick: rotateShare },
                      t('share.rotate'),
                    ),
                  ),
                )
              : h(
                  'div',
                  null,
                  h('p', { className: 'dsra-hint' }, t('share.firewall')),
                  h(
                    'div',
                    { className: 'dsra-actions' },
                    h(
                      'button',
                      { type: 'button', className: 'dsra-btn', disabled: busy === 'share-start', onClick: startShare },
                      busy === 'share-start' ? t('common.loading') : t('share.start'),
                    ),
                  ),
                ),
          ),
          h('div', { className: 'dsra-warn' }, t('share.warn')),
          active ? h('p', { className: 'dsra-hint' }, t('share.firewall')) : null,
        )
      }

      const renderViewer = () =>
        h(
          'div',
          { className: 'dsra-viewer' },
          h(
            'div',
            { className: 'dsra-viewerbar' },
            h(
              'div',
              { className: 'dsra-viewer-title' },
              h('span', { className: 'dsra-dot on' }),
              h('span', null, selected.name),
              h('span', { className: 'dsra-muted' }, selected.address),
            ),
            h(
              'div',
              { className: 'dsra-viewer-actions' },
              h(
                'button',
                { type: 'button', className: 'dsra-btn secondary', onClick: () => setReloadKey((value) => value + 1) },
                t('connect.reload'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsra-btn secondary',
                  onClick: () => selected.viewerUrl && window.open(selected.viewerUrl, '_blank', 'noopener,noreferrer'),
                },
                t('connect.open'),
              ),
              h(
                'button',
                { type: 'button', className: 'dsra-btn secondary', onClick: () => setSelectedId(null) },
                t('connect.back'),
              ),
            ),
          ),
          selected.viewerUrl
            ? h('iframe', {
                key: `${selected.id}:${reloadKey}`,
                className: 'dsra-frame',
                src: selected.viewerUrl,
                title: selected.name,
                allow: 'clipboard-read; clipboard-write; fullscreen',
              })
            : h('div', { className: 'dsra-empty' }, t('connect.viewerMissing')),
        )

      const renderConnect = () => {
        if (selected) return renderViewer()
        return h(
          'div',
          null,
          h(
            'div',
            { className: 'dsra-card' },
            h(
              'div',
              { className: 'dsra-card-head' },
              h('div', null, h('h3', null, t('connect.title')), h('p', null, t('connect.subtitle'))),
            ),
            h(
              'form',
              { onSubmit },
              h(
                'div',
                { className: 'dsra-field' },
                h('label', { className: 'dsra-label', htmlFor: 'dsra-address' }, t('connect.address')),
                h('input', {
                  id: 'dsra-address',
                  className: 'dsra-input',
                  value: form.address,
                  placeholder: t('connect.addressPlaceholder'),
                  autoComplete: 'off',
                  spellCheck: false,
                  onChange: (event) => setForm((current) => ({ ...current, address: event.target.value })),
                }),
              ),
              h(
                'div',
                { className: 'dsra-field' },
                h('label', { className: 'dsra-label', htmlFor: 'dsra-key' }, t('connect.code')),
                h('input', {
                  id: 'dsra-key',
                  className: 'dsra-input',
                  value: form.key,
                  placeholder: t('connect.codePlaceholder'),
                  autoComplete: 'off',
                  spellCheck: false,
                  onChange: (event) => setForm((current) => ({ ...current, key: event.target.value })),
                }),
              ),
              h(
                'div',
                { className: 'dsra-field' },
                h('label', { className: 'dsra-label', htmlFor: 'dsra-name' }, t('connect.name')),
                h('input', {
                  id: 'dsra-name',
                  className: 'dsra-input',
                  value: form.name,
                  placeholder: t('connect.namePlaceholder'),
                  autoComplete: 'off',
                  onChange: (event) => setForm((current) => ({ ...current, name: event.target.value })),
                }),
              ),
              h(
                'div',
                { className: 'dsra-actions' },
                h(
                  'button',
                  { type: 'submit', className: 'dsra-btn', disabled: busy === 'connect' },
                  busy === 'connect' ? t('connect.connecting') : t('connect.add'),
                ),
              ),
            ),
          ),
          h(
            'div',
            { className: 'dsra-card' },
            data.connections.length === 0
              ? h('div', { className: 'dsra-empty' }, h('strong', null, t('connect.empty')), t('connect.emptyHint'))
              : h(
                  'div',
                  { className: 'dsra-list' },
                  ...data.connections.map((connection) =>
                    h(
                      'div',
                      { className: 'dsra-row', key: connection.id, role: 'button', tabIndex: 0, onClick: () => setSelectedId(connection.id), onKeyDown: (event) => { if (event.key === 'Enter' || event.key === ' ') setSelectedId(connection.id) } },
                      h(
                        'div',
                        { className: 'dsra-row-main' },
                        h('div', { className: 'dsra-row-title' }, connection.name),
                        h('div', { className: 'dsra-row-sub' }, `${connection.address}  ·  ${connection.remoteHost}`),
                      ),
                      h(
                        'div',
                        { className: 'dsra-actions', style: { marginTop: 0 } },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dsra-btn danger',
                            disabled: busy === `remove-${connection.id}`,
                            onClick: (event) => {
                              event.stopPropagation()
                              disconnect(connection.id)
                            },
                          },
                          t('connect.remove'),
                        ),
                      ),
                    ),
                  ),
                ),
          ),
        )
      }

      return h(
        'div',
        { className: 'dsra-root' },
        h('style', null, CSS),
        h('div', { className: 'dsra-head' }, h('h1', null, t('title')), h('p', null, t('subtitle'))),
        h(
          'div',
          { className: 'dsra-tabs' },
          h(
            'button',
            { type: 'button', className: `dsra-tab${tab === 'connect' ? ' active' : ''}`, onClick: () => setTab('connect') },
            t('tab.connect'),
          ),
          h(
            'button',
            { type: 'button', className: `dsra-tab${tab === 'share' ? ' active' : ''}`, onClick: () => setTab('share') },
            t('tab.share'),
          ),
        ),
        h(
          'div',
          { className: `dsra-body${tab === 'connect' && selected ? ' viewing' : ''}` },
          renderNotice(),
          error ? h('div', { className: 'dsra-error' }, `${t('error.title')}: ${error}`) : null,
          tab === 'share' ? renderShare() : renderConnect(),
        ),
      )
    }

    return {
      inject: ['slots', 'locale', 'layout'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICT), 'remote-assist: locale')
        const t = ctx.locale.bind(NS)

        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            {
              name: 'sidebar.panellist',
              id: 'remote-assist',
              order: 20,
              label: () => t('nav'),
            },
            NavIcon,
          ),
        )

        ctx.slots.inject('main', () =>
          ctx.slots.register(
            {
              name: 'main',
              key: 'remote-assist',
            },
            (props) => h(Panel, { ...props, t }),
          ),
        )
      },
    }
  },
})
