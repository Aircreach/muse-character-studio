// client/src/core/commands/command-registry.ts — [Command + Registry Pattern]
// Aggregates extensible command providers for the global ⌘K palette.

import type { CharacterProfile, View } from '../../../../shared'
import { THEME_OPTIONS_TOPBAR, type BrandTheme } from '../store/theme.store'
import type { CommandEntry, CommandProvider } from './types'

export interface StudioCommandContext {
  profiles: CharacterProfile[]
  activeProfileId: string | null
  currentTheme: BrandTheme
  onNavigate: (view: View) => void
  onOpenPrefs: () => void
  onSelectTheme: (theme: BrandTheme) => void
}

export class CommandRegistry<TContext> {
  private readonly providers: CommandProvider<TContext>[] = []

  registerProvider(provider: CommandProvider<TContext>): this {
    this.providers.push(provider)
    return this
  }

  resolve(ctx: TContext, query: string): CommandEntry[] {
    const all = this.providers.flatMap((provider) => provider(ctx))
    const q = query.trim().toLowerCase()
    if (!q) return all
    return all.filter((item) =>
      `${item.label} ${item.hint} ${item.group} ${item.keywords ?? ''}`.toLowerCase().includes(q),
    )
  }
}

export function createDefaultCommandRegistry(): CommandRegistry<StudioCommandContext> {
  return new CommandRegistry<StudioCommandContext>()
    .registerProvider((ctx) =>
      ctx.profiles.map((profile) => ({
        id: profile.id,
        group: '角色档案',
        label: profile.name,
        hint:
          profile.id === ctx.activeProfileId
            ? `${profile.subtitle || '角色卡'} · 使用中`
            : profile.subtitle || '打开详情',
        icon: profile.id === ctx.activeProfileId ? 'brsStar' : 'image',
        run: () => ctx.onNavigate({ kind: 'workspace', id: profile.id }),
      })),
    )
    .registerProvider((ctx) => [
      {
        id: 'home',
        group: '页面导航',
        label: '展厅',
        hint: '全屏角色展示',
        icon: 'expand',
        run: () => ctx.onNavigate({ kind: 'home' }),
      },
      {
        id: 'library',
        group: '页面导航',
        label: '角色档案',
        hint: '卡片与列表视图',
        icon: 'grid',
        run: () => ctx.onNavigate({ kind: 'library' }),
      },
      {
        id: 'system',
        group: '页面导航',
        label: '系统设置',
        hint: '运行能力与外观偏好',
        icon: 'layers',
        run: () => ctx.onNavigate({ kind: 'system' }),
      },
    ])
    .registerProvider((ctx) => [
      {
        id: 'ui-prefs',
        group: '主题与外观',
        label: '界面外观设置',
        hint: '尺寸 · 圆角 · 阴影 · 字体',
        icon: 'sliders',
        run: ctx.onOpenPrefs,
      },
      ...THEME_OPTIONS_TOPBAR.map((t) => ({
        id: `theme-${t.value}`,
        group: '主题与外观',
        label: t.title,
        hint: ctx.currentTheme === t.value ? '当前主题' : '切换主题',
        keywords: `${t.label} ${t.desc} ${t.value}`,
        swatches: t.swatches,
        run: () => ctx.onSelectTheme(t.value),
      })),
    ])
}

export const defaultCommandRegistry = createDefaultCommandRegistry()
