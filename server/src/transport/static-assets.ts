// server/src/transport/static-assets.ts — [Strategy / Chain-of-Responsibility Pattern]
// Secure static media serving with path-traversal protection across distinct asset mounts.

import { existsSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'

const CONTENT_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
}

export interface StaticAssetMounts {
  assetsDir: string
  runtimeMediaDir: string
  projectRoot: string
}

interface AssetMountResolver {
  canHandle(rest: string): boolean
  resolveResponse(rest: string): Response
}

function serveFile(filePath: string): Response {
  return new Response(Bun.file(filePath), {
    headers: {
      'Content-Type': CONTENT_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream',
    },
  })
}

function isInsideRoot(rootDir: string, candidatePath: string): boolean {
  const normalizedRoot = resolve(rootDir)
  const normalizedCandidate = resolve(candidatePath)
  return normalizedCandidate === normalizedRoot || normalizedCandidate.startsWith(`${normalizedRoot}\\`) || normalizedCandidate.startsWith(`${normalizedRoot}/`)
}

export function createStaticAssetsHandler(mounts: StaticAssetMounts) {
  const resolvers: AssetMountResolver[] = [
    {
      canHandle: (rest) => rest.startsWith('runtime-media/'),
      resolveResponse: (rest) => {
        const subPath = rest.slice('runtime-media/'.length)
        const filePath = resolve(mounts.runtimeMediaDir, subPath)
        if (!isInsideRoot(mounts.runtimeMediaDir, filePath) || !existsSync(filePath)) {
          return Response.json(
            {
              error: `运行时媒体不存在：${rest}（把真实文件放到 server/data/runtime-media/，见 server/BACKEND.md）`,
            },
            { status: 404 },
          )
        }
        return serveFile(filePath)
      },
    },
    {
      canHandle: (rest) => rest === 'runtime/base.webp',
      resolveResponse: () => {
        const runtimeBase = join(mounts.projectRoot, 'client/src/assets/runtime/base.webp')
        if (existsSync(runtimeBase)) return serveFile(runtimeBase)
        return Response.json(
          {
            error:
              '本地没有 base.webp：client/src/assets/runtime/ 下只有说明，没有这张大图；见 server/BACKEND.md 的 importRuntimeBase 说明',
          },
          { status: 404 },
        )
      },
    },
    {
      canHandle: () => true,
      resolveResponse: (rest) => {
        const filePath = resolve(mounts.assetsDir, rest)
        if (!isInsideRoot(mounts.assetsDir, filePath) || !existsSync(filePath)) {
          return Response.json({ error: `素材不存在：${rest}` }, { status: 404 })
        }
        return serveFile(filePath)
      },
    },
  ]

  return (_req: Request, url: URL): Response => {
    let rest: string
    try {
      rest = decodeURIComponent(url.pathname.slice('/assets/'.length))
    } catch {
      return Response.json({ error: '非法路径编码' }, { status: 400 })
    }
    const resolver = resolvers.find((r) => r.canHandle(rest))!
    return resolver.resolveResponse(rest)
  }
}
