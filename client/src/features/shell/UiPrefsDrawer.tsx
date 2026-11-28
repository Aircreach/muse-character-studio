import { useEffect, type MouseEvent as ReactMouseEvent } from 'react'
import { THEME_OPTIONS_DRAWER, useTheme, type BrandTheme } from '../../core/store/theme.store'
import {
  DEFAULT_UI_PREFS,
  useUiPrefs,
  type CardScalePreset,
  type DepthPreset,
  type FontFamilyPreset,
  type FontSizePreset,
  type RadiusPreset,
} from '../../core/store/ui-prefs.store'
import { Button, Icon } from '../../ui'

const CARD_SCALES: ReadonlyArray<{ value: CardScalePreset; badge: string; label: string; hint: string }> = [
  { value: 'compact', badge: 'S', label: '紧凑', hint: '高密度墙' },
  { value: 'standard', badge: 'M', label: '标准', hint: '均衡比例' },
  { value: 'large', badge: 'L', label: '展陈', hint: '画册大幅' },
]

const RADIUS_OPTIONS: ReadonlyArray<{ value: RadiusPreset; label: string; sampleRadius: string }> = [
  { value: 'sharp', label: '锐利 0px', sampleRadius: '0px' },
  { value: 'refined', label: '精致微圆', sampleRadius: '7px' },
  { value: 'soft', label: '柔润画廊', sampleRadius: '13px' },
]

const DEPTH_OPTIONS: ReadonlyArray<{ value: DepthPreset; label: string; hint: string }> = [
  { value: 'flat', label: '极简平面', hint: '纯线框' },
  { value: 'sculpted', label: '雕琢质感', hint: '柔和立体' },
  { value: 'deep', label: '深邃浮雕', hint: '厚重层叠' },
]

const FONT_FAMILIES: ReadonlyArray<{ value: FontFamilyPreset; label: string; preview: string; fontCss: string }> = [
  { value: 'modern', label: '现代黑体', preview: 'Aa 极简', fontCss: 'var(--font-sans-modern)' },
  { value: 'editorial', label: '艺廊衬线', preview: 'Aa 专刊', fontCss: 'var(--font-editorial)' },
  { value: 'mono', label: '精密等宽', preview: 'Aa 01', fontCss: 'var(--font-mono)' },
]

const FONT_SIZES: ReadonlyArray<{ value: FontSizePreset; label: string; px: string }> = [
  { value: 'sm', label: '精炼', px: '12.5px' },
  { value: 'md', label: '标准', px: '13.5px' },
  { value: 'lg', label: '舒展', px: '15px' },
]

