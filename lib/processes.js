import { execFile } from 'node:child_process'

const executables = new Map([
  ['claude', 'claude'],
  ['codex', 'codex'],
  ['grok', 'cursor'],
  ['cursor-agent', 'cursor'],
  ['gemini', 'gemini'],
  ['agy', 'gemini'],
])

// Only the current user's interactive processes. Never request command lines.
export function interactiveProcesses(text) {
  const matches = new Map()
  for (const line of text.split('\n')) {
    const fields = line.match(/^\s*(\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s*$/)
    if (!fields || /^[-?]/.test(fields[3])) continue
    const provider = executables.get(fields[4])
    if (provider) {
      matches.set(Number(fields[1]), { parent: Number(fields[2]), provider })
    }
  }
  const rows = []
  for (const [pid, { parent, provider }] of matches) {
    if (matches.get(parent)?.provider === provider) continue
    rows.push({ pid, parent, provider })
  }
  return rows
}

export function listProcesses() {
  if (process.platform !== 'darwin' || !process.getuid) return Promise.resolve(null)
  const args = ['-U', String(process.getuid()), '-o', 'pid=,ppid=,tty=,ucomm=']
  return new Promise((resolve) => {
    execFile('/bin/ps', args, {
      encoding: 'utf8',
      timeout: 1500,
      maxBuffer: 1024 * 1024,
      env: { LC_ALL: 'C' },
      shell: false,
    }, (error, output) => {
      resolve(error ? null : interactiveProcesses(output))
    })
  })
}
