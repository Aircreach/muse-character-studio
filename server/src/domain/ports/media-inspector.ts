// server/src/domain/ports/media-inspector.ts — [Strategy Pattern]
// Pluggable binary dimension inspection per image/media format.

export interface MediaDimensions {
  width: number | null
  height: number | null
}

export interface MediaDimensionStrategy {
  readonly formats: readonly string[]
  parse(bytes: Uint8Array): MediaDimensions | null
}

export interface MediaInspectorPort {
  inspect(bytes: Uint8Array, format: string): MediaDimensions
}
