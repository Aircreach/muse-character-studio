// server/src/core/validation.ts — Centralized Zod validation helpers & reusable schemas.

import { z } from 'zod'
import { LIMITS, SETTINGS_FIELDS } from '../../../shared'
import { ValidationError } from './errors'

export const idSchema = z.string().min(1)

export const tagsSchema = z
  .array(z.string().min(1).max(LIMITS.TAG_MAX_LEN))
  .max(LIMITS.TAGS_MAX_COUNT)
  .optional()

export const customFieldSchema = z.object({
  key: z.string().min(1).max(LIMITS.CUSTOM_FIELD_KEY_MAX),
  value: z.string().max(LIMITS.SETTING_FIELD_MAX),
})

export const fullSettingsObjectSchema = (() => {
  const shape: Record<string, z.ZodTypeAny> = {}
  for (const field of SETTINGS_FIELDS) {
    shape[field] = z.string().max(LIMITS.SETTING_FIELD_MAX)
  }
  shape.customFields = z.array(customFieldSchema).max(LIMITS.CUSTOM_FIELDS_MAX_COUNT)
  return z.object(shape)
})()

export const patchSettingsObjectSchema = (() => {
  const shape: Record<string, z.ZodTypeAny> = {}
  for (const field of SETTINGS_FIELDS) {
    shape[field] = z.string().max(LIMITS.SETTING_FIELD_MAX).optional()
  }
  shape.customFields = z.array(customFieldSchema).max(LIMITS.CUSTOM_FIELDS_MAX_COUNT).optional()
  return z.object(shape)
})()

export function parseInput<T>(schema: z.ZodType<T>, input: unknown, action: string): T {
  const result = schema.safeParse(input ?? {})
  if (!result.success) {
    const details = result.error.issues
      .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('; ')
    throw new ValidationError(`${action}：输入校验失败：${details}`)
  }
  return result.data
}
