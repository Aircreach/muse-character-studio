// server/src/transport/static-assets.ts — [Strategy / Chain-of-Responsibility Pattern]
// High-performance static media serving with path-traversal protection, ETag/304 conditional caching,
// Cache-Control policies, HEAD support, and RFC 7233 HTTP Range (206 Partial Content) streaming for smooth video playback.

import { existsSync, statSync } from 'node:fs'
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

interface ResolvedAsset {
  filePath: string
  cacheControl: string
}

interface AssetMountResolver {
  canHandle(rest: string): boolean
  resolve(rest: string): ResolvedAsset | Response
}

function parseByteRange(rangeHeader: string, totalSize: number): { start: number; end: number } | 'invalid' {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim())
  if (!match) return 'invalid'
  const [, rawStart, rawEnd] = match
  if (rawStart === '' && rawEnd === '') return 'invalid'

  let start: number
  let end: number

  if (rawStart === '') {
    // Suffix byte range: bytes=-500 (last 500 bytes)
    const suffixLen = Number(rawEnd)
    if (!Number.isFinite(suffixLen) || suffixLen <= 0) return 'invalid'
    start = Math.max(0, totalSize - suffixLen)
    end = totalSize - 1
  } else {
    start = Number(rawStart)
    end = rawEnd === '' ? totalSize - 1 : Math.min(totalSize - 1, Number(rawEnd))
  }

  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize || end < start) {
    return 'invalid'
  }
  return { start, end }
}

function buildMediaResponse(req: Request, resolved: ResolvedAsset): Response {
  const stat = statSync(resolved.filePath)
  const totalSize = stat.size
  const contentType = CONTENT_TYPES[extname(resolved.filePath).toLowerCase()] ?? 'application/octet-stream'
  const etag = `W/"${totalSize.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`
  const lastModified = new Date(stat.mtimeMs).toUTCString()
  const isHead = req.method.toUpperCase() === 'HEAD'

  const baseHeaders: Record<string, string> = {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': resolved.cacheControl,
    ETag: etag,
    'Last-Modified': lastModified,
  }

  const ifNoneMatch = req.headers.get('if-none-match')
  if (ifNoneMatch && ifNoneMatch.trim() === etag) {
    return new Response(null, { status: 304, headers: baseHeaders })
  }

  const rangeHeader = req.headers.get('range')
  if (rangeHeader && totalSize > 0) {
    const parsed = parseByteRange(rangeHeader, totalSize)
    if (parsed === 'invalid') {
      return new Response(null, {
        status: 416,
        headers: {
          ...baseHeaders,
          'Content-Range': `bytes */${totalSize}`,
        },
      })
    }
    const { start, end } = parsed
    const chunkSize = end - start + 1
    const rangeHeaders: Record<string, string> = {
      ...baseHeaders,
      'Content-Range': `bytes ${start}-${end}/${totalSize}`,
      'Content-Length': String(chunkSize),
    }
    if (isHead) {
      return new Response(null, { status: 206, headers: rangeHeaders })
    }
    return new Response(Bun.file(resolved.filePath).slice(start, end + 1), {
      status: 206,
      headers: rangeHeaders,
    })
  }

  const fullHeaders: Record<string, string> = {
    ...baseHeaders,
    'Content-Length': String(totalSize),
  }
  if (isHead) {
    return new Response(null, { status: 200, headers: fullHeaders })
  }
  return new Response(Bun.file(resolved.filePath), { status: 200, headers: fullHeaders })
}

function isInsideRoot(rootDir: string, candidatePath: string): boolean {
  const normalizedRoot = resolve(rootDir)
  const normalizedCandidate = resolve(candidatePath)
  return (
    normalizedCandidate === normalizedRoot ||
    normalizedCandidate.startsWith(`${normalizedRoot}\\`) ||
    normalizedCandidate.startsWith(`${normalizedRoot}/`)
  )
}

export function createStaticAssetsHandler(mounts: StaticAssetMounts) {
  const resolvers: AssetMountResolver[] = [
    {
      canHandle: (rest) => rest.startsWith('runtime-media/'),
      resolve: (rest) => {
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
        return { filePath, cacheControl: 'public, max-age=300, must-revalidate' }
      },
    },
    {
      canHandle: (rest) => rest === 'runtime/base.webp',
      resolve: () => {
        const runtimeBase = join(mounts.projectRoot, 'client/src/assets/runtime/base.webp')
        if (existsSync(runtimeBase)) {
          return { filePath: runtimeBase, cacheControl: 'public, max-age=3600, must-revalidate' }
        }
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
      resolve: (rest) => {
        const filePath = resolve(mounts.assetsDir, rest)
        if (!isInsideRoot(mounts.assetsDir, filePath) || !existsSync(filePath)) {
          return Response.json({ error: `素材不存在：${rest}` }, { status: 404 })
        }
        // Uploaded studio assets are UUID-addressed and content-immutable
        return { filePath, cacheControl: 'public, max-age=31536000, immutable' }
      },
    },
  ]

  return (req: Request, url: URL): Response => {
    let rest: string
    try {
      rest = decodeURIComponent(url.pathname.slice('/assets/'.length))
    } catch {
      return Response.json({ error: '非法路径编码' }, { status: 400 })
    }
    const resolver = resolvers.find((r) => r.canHandle(rest))!
    const outcome = resolver.resolve(rest)
    if (outcome instanceof Response) return outcome
    return buildMediaResponse(req, outcome)
  }
}
