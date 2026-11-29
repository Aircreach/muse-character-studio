// shared/constants.ts — Single source of truth for domain constants & limits.

import { buildCapabilities } from './capabilities'
import type { Capabilities, RuntimeStateInfo } from './types'

export const PROFILE_EXPORT_FORMAT = 'muse-character-studio/profile@1' as const

export const RUNTIME_BASE_MD5 = '2fb6bdc0c46ff85bdc77bc6285d26d9d'
export const RUNTIME_BASE_BYTES = 164690
export const RUNTIME_BASE_SIZE = '1600×1600'

export const LIMITS = {
  PROFILE_NAME_MAX: 80,
  PROFILE_SUBTITLE_MAX: 120,
  PROFILE_DESC_MAX: 2000,
  TAG_MAX_LEN: 30,
  TAGS_MAX_COUNT: 12,
  SETTING_FIELD_MAX: 4000,
  CUSTOM_FIELD_KEY_MAX: 60,
  CUSTOM_FIELDS_MAX_COUNT: 40,
  STATE_KEY_MAX: 40,
  STATE_NAME_MAX: 40,
  STATE_DESC_MAX: 500,
  UPLOAD_BASE64_MAX: 28_000_000,
  NOTE_MAX: 500,
  GENERATE_BRIEF_MAX: 1000,
  SORT_ORDER_MAX: 999,
} as const

export const ALLOWED_MEDIA_MIMES: Record<string, { format: string; mediaType: 'image' | 'video' }> = {
  'image/png': { format: 'png', mediaType: 'image' },
  'image/jpeg': { format: 'jpg', mediaType: 'image' },
  'image/webp': { format: 'webp', mediaType: 'image' },
  'image/gif': { format: 'gif', mediaType: 'image' },
  'video/mp4': { format: 'mp4', mediaType: 'video' },
  'video/webm': { format: 'webm', mediaType: 'video' },
}

export const MEDIA_ACCEPT_ATTR = Object.keys(ALLOWED_MEDIA_MIMES).join(',')

/** Audited Muse runtime state descriptors (2026-11-26). Single canonical baseline for shared fallback & local provider. */
export const AUDITED_RUNTIME_STATES: RuntimeStateInfo[] = [
  { stateKey: 'idle', name: '待机', kind: '静态帧 + 视频变体（系统生成）' },
  { stateKey: 'waking', name: '唤醒', kind: '静态帧 + 视频变体（系统生成）' },
  { stateKey: 'working', name: '工作中', kind: '静态帧 + 视频变体（系统生成）' },
  { stateKey: 'making_something', name: '制作中', kind: '静态帧 + 视频变体（系统生成）' },
  { stateKey: 'milestone_level_up', name: '里程碑', kind: '静态帧 + 视频变体（系统生成）' },
]

/** Audited baseline capability constants (2026-11-26). `availableStates` is derived from `AUDITED_RUNTIME_STATES`. */
export const AUDITED_CAPABILITIES: Capabilities = buildCapabilities({
  mode: 'shared_base',
  avatarSupported: true,
  candidateActivation: true,
  staticImage: true,
  videoVariants: true,
  independentStateAssets: false,
  sharedBaseAvatar: true,
  candidateIdReusable: false,
  darkModeVariants: true,
  runtimeStates: AUDITED_RUNTIME_STATES,
})
