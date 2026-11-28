// client/src/core/utils/tags.ts — Shared tag parsing/formatting for create & edit profile flows.

import { LIMITS } from '../../../../shared'

export function parseTagsText(raw: string): string[] {
  return raw
    .split(/[,，、\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, LIMITS.TAGS_MAX_COUNT)
}

export function formatTagsText(tags: string[]): string {
  return tags.join('、')
}
