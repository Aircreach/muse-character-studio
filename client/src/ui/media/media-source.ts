// client/src/ui/media/media-source.ts — Pure media source resolution helpers.

export type RuntimeMediaKind = 'video' | 'image'

export interface RuntimeMediaSource {
  kind: RuntimeMediaKind
  url: string
  posterUrl?: string | null
  darkUrl?: string | null
  label: string
  alt: string
}

const VIDEO_EXT = /\.(mp4|webm)$/i
const IMAGE_EXT = /\.(webp|png|jpe?g|gif)$/i
const RUNTIME_BASE_RE = /(^|\/)assets\/runtime(?:-media)?\/base(?:-dark)?\.webp$/

export function mediaKindFromUrl(url: string): RuntimeMediaKind | null {
  if (VIDEO_EXT.test(url)) return 'video'
  if (IMAGE_EXT.test(url)) return 'image'
  return null
}

export function sourceFromAsset(
  a: { url?: string | null; mediaType?: string; format?: string },
  labelPrefix = '本地素材',
): RuntimeMediaSource | null {
  if (!a.url) return null
  const kind = a.mediaType === 'video' || VIDEO_EXT.test(a.url) ? 'video' : 'image'
  return {
    kind,
    url: a.url,
    label: `${labelPrefix} · ${kind === 'video' ? '视频' : '图片'}`,
    alt: labelPrefix,
  }
}

export function sourceFromCoverUrl(
  url: string,
  alt: string,
  runtimeBase?: RuntimeMediaSource | null,
): RuntimeMediaSource | null {
  const kind = mediaKindFromUrl(url)
  if (!kind) return null
  const isRuntimeBase = RUNTIME_BASE_RE.test(url)
  if (isRuntimeBase && runtimeBase) {
    return {
      ...runtimeBase,
      alt,
      label: '静态帧 · Muse 运行时',
    }
  }
  return {
    kind,
    url,
    label: isRuntimeBase
      ? '静态帧 · Muse 运行时'
      : kind === 'video'
        ? '封面 · 本地素材 · 视频'
        : '封面 · 本地素材 · 图片',
    alt,
  }
}
