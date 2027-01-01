import { createMonitor } from './monitor.js'
import { listProcesses } from './processes.js'

export const name = 'dsh-agent-ops'
const live = Symbol.for('dsh.agent-ops.live.v1')

export function apply(ctx) {
  ctx.inject(['webServer'], (host) => host.effect(() => {
    const monitor = createMonitor()
    let running = true
    let scan
    function send(res, code, body) {
      res.writeHead(code, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      res.end(JSON.stringify(body))
    }
    const unregister = host.webServer.register({
      kind: 'exact',
      path: '/coding-monitor/dashboard',
      async handler(req, res, peer) {
        if (!running || peer?.principal?.kind !== 'owner') return send(res, 403, {})
        if (req.method !== 'POST' || req.headers['x-coding-monitor'] !== '1' ||
            (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) {
          return send(res, 403, {})
        }
        const query = new URLSearchParams(req.url.split('?')[1] || '')
        switch (query.get('action')) {
          case 'start': monitor.enable(); break
          case 'stop': monitor.stop(); scan = undefined; break
          case 'local-on': monitor.setLocal(true); break
          case 'local-off': monitor.setLocal(false); scan = undefined; break
          case 'hide': {
            const id = query.get('id') || ''
            if (!/^d\d{1,12}$/.test(id)) return send(res, 400, {})
            monitor.hide(id)
            break
          }
          case 'snapshot': break
          default: return send(res, 400, {})
        }
        try {
          let rows
          if (monitor.local) {
            const pending = scan ??= listProcesses()
            try { rows = await pending } finally { if (scan === pending) scan = undefined }
          }
          if (!running) return send(res, 410, {})
          send(res, 200, monitor.snapshot(rows))
        } catch {
          send(res, 503, {})
        }
      },
    })
    const previous = globalThis[live]
    globalThis[live] = monitor.start
    return () => {
      running = false
      monitor.stop()
      if (globalThis[live] === monitor.start) {
        if (previous === undefined) delete globalThis[live]
        else globalThis[live] = previous
      }
      if (typeof unregister === 'function') unregister()
    }
  }))
}
