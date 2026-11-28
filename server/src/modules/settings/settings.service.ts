// server/src/modules/settings/settings.service.ts — Character settings persistence & compiled prompt text.

import type { CharacterSettings } from '../../../../shared'
import { nowIso } from '../../core/crypto'
import { ActionError, NotFoundError } from '../../core/errors'
import { fullSettingsObjectSchema, parseInput, patchSettingsObjectSchema } from '../../core/validation'
import type { StudioRepositories } from '../../domain/ports/repositories'
import { buildSettingsText } from '../../domain/settings-formatter'
import type { ProfileService } from '../profile/profile.service'

export class SettingsService {
  constructor(
    private readonly repos: StudioRepositories,
    private readonly profiles: ProfileService,
  ) {}

  save(raw: Record<string, unknown>): { settings: CharacterSettings; settingsText: string } {
    const profileId = typeof raw.profileId === 'string' ? raw.profileId : ''
    if (!profileId) throw new ActionError('saveSettings：profileId 必填')

    const current = this.repos.settings.findByProfileId(profileId)
    if (!current) throw new NotFoundError(`角色卡 ${profileId} 没有设定记录`)

    let merged: CharacterSettings
    if (raw.settings !== undefined) {
      const full = parseInput(fullSettingsObjectSchema, raw.settings, 'saveSettings.settings')
      merged = { ...current, ...full, id: current.id, profileId } as CharacterSettings
    } else if (raw.patch !== undefined) {
      const patch = parseInput(patchSettingsObjectSchema, raw.patch, 'saveSettings.patch')
      merged = { ...current, ...patch, id: current.id, profileId } as CharacterSettings
    } else {
      throw new ActionError('saveSettings：需要 settings（全量）或 patch（部分字段）')
    }

    this.repos.settings.update(profileId, merged, merged.customFields, nowIso())
    const updated = this.repos.settings.findByProfileId(profileId)!
    const profile = this.profiles.requireRecord(profileId)
    return {
      settings: updated,
      settingsText: buildSettingsText({ name: profile.name, subtitle: profile.subtitle || null }, updated),
    }
  }

  getSettingsText(profileId: string): { settingsText: string } {
    const detail = this.profiles.getDetail(profileId)
    return { settingsText: detail.settingsText }
  }
}
