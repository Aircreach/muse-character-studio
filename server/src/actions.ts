// server/src/actions.ts — Public facade over modular ActionRegistry & StudioContainer.
// Preserves full backward compatibility for ActionContext, REAL_ACTIONS, LOCAL_ALIASES, ACTIONS, and dispatchAction.

import type { Database } from 'bun:sqlite'
import { LOCAL_AUDITED_CAPABILITIES, type MuseRuntimeProvider } from './adapters/muse'
import {
  buildActionRegistry,
  createStudioContainer,
  type StudioContainer,
  type StudioServices,
} from './core/container'
import { ActionError } from './core/errors'

export { ActionError }

/** Compatibility export: single source of truth lives in adapters/muse/local-provider.ts. */
export const CAPABILITIES = LOCAL_AUDITED_CAPABILITIES

export interface ActionContext {
  db: Database
  projectRoot: string
  assetsDir: string
  muse?: MuseRuntimeProvider
  /** Lazily instantiated DI container attached per context. */
  container?: StudioContainer
}

export type ActionHandler = (ctx: ActionContext, input: unknown) => unknown | Promise<unknown>

function ensureContainer(ctx: ActionContext): StudioContainer {
  if (!ctx.container) {
    ctx.container = createStudioContainer({
      db: ctx.db,
      projectRoot: ctx.projectRoot,
      assetsDir: ctx.assetsDir,
      muse: ctx.muse,
    })
    ctx.muse = ctx.container.muse
  }
  return ctx.container
}

const staticRegistry = buildActionRegistry()

function wrapRegistryMap(kind: 'real' | 'local_alias'): Record<string, ActionHandler> {
  const handlers = staticRegistry.toHandlerMap(kind)
  const out: Record<string, ActionHandler> = {}
  for (const [name, fn] of Object.entries(handlers)) {
    out[name] = (ctx, input) => {
      const services: StudioServices = ensureContainer(ctx).services
      return fn(services, input)
    }
  }
  return out
}

/** Online published 30 actions. */
export const REAL_ACTIONS: Record<string, ActionHandler> = wrapRegistryMap('real')

/** Local compatibility aliases (9 actions; not published online). */
export const LOCAL_ALIASES: Record<string, ActionHandler> = wrapRegistryMap('local_alias')

export const ACTIONS: Record<string, ActionHandler> = { ...REAL_ACTIONS, ...LOCAL_ALIASES }

export function dispatchAction(ctx: ActionContext, action: string, input: unknown): Promise<unknown> {
  const container = ensureContainer(ctx)
  return container.bus.dispatch(container.services, action, input)
}
