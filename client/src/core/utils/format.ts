// client/src/core/utils/format.ts — Shared display & error formatters.

export function formatTimecode(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00'
  const total = Math.floor(sec)
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function formatShortId(id: string, len = 6): string {
  return id.slice(-len).toUpperCase()
}

export function formatIndex(index: number): string {
  return String(index).padStart(2, '0')
}

export function getErrorMessage(error: unknown, fallback = '未知错误'): string {
  return error instanceof Error ? error.message : fallback
}
