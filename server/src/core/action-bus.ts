// server/src/core/action-bus.ts — [Command + Registry + Middleware Pipeline Pattern]
// Decouples action registration, cross-cutting middleware (validation/logging/metrics),
// and dispatch from business domain services.

import { ActionError } from './errors'

export type ActionKind = 'real' | 'local_alias'

export interface ActionInvocation<TCtx> {
  readonly action: string
  readonly kind: ActionKind
  readonly ctx: TCtx
  readonly input: unknown
}

export type ActionHandlerFn<TCtx> = (ctx: TCtx, input: unknown) => unknown | Promise<unknown>

export interface ActionDescriptor<TCtx> {
  readonly name: string
  readonly kind: ActionKind
  readonly handler: ActionHandlerFn<TCtx>
}

export type ActionMiddleware<TCtx> = (
  invocation: ActionInvocation<TCtx>,
  next: () => Promise<unknown>,
) => Promise<unknown>

export class ActionRegistry<TCtx> {
  private readonly descriptors = new Map<string, ActionDescriptor<TCtx>>()

  register(name: string, kind: ActionKind, handler: ActionHandlerFn<TCtx>): this {
    if (this.descriptors.has(name)) {
      throw new Error(`Duplicate action registration: ${name}`)
    }
    this.descriptors.set(name, { name, kind, handler })
    return this
  }

  registerMany(kind: ActionKind, map: Record<string, ActionHandlerFn<TCtx>>): this {
    for (const [name, handler] of Object.entries(map)) {
      this.register(name, kind, handler)
    }
    return this
  }

  get(name: string): ActionDescriptor<TCtx> | undefined {
    return this.descriptors.get(name)
  }

  toHandlerMap(kind?: ActionKind): Record<string, ActionHandlerFn<TCtx>> {
    const out: Record<string, ActionHandlerFn<TCtx>> = {}
    for (const desc of this.descriptors.values()) {
      if (!kind || desc.kind === kind) {
        out[desc.name] = desc.handler
      }
    }
    return out
  }

  list(kind?: ActionKind): string[] {
    const names: string[] = []
    for (const desc of this.descriptors.values()) {
      if (!kind || desc.kind === kind) names.push(desc.name)
    }
    return names
  }
}

export class ActionBus<TCtx> {
  private readonly middlewares: ActionMiddleware<TCtx>[] = []

  constructor(private readonly registry: ActionRegistry<TCtx>) {}

  use(middleware: ActionMiddleware<TCtx>): this {
    this.middlewares.push(middleware)
    return this
  }

  async dispatch(ctx: TCtx, action: string, input: unknown): Promise<unknown> {
    const descriptor = this.registry.get(action)
    if (!descriptor) {
      throw new ActionError(`未知动作：${action}（线上发布的 30 个动作见 BACKEND.md）`, 'UNKNOWN_ACTION')
    }

    const invocation: ActionInvocation<TCtx> = {
      action: descriptor.name,
      kind: descriptor.kind,
      ctx,
      input: input ?? {},
    }

    let index = -1
    const run = async (i: number): Promise<unknown> => {
      if (i <= index) throw new Error('Middleware next() called multiple times')
      index = i
      if (i < this.middlewares.length) {
        return this.middlewares[i]!(invocation, () => run(i + 1))
      }
      return descriptor.handler(invocation.ctx, invocation.input)
    }

    return run(0)
  }
}
