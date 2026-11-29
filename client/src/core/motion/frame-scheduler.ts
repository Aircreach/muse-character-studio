// client/src/core/motion/frame-scheduler.ts — [Singleton / Mediator Pattern]
// Unified idle-sleeping rAF scheduler coordinating all interactive & ambient frame tasks.
// Guarantees a single rAF loop app-wide, automatic pause on tab hide, and per-task frame-rate capping.

export interface FrameTaskContext {
  readonly now: number
  readonly dtMs: number
}

export interface FrameTaskOptions {
  /** Minimum interval in ms between invocations (e.g. 33 for ~30fps ambient effects). 0 = native refresh. */
  minIntervalMs?: number
  /** Whether the task should auto-pause while document.hidden is true. Defaults to true. */
  pauseOnHidden?: boolean
}

export interface FrameTaskHandle {
  wake(): void
  sleep(): void
  isActive(): boolean
  dispose(): void
}

interface InternalTask {
  fn: (ctx: FrameTaskContext) => boolean
  minIntervalMs: number
  pauseOnHidden: boolean
  active: boolean
  lastRun: number
}

class GlobalFrameScheduler {
  private readonly tasks = new Set<InternalTask>()
  private rafId = 0
  private listeningVisibility = false
  private hidden = typeof document !== 'undefined' ? document.hidden : false

  private readonly onVisibilityChange = () => {
    this.hidden = typeof document !== 'undefined' ? document.hidden : false
    if (this.hidden) {
      if (this.rafId) {
        window.cancelAnimationFrame(this.rafId)
        this.rafId = 0
      }
      return
    }
    // Reset timestamps so resuming after a long tab hide never produces a huge dt spike
    for (const task of this.tasks) {
      task.lastRun = 0
    }
    this.ensureLoop()
  }

  private bindVisibility(): void {
    if (this.listeningVisibility || typeof document === 'undefined') return
    this.listeningVisibility = true
    this.hidden = document.hidden
    document.addEventListener('visibilitychange', this.onVisibilityChange)
  }

  private ensureLoop(): void {
    if (typeof window === 'undefined') return
    if (this.rafId !== 0) return

    let hasRunnable = false
    for (const task of this.tasks) {
      if (task.active && (!this.hidden || !task.pauseOnHidden)) {
        hasRunnable = true
        break
      }
    }
    if (!hasRunnable) return
    this.rafId = window.requestAnimationFrame(this.tick)
  }

  private readonly tick = (now: number) => {
    this.rafId = 0
    let anyActive = false

    for (const task of this.tasks) {
      if (!task.active) continue
      if (this.hidden && task.pauseOnHidden) continue

      const elapsed = task.lastRun === 0 ? 16.667 : now - task.lastRun
      if (task.minIntervalMs > 0 && task.lastRun !== 0 && elapsed < task.minIntervalMs) {
        anyActive = true
        continue
      }

      const dtMs = Math.min(50, Math.max(1, elapsed))
      task.lastRun = now
      const keepGoing = task.fn({ now, dtMs })
      if (keepGoing) {
        anyActive = true
      } else {
        task.active = false
        task.lastRun = 0
      }
    }

    if (anyActive && !this.hidden) {
      this.rafId = window.requestAnimationFrame(this.tick)
    }
  }

  register(fn: (ctx: FrameTaskContext) => boolean, options: FrameTaskOptions = {}): FrameTaskHandle {
    this.bindVisibility()
    const task: InternalTask = {
      fn,
      minIntervalMs: Math.max(0, options.minIntervalMs ?? 0),
      pauseOnHidden: options.pauseOnHidden ?? true,
      active: false,
      lastRun: 0,
    }
    this.tasks.add(task)

    return {
      wake: () => {
        if (!this.tasks.has(task)) return
        if (!task.active) {
          task.active = true
          task.lastRun = 0
        }
        this.ensureLoop()
      },
      sleep: () => {
        task.active = false
        task.lastRun = 0
      },
      isActive: () => task.active,
      dispose: () => {
        task.active = false
        this.tasks.delete(task)
        if (this.tasks.size === 0 && this.rafId !== 0 && typeof window !== 'undefined') {
          window.cancelAnimationFrame(this.rafId)
          this.rafId = 0
        }
      },
    }
  }

  /** Exposed for diagnostics & unit testing. */
  get activeTaskCount(): number {
    let count = 0
    for (const task of this.tasks) {
      if (task.active) count += 1
    }
    return count
  }
}

export const frameScheduler = new GlobalFrameScheduler()
