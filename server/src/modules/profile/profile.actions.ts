import { z } from 'zod'
import { LIMITS } from '../../../../shared'
import type { ActionRegistry } from '../../core/action-bus'
import type { StudioServices } from '../../core/container'
import { idSchema, parseInput, tagsSchema } from '../../core/validation'

const createProfileSchema = z.object({
  name: z.string().min(1).max(LIMITS.PROFILE_NAME_MAX),
  subtitle: z.string().max(LIMITS.PROFILE_SUBTITLE_MAX).optional().default(''),
  description: z.string().max(LIMITS.PROFILE_DESC_MAX).optional().default(''),
  tags: tagsSchema,
})

const updateProfileSchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(LIMITS.PROFILE_NAME_MAX),
  subtitle: z.string().max(LIMITS.PROFILE_SUBTITLE_MAX).optional(),
  description: z.string().max(LIMITS.PROFILE_DESC_MAX).optional(),
  tags: tagsSchema,
})

export function registerProfileActions(registry: ActionRegistry<StudioServices>): void {
  registry.register('getProfileDetail', 'real', (s, input) => {
    const { id } = parseInput(z.object({ id: idSchema }), input, 'getProfileDetail')
    return s.profiles.getDetail(id)
  })

  registry.register('createProfile', 'real', (s, input) => {
    const v = parseInput(createProfileSchema, input, 'createProfile')
    return { profile: s.profiles.create(v) }
  })

  registry.register('updateProfile', 'real', (s, input) => {
    const v = parseInput(updateProfileSchema, input, 'updateProfile')
    return { profile: s.profiles.update(v) }
  })

  registry.register('duplicateProfile', 'real', (s, input) => {
    const { id } = parseInput(z.object({ id: idSchema }), input, 'duplicateProfile')
    return { profile: s.profiles.duplicate(id) }
  })

  registry.register('toggleFavorite', 'real', (s, input) => {
    const { id } = parseInput(z.object({ id: idSchema }), input, 'toggleFavorite')
    return { profile: s.profiles.toggleFavorite(id) }
  })

  registry.register('archiveProfile', 'real', (s, input) => {
    const { id } = parseInput(z.object({ id: idSchema }), input, 'archiveProfile')
    return { profile: s.profiles.archive(id) }
  })

  registry.register('restoreProfile', 'real', (s, input) => {
    const { id } = parseInput(z.object({ id: idSchema }), input, 'restoreProfile')
    return { profile: s.profiles.restore(id) }
  })

  registry.register('deleteProfile', 'real', (s, input) => {
    const { id } = parseInput(z.object({ id: idSchema }), input, 'deleteProfile')
    return s.profiles.delete(id)
  })

  registry.register('exportProfile', 'real', (s, input) => {
    const { profileId } = parseInput(z.object({ profileId: idSchema }), input, 'exportProfile')
    return s.profiles.exportProfile(profileId)
  })

  registry.register('importProfile', 'real', (s, input) => {
    return { profile: s.profiles.importProfile((input ?? {}) as Record<string, unknown>) }
  })
}
