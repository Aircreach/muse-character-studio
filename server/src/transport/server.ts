// server/src/transport/server.ts — HTTP Server adapter wiring Router -> ActionBus & StaticAssetMounts.
// Eagerly warms DI container, supports native gzip compression on large JSON responses,
// and emits Server-Timing headers for transparent latency observability.

import { join } from 'node:path'
import { dispatchAction, type ActionContext } from '../actions'
import { createLocalMuseProvider } from '../adapters/muse'
import { createStudioContainer } from '../core/container'
import { HttpRouter } from './router'
import { createStaticAssetsHandler } from './static-assets'

export interface HttpServerOptions {
  port: number
  dbPath: string
  runtimeMediaDir?: string
}

const GZIP_MIN_BYTES = 2048

function buildActionJsonResponse(req: Request, payload: unknown, durMs: number): Response {
  const json = JSON.stringify(payload)
  const rawBytes = new TextEncoder().encode(json)
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Server-Timing': `action;dur=${durMs.toFixed(2)}`,
    Vary: 'Accept-Encoding',
  }

  const acceptEncoding = req.headers.get('accept-encoding') ?? ''
  if (rawBytes.byteLength >= GZIP_MIN_BYTES && /\bgzip\b/i.test(acceptEncoding)) {
    const compressed = Bun.gzipSync(rawBytes)
    headers['Content-Encoding'] = 'gzip'
    headers['Content-Length'] = String(compressed.byteLength)
    return new Response(compressed, { status: 200, headers })
  }

  headers['Content-Length'] = String(rawBytes.byteLength)
  return new Response(rawBytes, { status: 200, headers })
}

export function createHttpRouter(ctx: ActionContext, options: HttpServerOptions): HttpRouter {
  const muse = ctx.muse ?? createLocalMuseProvider(ctx.projectRoot)
  if (!ctx.container) {
    ctx.container = createStudioContainer({
      db: ctx.db,
      projectRoot: ctx.projectRoot,
      assetsDir: ctx.assetsDir,
      muse,
    })
    ctx.muse = ctx.container.muse
  }
  const runtimeMediaDir = options.runtimeMediaDir ?? join(ctx.projectRoot, 'server/data/runtime-media')

  const router = new HttpRouter()

  router.exact('GET', '/health', () => {
    const count = (ctx.db.query('SELECT COUNT(*) AS n FROM character_profiles').get() as { n: number }).n
    return Response.json({
      ok: true,
      service: 'muse-character-studio-server',
      mode: 'local',
      museProvider: muse.kind,
      port: options.port,
      db: options.dbPath,
      profiles: count,
      warning: muse.getHealthWarning(),
    })
  })

  const staticAssetsHandler = createStaticAssetsHandler({
    assetsDir: ctx.assetsDir,
    runtimeMediaDir,
    projectRoot: ctx.projectRoot,
  })
  router.prefix('GET', '/assets/', staticAssetsHandler)
  router.prefix('HEAD', '/assets/', staticAssetsHandler)

  router.exact('POST', '/actions', async (req) => {
    let body: unknown
    try {
      body = await req.json()
    } catch {
      return Response.json({ error: '请求体不是合法 JSON' }, { status: 400 })
    }

    const { action, input } = (body ?? {}) as { action?: unknown; input?: unknown }
    if (typeof action !== 'string' || action === '') {
      return Response.json({ error: '缺少 action（需要 { action, input }）' }, { status: 400 })
    }

    const start = performance.now()
    try {
      const result = await dispatchAction(ctx, action, input ?? {})
      return buildActionJsonResponse(req, { result }, performance.now() - start)
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e)
      return buildActionJsonResponse(req, { error: message }, performance.now() - start)
    }
  })

  return router
}

export function createBunServer(ctx: ActionContext, options: HttpServerOptions) {
  const router = createHttpRouter(ctx, options)
  return Bun.serve({
    port: options.port,
    fetch: (req) => router.handle(req),
  })
}
