// server/src/transport/router.ts — Clean, zero-dependency HTTP route dispatcher.

export type RouteHandler = (req: Request, url: URL) => Response | Promise<Response>

interface RouteEntry {
  method: string
  match: (pathname: string) => boolean
  handler: RouteHandler
}

export class HttpRouter {
  private readonly routes: RouteEntry[] = []

  exact(method: string, path: string, handler: RouteHandler): this {
    this.routes.push({
      method: method.toUpperCase(),
      match: (pathname) => pathname === path,
      handler,
    })
    return this
  }

  prefix(method: string, prefixPath: string, handler: RouteHandler): this {
    this.routes.push({
      method: method.toUpperCase(),
      match: (pathname) => pathname.startsWith(prefixPath),
      handler,
    })
    return this
  }

  async handle(req: Request): Promise<Response> {
    const url = new URL(req.url)
    const method = req.method.toUpperCase()
    for (const route of this.routes) {
      if (route.method === method && route.match(url.pathname)) {
        return route.handler(req, url)
      }
    }
    return Response.json({ error: `未知路由：${req.method} ${url.pathname}` }, { status: 404 })
  }
}
