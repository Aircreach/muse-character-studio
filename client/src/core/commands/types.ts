// client/src/core/commands/types.ts — [Command Pattern]

import type { IconName } from '../../ui/icons'

export interface CommandEntry {
  readonly id: string
  readonly group: string
  readonly label: string
  readonly hint: string
  readonly keywords?: string
  readonly icon?: IconName
  readonly swatches?: readonly [string, string]
  readonly run: () => void
}

export type CommandProvider<TContext> = (ctx: TContext) => CommandEntry[]
