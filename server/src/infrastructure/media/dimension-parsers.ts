// server/src/infrastructure/media/dimension-parsers.ts — [Strategy + Registry Pattern]
// Binary header parsers for PNG, GIF, WebP, and JPEG. Extensible without modifying callers.

import type {
  MediaDimensionStrategy,
  MediaDimensions,
  MediaInspectorPort,
} from '../../domain/ports/media-inspector'

export class PngDimensionStrategy implements MediaDimensionStrategy {
  readonly formats = ['png'] as const

  parse(bytes: Uint8Array): MediaDimensions | null {
    if (bytes.length < 24 || bytes[0] !== 0x89 || bytes[1] !== 0x50) return null
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    return { width: view.getUint32(16), height: view.getUint32(20) }
  }
}

export class GifDimensionStrategy implements MediaDimensionStrategy {
  readonly formats = ['gif'] as const

  parse(bytes: Uint8Array): MediaDimensions | null {
    if (bytes.length < 10) return null
    return { width: bytes[6]! | (bytes[7]! << 8), height: bytes[8]! | (bytes[9]! << 8) }
  }
}

export class WebpDimensionStrategy implements MediaDimensionStrategy {
  readonly formats = ['webp'] as const

  parse(bytes: Uint8Array): MediaDimensions | null {
    if (bytes.length < 30) return null
    const tag = String.fromCharCode(...bytes.slice(12, 16))
    if (tag === 'VP8X') {
      const w = (bytes[24]! | (bytes[25]! << 8) | (bytes[26]! << 16)) + 1
      const h = (bytes[27]! | (bytes[28]! << 8) | (bytes[29]! << 16)) + 1
      return { width: w, height: h }
    }
    if (tag === 'VP8 ') {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      return {
        width: view.getUint16(26, true) & 0x3fff,
        height: view.getUint16(28, true) & 0x3fff,
      }
    }
    if (tag === 'VP8L') {
      const w = (bytes[21]! | ((bytes[22]! & 0x3f) << 8)) + 1
      const h = (bytes[23]! | ((bytes[24]! & 0x3f) << 8)) + 1
      return { width: w, height: h }
    }
    return null
  }
}

export class JpegDimensionStrategy implements MediaDimensionStrategy {
  readonly formats = ['jpg', 'jpeg'] as const

  parse(bytes: Uint8Array): MediaDimensions | null {
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null
    let offset = 2
    while (offset + 8 < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset += 1
        continue
      }
      const marker = bytes[offset + 1]!
      // SOF0 / SOF1 / SOF2 markers carry image height & width
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const height = (bytes[offset + 5]! << 8) | bytes[offset + 6]!
        const width = (bytes[offset + 7]! << 8) | bytes[offset + 8]!
        return { width, height }
      }
      const segLen = (bytes[offset + 2]! << 8) | bytes[offset + 3]!
      if (segLen < 2) break
      offset += 2 + segLen
    }
    return null
  }
}

export class MediaInspector implements MediaInspectorPort {
  private readonly strategies = new Map<string, MediaDimensionStrategy>()

  constructor(initial: MediaDimensionStrategy[] = []) {
    for (const s of initial) this.register(s)
  }

  register(strategy: MediaDimensionStrategy): this {
    for (const fmt of strategy.formats) {
      this.strategies.set(fmt.toLowerCase(), strategy)
    }
    return this
  }

  inspect(bytes: Uint8Array, format: string): MediaDimensions {
    const strategy = this.strategies.get(format.toLowerCase())
    if (!strategy) return { width: null, height: null }
    try {
      return strategy.parse(bytes) ?? { width: null, height: null }
    } catch {
      return { width: null, height: null }
    }
  }
}

export function createDefaultMediaInspector(): MediaInspectorPort {
  return new MediaInspector([
    new PngDimensionStrategy(),
    new GifDimensionStrategy(),
    new WebpDimensionStrategy(),
    new JpegDimensionStrategy(),
  ])
}
