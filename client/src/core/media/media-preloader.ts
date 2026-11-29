// client/src/core/media/media-preloader.ts — [Flyweight / LRU Cache Pattern]
// Idle-scheduled media cache warmer for adjacent exhibition & loupe states.
// Warms images via async Image decode and videos via low-priority head-range fetch (256KB),
// respecting Save-Data preferences and bounding memory with a strict LRU cap.

export type PreloadMediaKind = 'image' | 'video'

export interface MediaPreloader {
  warm(url: string | null | undefined, kind: PreloadMediaKind): void
  has(url: string): boolean
  size(): number
  clear(): void
}

const VIDEO_WARM_RANGE = 'bytes=0-262143'

function shouldSkipPreload(): boolean {
  if (typeof navigator === 'undefined') return false
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  return Boolean(conn?.saveData)
}

function scheduleIdle(cb: () => void): void {
  if (typeof window === 'undefined') return
  const win = window as Window & {
    requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number
  }
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(cb, { timeout: 1200 })
  } else {
    window.setTimeout(cb, 120)
  }
}

export function createMediaPreloader(
  maxEntries = 6,
  loader?: (url: string, kind: PreloadMediaKind) => void,
): MediaPreloader {
  const lru = new Map<string, PreloadMediaKind>()

  const defaultLoad = (url: string, kind: PreloadMediaKind) => {
    if (typeof window === 'undefined') return
    if (kind === 'image') {
      const img = new Image()
      img.decoding = 'async'
      img.src = url
      return
    }
    if (typeof fetch === 'function') {
      void fetch(url, {
        headers: { Range: VIDEO_WARM_RANGE },
        credentials: 'same-origin',
      }).catch(() => undefined)
    }
  }

  const execLoad = loader ?? defaultLoad

  return {
    warm(url, kind) {
      if (!url || shouldSkipPreload()) return
      if (lru.has(url)) {
        // Refresh recency in LRU order
        lru.delete(url)
        lru.set(url, kind)
        return
      }
      if (lru.size >= maxEntries) {
        const oldestKey = lru.keys().next().value
        if (oldestKey !== undefined) lru.delete(oldestKey)
      }
      lru.set(url, kind)
      if (loader) {
        execLoad(url, kind)
      } else {
        scheduleIdle(() => execLoad(url, kind))
      }
    },
    has(url) {
      return lru.has(url)
    },
    size() {
      return lru.size
    },
    clear() {
      lru.clear()
    },
  }
}

export const mediaPreloader = createMediaPreloader(6)
