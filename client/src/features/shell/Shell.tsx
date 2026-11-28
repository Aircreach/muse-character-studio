import { useEffect, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import type { CharacterProfile, View } from '../../../../shared'
import { useNotices } from '../../core/store/notices.store'
import { THEME_OPTIONS_TOPBAR, useTheme, type BrandTheme } from '../../core/store/theme.store'
import { useUiPrefs } from '../../core/store/ui-prefs.store'
import { BrandCardHeaderIcon, Icon } from '../../ui'
import { CommandPalette } from './CommandPalette'
import { NoticePopover, type ConnectionState } from './NoticePopover'
import { UiPrefsDrawer } from './UiPrefsDrawer'

const NAV_ITEMS: ReadonlyArray<{ kind: 'home' | 'library' | 'system'; label: string; mobileIcon: 'expand' | 'library' | 'settings' }> = [
  { kind: 'home', label: '展厅', mobileIcon: 'expand' },
  { kind: 'library', label: '档案', mobileIcon: 'library' },
  { kind: 'system', label: '系统', mobileIcon: 'settings' },
]

export function Shell({
  view,
  profiles,
  activeProfileId,
  connection,
  busy,
  prefsOpen,
  setPrefsOpen,
  onNavigate,
  children,
}: {
  view: View
  profiles: CharacterProfile[]
  activeProfileId: string | null
  connection: ConnectionState
  busy?: boolean
  prefsOpen: boolean
  setPrefsOpen: (open: boolean) => void
  onNavigate: (view: View) => void
  children: ReactNode
}) {
  const { theme, descriptor, setTheme } = useTheme()
  const { prefs } = useUiPrefs()
  const { toast, notices } = useNotices()
  const [noticesOpen, setNoticesOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setNoticesOpen(false)
        setPrefsOpen(false)
        setCommandOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setPrefsOpen])

  const go = (next: View) => {
    onNavigate(next)
    setCommandOpen(false)
    setNoticesOpen(false)
  }

  const handleThemeClick = (next: BrandTheme, event: ReactMouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    setTheme(next, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
  }

  const isNavActive = (kind: 'home' | 'library' | 'system') =>
    kind === 'library' ? view.kind === 'library' || view.kind === 'workspace' : view.kind === kind

  return (
    <div className="muse-shell" data-view={view.kind}>
      {prefs.ambientFx ? <div className="muse-grain" aria-hidden /> : null}
      {busy || connection === 'loading' ? (
        <div className="hud-progress" aria-hidden>
          <div className="hud-progress-bar" />
        </div>
      ) : null}

      <a className="skip-link" href="#main">
        跳到主内容
      </a>

      <header className="hud-topbar">
        <button
          type="button"
          className="hud-brand"
          aria-label="Muse 展厅主页"
          onClick={() => go({ kind: 'home' })}
        >
          <BrandCardHeaderIcon theme={theme} />
          <span>MUSE</span>
          <span className="hud-brand-tag">{descriptor.brandSubtitle}</span>
        </button>

        <nav className="hud-nav" aria-label="主导航">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.kind}
              type="button"
              className="hud-link"
              aria-current={isNavActive(item.kind) ? 'page' : undefined}
              onClick={() => go({ kind: item.kind })}
            >
              <span className="hud-slash" aria-hidden>
                //
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hud-tools">
          <div className="theme-switch" role="group" aria-label="切换视觉主题">
            {THEME_OPTIONS_TOPBAR.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="theme-opt"
                data-theme-opt={opt.value}
                title={opt.title}
                aria-pressed={theme === opt.value}
                onClick={(e) => handleThemeClick(opt.value, e)}
              >
                {opt.value === 'blackrock' ? <Icon name="brsStar" size={10} /> : null}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="hud-action-text hud-action-pill"
            aria-label="界面外观设置"
            aria-expanded={prefsOpen}
            title="界面外观设置（主题 / 尺寸 / 圆角 / 阴影 / 字体）"
            onClick={() => {
              setNoticesOpen(false)
              setCommandOpen(false)
              setPrefsOpen(!prefsOpen)
            }}
          >
            <Icon name="sliders" size={14} />
            <span className="hud-tool-label">外观</span>
          </button>

          <button
            type="button"
            className="hud-action-text"
            aria-label="快速搜索 (Ctrl K)"
            title="快速搜索 (Ctrl K)"
            onClick={() => setCommandOpen(true)}
          >
            <Icon name="search" size={14} />
            <span className="hud-tool-label">⌘K</span>
          </button>

          <NoticePopover
            open={noticesOpen}
            onToggle={() => setNoticesOpen((o) => !o)}
            onClose={() => setNoticesOpen(false)}
            notices={notices}
            connection={connection}
          />
        </div>
      </header>

      <main id="main" className="muse-main">
        {children}
      </main>

      <nav className="mobile-tabbar" aria-label="主导航">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.kind}
            type="button"
            className="mobile-tab"
            aria-current={isNavActive(item.kind) ? 'page' : undefined}
            onClick={() => go({ kind: item.kind })}
          >
            <Icon name={item.mobileIcon} size={16} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {toast ? (
        <div key={toast} role="status" className="notice-float">
          <span className="exhibit-kicker-dot" style={{ width: 6, height: 6 }} aria-hidden />
          <span>{toast}</span>
          <span className="toast-bar" aria-hidden />
        </div>
      ) : null}

      <UiPrefsDrawer open={prefsOpen} onClose={() => setPrefsOpen(false)} />

      {commandOpen ? (
        <CommandPalette
          profiles={profiles}
          activeProfileId={activeProfileId}
          currentTheme={theme}
          onClose={() => setCommandOpen(false)}
          onRun={go}
          onOpenPrefs={() => {
            setCommandOpen(false)
            setPrefsOpen(true)
          }}
          onTheme={(next) => {
            setTheme(next, { x: window.innerWidth / 2, y: window.innerHeight * 0.2 })
            setCommandOpen(false)
          }}
        />
      ) : null}
    </div>
  )
}
