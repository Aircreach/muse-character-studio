// client/src/core/hooks/useDraft.ts — Persistent localStorage draft mirroring.

import { useCallback, useEffect, useRef, useState } from 'react'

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

  // Reload draft cleanly if scope/id changes without remounting component
  const keyRef = useRef(key)
  useEffect(() => {
    if (keyRef.current === key) return
    keyRef.current = key
    try {
      const raw = localStorage.getItem(key)
      setValue(raw ? (JSON.parse(raw) as T) : initial)
    } catch {
      setValue(initial)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* storage full / private mode */
    }
  }, [key, value])

  const clear = useCallback(() => {
    setValue(initial)
    try {
      localStorage.removeItem(key)
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { value, setValue, clear, key }
}
