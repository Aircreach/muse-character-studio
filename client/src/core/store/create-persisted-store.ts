// client/src/core/store/create-persisted-store.ts — [Factory + Observer Pattern]
// Reusable typed external store compatible with React 19 useSyncExternalStore,
// with optional localStorage persistence and DOM side-effect synchronization.

export interface PersistedStoreConfig<T> {
  storageKey: string
  defaultValue: T
  deserialize: (raw: string | null) => T
  serialize?: (value: T) => string
  onApply?: (value: T) => void
}

export interface PersistedStore<T> {
  getSnapshot: () => T
  getServerSnapshot: () => T
  subscribe: (listener: () => void) => () => void
  set: (next: T) => void
  update: (updater: (current: T) => T) => void
  reset: () => void
  init: () => void
}

export function createPersistedStore<T>(config: PersistedStoreConfig<T>): PersistedStore<T> {
  const listeners = new Set<() => void>()
  let state: T = config.defaultValue

  const serialize = config.serialize ?? ((v: T) => JSON.stringify(v))

  const apply = (next: T) => {
    state = next
    config.onApply?.(next)
    try {
      localStorage.setItem(config.storageKey, serialize(next))
    } catch {
      /* ignore private browsing / quota errors */
    }
    for (const listener of listeners) listener()
  }

  return {
    getSnapshot: () => state,
    getServerSnapshot: () => config.defaultValue,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    set: apply,
    update: (updater) => apply(updater(state)),
    reset: () => apply(config.defaultValue),
    init: () => {
      try {
        const raw = localStorage.getItem(config.storageKey)
        apply(config.deserialize(raw))
      } catch {
        apply(config.defaultValue)
      }
    },
  }
}
