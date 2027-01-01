import { createHmac, randomBytes } from 'node:crypto'

const providers = new Map([
  ['native-claude', 'claude'],
  ['native-codex', 'codex'],
  ['native-agy', 'gemini'],
  ['native-grok', 'cursor'],
])
const status = {
  needs_input: ['等你确认', '请回到原会话处理'],
  working: ['运行中', '正在处理'],
  online: ['在线', '仅检测到进程，任务状态未知'],
  awaiting: ['等你指令', '本轮已结束，等待下一次活动'],
}
const count = (n) => Number.isSafeInteger(n) && n >= 0
const label = (n) => String(n).padStart(2, '0')

function counters(value) {
  if (!count(value?.input) || !count(value?.output)) return
  const { input, output, cached = 0, written = 0 } = value
  if (!count(cached) || !count(written) || cached + written > input ||
      !count(input + output)) return
  return { input, output, cached, written }
}

function combine(previous, next) {
  if (!previous) return next
  return counters({
    input: previous.input + next.input,
    output: previous.output + next.output,
    cached: previous.cached + next.cached,
    written: previous.written + next.written,
  })
}

function tokens(u) {
  if (!u) return { unavailable: true }
  return {
    input: u.input - u.cached - u.written,
    output: u.output,
    prompt: u.input,
    cacheRead: u.cached,
    cacheWrite: u.written,
    total: u.input + u.output,
    hit: u.input ? u.cached / u.input : 0,
  }
}

function summarize(sessions) {
  const projects = new Map()
  const totals = {
    sessions: sessions.length, live: 0, working: 0, waiting: 0, idle: 0,
    reported: 0, tokens: { prompt: 0, output: 0, cacheRead: 0 },
  }
  for (const s of sessions) {
    if (!projects.has(s.projectId)) projects.set(s.projectId, {
      id: s.projectId, name: s.projectName,
      stats: { live: 0, working: 0, waiting: 0, tokens: 0, reported: 0 },
    })
    const { stats } = projects.get(s.projectId)
    for (const group of [stats, totals]) {
      if (s.live) group.live++
      if (s.status === 'working') group.working++
      if (s.status === 'needs_input') group.waiting++
      if (!s.tokens.unavailable) group.reported++
    }
    if (s.status === 'awaiting') totals.idle++
    if (!s.tokens.unavailable) {
      stats.tokens += s.tokens.total
      for (const field of Object.keys(totals.tokens)) totals.tokens[field] += s.tokens[field]
    }
  }
  return { sessions, projects: [...projects.values()], totals }
}