export function UiPrefsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { theme, setTheme } = useTheme()
  const { prefs, updatePrefs, resetPrefs } = useUiPrefs()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, open])

  if (!open) return null

  const isDefault =
    prefs.radius === DEFAULT_UI_PREFS.radius &&
    prefs.depth === DEFAULT_UI_PREFS.depth &&
    prefs.cardScale === DEFAULT_UI_PREFS.cardScale &&
    prefs.fontFamily === DEFAULT_UI_PREFS.fontFamily &&
    prefs.fontSize === DEFAULT_UI_PREFS.fontSize &&
    prefs.ambientFx === DEFAULT_UI_PREFS.ambientFx

  const pickTheme = (next: BrandTheme, e: ReactMouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setTheme(next, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
  }

  return (
    <>
      <button type="button" className="prefs-scrim" aria-label="关闭外观设定面板" onClick={onClose} />
      <aside className="atelier-drawer prefs-drawer" role="dialog" aria-label="工作室外观与排版设置">
        <div className="drawer-head">
          <div className="stack-sm" style={{ gap: 2 }}>
            <span className="mono" style={{ color: 'var(--flame-text)' }}>
              APPEARANCE
            </span>
            <h2 className="drawer-title">界面外观</h2>
          </div>
          <button type="button" className="lightbox-close-btn" aria-label="关闭" onClick={onClose}>
            <Icon name="close" size={15} />
          </button>
        </div>

        <div className="drawer-body" style={{ gap: 20 }}>
          <section className="pref-group">
            <div className="pref-head">
              <span className="pref-title">主题风格</span>
              <span className="mono">{theme.toUpperCase()}</span>
            </div>
            <div className="pref-grid-3">
              {THEME_OPTIONS_DRAWER.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="pref-tile"
                  aria-pressed={theme === opt.value}
                  onClick={(e) => pickTheme(opt.value, e)}
                >
                  <span className="theme-swatch-pair" style={{ width: 26, height: 14 }} aria-hidden>
                    <span style={{ background: opt.swatches[0] }} />
                    <span style={{ background: opt.swatches[1] }} />
                  </span>
                  <span className="pref-tile-label">{opt.label}</span>
                  <span className="pref-tile-hint">{opt.desc}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="pref-group">
            <div className="pref-head">
              <span className="pref-title">卡片尺寸</span>
              <span className="mono">{prefs.cardScale.toUpperCase()}</span>
            </div>
            <div className="pref-grid-3">
              {CARD_SCALES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="pref-tile"
                  aria-pressed={prefs.cardScale === opt.value}
                  onClick={() => updatePrefs({ cardScale: opt.value })}
                >
                  <span className="pref-badge">{opt.badge}</span>
                  <span className="pref-tile-label">{opt.label}</span>
                  <span className="pref-tile-hint">{opt.hint}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="pref-group">
            <div className="pref-head">
              <span className="pref-title">圆角风格</span>
              <span className="mono">{prefs.radius.toUpperCase()}</span>
            </div>
            <div className="pref-grid-3">
              {RADIUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="pref-tile"
                  aria-pressed={prefs.radius === opt.value}
                  onClick={() => updatePrefs({ radius: opt.value })}
                >
                  <span className="pref-radius-icon" style={{ borderRadius: opt.sampleRadius }} aria-hidden />
                  <span className="pref-tile-label">{opt.label}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="pref-group">
            <div className="pref-head">
              <span className="pref-title">阴影质感</span>
              <span className="mono">{prefs.depth.toUpperCase()}</span>
            </div>
            <div className="pref-grid-3">
              {DEPTH_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="pref-tile"
                  aria-pressed={prefs.depth === opt.value}
                  onClick={() => updatePrefs({ depth: opt.value })}
                >
                  <span className={`pref-depth-icon depth-sample-${opt.value}`} aria-hidden />
                  <span className="pref-tile-label">{opt.label}</span>
                  <span className="pref-tile-hint">{opt.hint}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="pref-group">
            <div className="pref-head">
              <span className="pref-title">字体风格</span>
              <span className="mono">{prefs.fontFamily.toUpperCase()}</span>
            </div>
            <div className="pref-grid-3">
              {FONT_FAMILIES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="pref-tile"
                  aria-pressed={prefs.fontFamily === opt.value}
                  onClick={() => updatePrefs({ fontFamily: opt.value })}
                >
                  <span className="pref-font-sample" style={{ fontFamily: opt.fontCss }}>
                    {opt.preview}
                  </span>
                  <span className="pref-tile-label">{opt.label}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="pref-group">
            <div className="pref-head">
              <span className="pref-title">字体大小</span>
              <span className="mono">{FONT_SIZES.find((f) => f.value === prefs.fontSize)?.px}</span>
            </div>
            <div className="pref-grid-3">
              {FONT_SIZES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="pref-tile"
                  aria-pressed={prefs.fontSize === opt.value}
                  onClick={() => updatePrefs({ fontSize: opt.value })}
                >
                  <span className="pref-tile-label">{opt.label}</span>
                  <span className="pref-tile-hint">{opt.px}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="pref-toggle-row">
            <div className="stack-sm" style={{ gap: 2 }}>
              <span className="pref-title">背景动效与悬停预览</span>
              <span className="meta">开启粒子余烬、胶片纹理与卡片悬停动态预览</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.ambientFx}
              className="pref-switch"
              onClick={() => updatePrefs({ ambientFx: !prefs.ambientFx })}
            >
              <span className="pref-switch-thumb" />
            </button>
          </section>

          <div className="pref-footer">
            <span className="mono">
              {prefs.cardScale.toUpperCase()} · {prefs.radius.toUpperCase()} · {prefs.depth.toUpperCase()}
            </span>
            <Button variant="ghost" size="sm" disabled={isDefault} onClick={resetPrefs}>
              <Icon name="restore" size={13} />
              恢复默认
            </Button>
          </div>
        </div>
      </aside>
    </>
  )
}
