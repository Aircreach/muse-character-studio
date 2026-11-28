// client/src/core/store/notices.store.ts — [Observer Pattern]
// Decouples ephemeral toast notifications & recent activity feed from component prop-drilling.

import { useCallback, useSyncExternalStore } from 'react'

export interface NoticeItem {
  readonly id: number
  readonly text: string
}

interface NoticeState {
  readonly toast: string | null
  readonly notices: readonly NoticeItem[]
}

const MAX_NOTICES = 8
const TOAST_DURATION_MS = 3200
const INITIAL_STATE: NoticeState = { toast: null, notices: [] }

const listeners = new Set<() => void>()
let state: NoticeState = INITIAL_STATE
let nextNoticeId = 0
let toastTimer: number | null = null

function emit() {
  for (const listener of listeners) listener()
}

export function pushNotice(text: string): void {
  nextNoticeId += 1
  state = {
    toast: text,
    notices: [{ id: nextNoticeId, text }, ...state.notices].slice(0, MAX_NOTICES),
  }
  emit()

  if (typeof window !== 'undefined') {
    if (toastTimer != null) window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      toastTimer = null
      state = { ...state, toast: null }
      emit()
    }, TOAST_DURATION_MS)
  }
}

export function clearNotices(): void {
  if (toastTimer != null && typeof window !== 'undefined') {
    window.clearTimeout(toastTimer)
    toastTimer = null
  }
  state = INITIAL_STATE
  emit()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useNotices() {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => INITIAL_STATE)
  const push = useCallback((text: string) => pushNotice(text), [])
  return {
    toast: snapshot.toast,
    notices: snapshot.notices,
    push,
  }
}
