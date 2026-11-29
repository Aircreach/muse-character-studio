// client/src/core/hooks/useDraft.ts — Debounced persistent localStorage draft mirroring.
// Avoids synchronous JSON.stringify + localStorage.setItem main-thread stalls on every keystroke,
// while flushing immediately on unmount, key change, pagehide, or beforeunload.

import { useCallback, useEffect, useRef, useState } from 'react'

const PERSIST_DEBOUNCE_MS = 280

export function useDraft<T>(scope: string, id: string, initial: T) {
  const key = `mcs-draft:${scope}:${id}`
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw) return JSON.parse(raw) as T
    } catch {
      /* corrupt draft: fall back to initial */
    }
    return initial
  })

  const latestRef = useRef<{ key: string; value: T; dirty: boolean }>({ key, value, dirty: false })
  const timerRef = useRef<number | null>(null)
  const keyRef = useRef(key)

  const flushNow = useCallback(() => {
    if (timerRef.current != null && typeof window !== 'undefined') {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (!latestRef.current.dirty) return
    latestRef.current.dirty = false
    try {
      localStorage.setItem(latestRef.current.key, JSON.stringify(latestRef.current.value))
    } catch {
      /* storage full / private mode */
    }
  }, [])

  // Reload draft cleanly if scope/id changes without remounting component
  useEffect(() => {
    if (keyRef.current === key) return
    flushNow()
    keyRef.current = key
    try {
      const raw = localStorage.getItem(key)
      const next = raw ? (JSON.parse(raw) as T) : initial
      latestRef.current = { key, value: next, dirty: false }
      setValue(next)
    } catch {
      latestRef.current = { key, value: initial, dirty: false }
      setValue(initial)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, flushNow])

  // Debounced persistence on value updates
  useEffect(() => {
    latestRef.current = { key, value, dirty: true }
    if (typeof window === 'undefined') return
    if (timerRef.current != null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      flushNow()
    }, PERSIST_DEBOUNCE_MS)
  }, [key, value, flushNow])

  // Guarantee zero draft loss on page unload / unmount
  useEffect(() => {
    if (typeof window === 'undefined') return
    window.addEventListener('pagehide', flushNow)
    window.addEventListener('beforeunload', flushNow)
    return () => {
      window.removeEventListener('pagehide', flushNow)
      window.removeEventListener('beforeunload', flushNow)
      flushNow()
    }
  }, [flushNow])

  const clear = useCallback(() => {
    if (timerRef.current != null && typeof window !== 'undefined') {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    latestRef.current = { key, value: initial, dirty: false }
    setValue(initial)
    try {
      localStorage.removeItem(key)
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { value, setValue, clear, flushNow, key }
}
