// client/src/core/store/notices.store.ts — [Observer + Selector Pattern]
// Decouples ephemeral toast notifications & recent activity feed from component prop-drilling.
// Caches immutable snapshot slices for referentially stable React 19 useSyncExternalStore subscriptions.

import { useCallback, useSyncExternalStore } from 'react'

export interface NoticeItem {
  readonly id: number
  readonly text: string
}

interface NoticeState {
  readonly toast: string | null
  readonly toastEntry: NoticeItem | null
  readonly notices: readonly NoticeItem[]
}

const MAX_NOTICES = 8
const TOAST_DURATION_MS = 3200
const INITIAL_STATE: NoticeState = { toast: null, toastEntry: null, notices: [] }

const listeners = new Set<() => void>()
let state: NoticeState = INITIAL_STATE
let nextNoticeId = 0
let toastTimer: number | null = null

function emit() {
  for (const listener of listeners) listener()
}

export function pushNotice(text: string): void {
  nextNoticeId += 1
  const entry: NoticeItem = { id: nextNoticeId, text }
  state = {
    toast: text,
    toastEntry: entry,
    notices: [entry, ...state.notices].slice(0, MAX_NOTICES),
  }
  emit()

  if (typeof window !== 'undefined') {
    if (toastTimer != null) window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      toastTimer = null
      state = { ...state, toast: null, toastEntry: null }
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

const getToastSnapshot = () => state.toastEntry
const getNullSnapshot = () => null
const getNoticesSnapshot = () => state.notices
const getInitialNoticesSnapshot = () => INITIAL_STATE.notices
const getFullSnapshot = () => state
const getInitialFullSnapshot = () => INITIAL_STATE

export function useToast(): NoticeItem | null {
  return useSyncExternalStore(subscribe, getToastSnapshot, getNullSnapshot)
}

export function useNoticeList(): readonly NoticeItem[] {
  return useSyncExternalStore(subscribe, getNoticesSnapshot, getInitialNoticesSnapshot)
}

export function useNotices() {
  const snapshot = useSyncExternalStore(subscribe, getFullSnapshot, getInitialFullSnapshot)
  const push = useCallback((text: string) => pushNotice(text), [])
  return {
    toast: snapshot.toast,
    notices: snapshot.notices,
    push,
  }
}
