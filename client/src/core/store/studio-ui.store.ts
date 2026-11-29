// client/src/core/store/studio-ui.store.ts — [Observer + Selector Pattern]
// Isolates navigation and overlay UI state so toggling modals/drawers/popovers
// only re-renders their dedicated leaf hosts instead of the entire App/Shell tree.

import { useSyncExternalStore } from 'react'
import type { View } from '../../../../shared'

export interface StudioUiState {
  readonly view: View
  readonly transitionSeq: number
  readonly createOpen: boolean
  readonly prefsOpen: boolean
  readonly commandOpen: boolean
  readonly noticesOpen: boolean
}

const INITIAL_STATE: StudioUiState = {
  view: { kind: 'home' },
  transitionSeq: 0,
  createOpen: false,
  prefsOpen: false,
  commandOpen: false,
  noticesOpen: false,
}

let state: StudioUiState = INITIAL_STATE
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getViewKey(view: View): string {
  return view.kind === 'workspace' ? `workspace:${view.id}` : view.kind
}

function setState(updater: (prev: StudioUiState) => StudioUiState): void {
  const next = updater(state)
  if (next === state) return
  state = next
  emit()
}

export const studioUiActions = {
  navigate(nextView: View): void {
    setState((prev) => {
      const sameView = getViewKey(prev.view) === getViewKey(nextView)
      if (sameView && !prev.commandOpen && !prev.noticesOpen) return prev
      return {
        ...prev,
        view: nextView,
        transitionSeq: sameView ? prev.transitionSeq : prev.transitionSeq + 1,
        commandOpen: false,
        noticesOpen: false,
      }
    })
  },
  setCreateOpen(open: boolean): void {
    setState((prev) => (prev.createOpen === open ? prev : { ...prev, createOpen: open }))
  },
  setPrefsOpen(open: boolean): void {
    setState((prev) =>
      prev.prefsOpen === open
        ? prev
        : {
            ...prev,
            prefsOpen: open,
            ...(open ? { commandOpen: false, noticesOpen: false } : {}),
          },
    )
  },
  togglePrefs(): void {
    setState((prev) => {
      const nextOpen = !prev.prefsOpen
      return {
        ...prev,
        prefsOpen: nextOpen,
        ...(nextOpen ? { commandOpen: false, noticesOpen: false } : {}),
      }
    })
  },
  setCommandOpen(open: boolean): void {
    setState((prev) =>
      prev.commandOpen === open
        ? prev
        : {
            ...prev,
            commandOpen: open,
            ...(open ? { prefsOpen: false, noticesOpen: false } : {}),
          },
    )
  },
  toggleCommand(): void {
    setState((prev) => {
      const nextOpen = !prev.commandOpen
      return {
        ...prev,
        commandOpen: nextOpen,
        ...(nextOpen ? { prefsOpen: false, noticesOpen: false } : {}),
      }
    })
  },
  setNoticesOpen(open: boolean): void {
    setState((prev) => (prev.noticesOpen === open ? prev : { ...prev, noticesOpen: open }))
  },
  toggleNotices(): void {
    setState((prev) => ({ ...prev, noticesOpen: !prev.noticesOpen }))
  },
  reset(): void {
    state = INITIAL_STATE
    emit()
  },
}

export function useStudioUiSelector<T>(selector: (s: StudioUiState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(INITIAL_STATE),
  )
}

export function useStudioView(): View {
  return useStudioUiSelector((s) => s.view)
}

export function useStudioTransitionSeq(): number {
  return useStudioUiSelector((s) => s.transitionSeq)
}
