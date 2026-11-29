// client/src/core/motion/motion-capabilities.ts — [Singleton Observer Pattern]
// Caches media-query capabilities (reduced-motion, coarse-pointer) and coordinates
// global layout-invalidation events without N duplicate window listeners per component.

export interface MotionCapabilitiesSnapshot {
  readonly reducedMotion: boolean
  readonly coarsePointer: boolean
  readonly hoverNone: boolean
}

class MotionCapabilitiesService {
  private initialized = false
  private snapshot: MotionCapabilitiesSnapshot = {
    reducedMotion: false,
    coarsePointer: false,
    hoverNone: false,
  }
  private readonly layoutListeners = new Set<() => void>()
  private layoutBound = false
  private scrollGuardTimer: number | null = null

  private ensureInit(): void {
    if (this.initialized || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }
    this.initialized = true

    const reducedMql = window.matchMedia('(prefers-reduced-motion: reduce)')
    const coarseMql = window.matchMedia('(pointer: coarse)')
    const hoverNoneMql = window.matchMedia('(hover: none)')

    const sync = () => {
      this.snapshot = {
        reducedMotion: reducedMql.matches,
        coarsePointer: coarseMql.matches,
        hoverNone: hoverNoneMql.matches,
      }
    }
    sync()

    reducedMql.addEventListener?.('change', sync)
    coarseMql.addEventListener?.('change', sync)
    hoverNoneMql.addEventListener?.('change', sync)
  }

  getSnapshot(): MotionCapabilitiesSnapshot {
    this.ensureInit()
    return this.snapshot
  }

  prefersReducedMotion(): boolean {
    return this.getSnapshot().reducedMotion
  }

  canUseFinePointerFx(): boolean {
    const s = this.getSnapshot()
    return !s.reducedMotion && !s.coarsePointer && !s.hoverNone
  }

  private readonly onLayoutEvent = () => {
    for (const listener of this.layoutListeners) {
      listener()
    }
  }

  private readonly onScrollEvent = () => {
    this.onLayoutEvent()
    if (typeof document !== 'undefined') {
      if (document.documentElement.dataset.scrolling !== 'true') {
        document.documentElement.dataset.scrolling = 'true'
      }
      if (this.scrollGuardTimer != null) {
        window.clearTimeout(this.scrollGuardTimer)
      }
      this.scrollGuardTimer = window.setTimeout(() => {
        this.scrollGuardTimer = null
        delete document.documentElement.dataset.scrolling
      }, 150)
    }
  }

  private ensureLayoutBound(): void {
    if (this.layoutBound || typeof window === 'undefined') return
    this.layoutBound = true
    window.addEventListener('resize', this.onLayoutEvent, { passive: true })
    window.addEventListener('scroll', this.onScrollEvent, { passive: true, capture: true })
  }

  subscribeLayoutInvalidation(listener: () => void): () => void {
    this.ensureLayoutBound()
    this.layoutListeners.add(listener)
    return () => {
      this.layoutListeners.delete(listener)
    }
  }

  /** Activate scroll-pause attribute toggling globally once at app boot. */
  enableScrollPauseGuard(): void {
    this.ensureLayoutBound()
  }
}

export const motionCapabilities = new MotionCapabilitiesService()