// No history is loaded. Only short display numbers, never native IDs, reach the panel.
export function createMonitor() {
  const salt = randomBytes(32)
  const keyOf = (text) => createHmac('sha256', salt).update(text).digest('hex')
  const rows = new Map()
  const projects = new Map()
  const processes = new Map()
  let sequence = 0, projectNumber = 0, enabled = false, local = false

  function stop() {
    enabled = local = false
    projects.clear()
    rows.clear()
    processes.clear()
  }

  function prune(now) {
    const midnight = new Date(now).setHours(0, 0, 0, 0)
    for (const [key, row] of rows) {
      if (!row.live && row.lastEventAt < midnight) rows.delete(key)
    }
    const used = new Set([...rows.values()].map((row) => row.projectId))
    for (const [key, id] of projects) if (!used.has(id)) projects.delete(key)
  }

  function start({ provider, sessionId, pid, cwd } = {}) {
    const agent = providers.get(provider)
    if (!enabled || !agent || typeof sessionId !== 'string' ||
        !sessionId || sessionId.length > 256) return
    const now = Date.now()
    prune(now)
    const key = keyOf(agent + '\0' + sessionId)
    const project = keyOf(typeof cwd === 'string' ? cwd : '')
    if (!projects.has(project)) projects.set(project, ++projectNumber)
    const projectId = projects.get(project)
    const previous = rows.get(key)
    const number = previous?.number ?? ++sequence
    const row = {
      id: 'd' + number, number, provider: agent, source: 'DSH',
      projectId, projectName: '项目 ' + label(projectId), sessionName: '会话 ' + label(number),
      startedAt: now, lastEventAt: now, live: true, status: 'working', action: '正在连接',
      turns: (previous?.turns || 0) + 1, tools: 0, usage: previous?.usage,
      pid: Number.isSafeInteger(pid) && pid > 0 ? pid : null,
    }
    rows.set(key, row)
    return observe(key, row)
  }

  function observe(key, row) {
    let lastSize, capacity
    const current = () => enabled && rows.get(key) === row && row.live
    return {
      update(type, value) {
        if (!current()) return
        switch (type) {
          case 'thinking': row.action = '正在处理'; break
          case 'tool': row.tools++; row.action = '调用工具'; break
          case 'output': row.action = '正在回复'; break
          case 'waiting':
            row.status = value === true ? 'needs_input' : 'working'
            row.action = status[row.status][1]
            break
          case 'usage':
          case 'turnUsage': {
            const next = counters(value)
            if (next) row.usage = type === 'usage' ? next : combine(row.usage, next) || row.usage
            break
          }
          case 'context':
            if (count(value?.used) && count(value?.window) && value.window > 0) {
              lastSize = value.used
              capacity = value.window
            }
            break
          case 'lastSize': if (count(value)) lastSize = value; break
          case 'window': if (count(value) && value > 0) capacity = value; break
          default: return
        }
        if (capacity && count(lastSize)) row.context = {
          used: lastSize, window: capacity, pct: Math.min(100, 100 * lastSize / capacity),
        }
        row.lastEventAt = Date.now()
      },
      close() {
        if (!current()) return
        row.live = false
        row.status = 'awaiting'
        row.lastEventAt = Date.now()
        row.pid = null
      },
    }
  }

  function snapshot(scanned) {
    if (!enabled) return { enabled: false, local: false }
    const now = Date.now()
    prune(now)
    const sessions = []
    const attached = new Set()
    for (const row of rows.values()) {
      if (row.pid) attached.add(row.pid)
      if (row.hidden) continue
      const { id, projectId, projectName, provider, source, sessionName, live,
        startedAt, lastEventAt, tools, turns, context } = row
      sessions.push({
        id, projectId, projectName, provider, source, sessionName, live, startedAt,
        lastEventAt, tools, turns, context, tokens: tokens(row.usage),
        elapsedMs: (live ? now : lastEventAt) - startedAt, status: row.status,
        statusText: status[row.status][0],
        statusHint: live ? row.action : status[row.status][1],
      })
    }
    const seen = new Set()
    if (local && scanned) for (const { pid, parent, provider } of scanned) {
      if (attached.has(pid) || attached.has(parent) || parent === process.pid) continue
      seen.add(pid)
      if (processes.get(pid)?.provider !== provider) {
        const number = ++sequence
        processes.set(pid, {
          id: 'p' + number, source: 'CLI', provider, projectId: 'local',
          projectName: '本机 CLI', sessionName: '进程 ' + label(number),
          status: 'online', statusText: status.online[0], statusHint: status.online[1],
          startedAt: now, live: true, tokens: { unavailable: true },
        })
      }
      const item = processes.get(pid)
      sessions.push({ ...item, elapsedMs: now - item.startedAt })
    }
    for (const pid of processes.keys()) if (!seen.has(pid)) processes.delete(pid)
    const rank = ['needs_input', 'working', 'online', 'awaiting']
    sessions.sort((a, b) => rank.indexOf(a.status) - rank.indexOf(b.status) ||
      (b.lastEventAt || b.startedAt) - (a.lastEventAt || a.startedAt))
    return { enabled, local, scanUnavailable: local && !scanned, ...summarize(sessions) }
  }

  return {
    start, stop, snapshot,
    enable() { enabled = true },
    get local() { return local },
    setLocal(on) { local = enabled && on === true; if (!local) processes.clear() },
    hide(id) {
      for (const row of rows.values()) if (row.id === id && !row.live) row.hidden = true
    },
  }
}
