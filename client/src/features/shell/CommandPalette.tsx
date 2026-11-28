import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { CharacterProfile, View } from '../../../../shared'
import { defaultCommandRegistry } from '../../core/commands/command-registry'
import type { BrandTheme } from '../../core/store/theme.store'
import { Icon } from '../../ui'

export function CommandPalette({
  profiles,
  activeProfileId,
  currentTheme,
  onClose,
  onRun,
  onOpenPrefs,
  onTheme,
}: {
  profiles: CharacterProfile[]
  activeProfileId: string | null
  currentTheme: BrandTheme
  onClose: () => void
  onRun: (view: View) => void
  onOpenPrefs: () => void
  onTheme: (theme: BrandTheme) => void
}) {
  const listId = useId()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const previous = useRef<HTMLElement | null>(null)

  const items = useMemo(
    () =>
      defaultCommandRegistry.resolve(
        {
          profiles,
          activeProfileId,
          currentTheme,
          onNavigate: onRun,
          onOpenPrefs,
          onSelectTheme: onTheme,
        },
        query,
      ),
    [activeProfileId, currentTheme, onOpenPrefs, onRun, onTheme, profiles, query],
  )

  useEffect(() => {
    previous.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    inputRef.current?.focus()
    return () => previous.current?.focus()
  }, [])

  useEffect(() => {
    setActive(0)
  }, [query])

  return (
    <>
      <button type="button" className="command-overlay" aria-label="关闭快速索引" onClick={onClose} />
      <div className="command" role="dialog" aria-modal="true" aria-label="快速索引角色、页面或主题">
        <div className="command-head">
          <Icon name="search" size={15} />
          <input
            ref={inputRef}
            className="command-input"
            placeholder="搜索角色、视图、外观或视觉世界…"
            aria-controls={listId}
            aria-activedescendant={items[active] ? `${listId}-${items[active].id}` : undefined}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return
              if (event.key === 'Escape') {
                event.preventDefault()
                onClose()
              } else if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActive((index) => (items.length ? (index + 1) % items.length : 0))
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActive((index) => (items.length ? (index - 1 + items.length) % items.length : 0))
              } else if (event.key === 'Enter' && items[active]) {
                event.preventDefault()
                items[active].run()
              }
            }}
          />
          <span className="mono">ESC</span>
        </div>
        {items.length === 0 ? (
          <p className="command-empty">没有匹配项。</p>
        ) : (
          <ul className="command-list" id={listId} role="listbox">
            {items.map((item, index) => {
              const showGroup = index === 0 || items[index - 1].group !== item.group
              return (
                <li key={item.id}>
                  {showGroup ? <div className="command-group-label">{item.group}</div> : null}
                  <button
                    type="button"
                    id={`${listId}-${item.id}`}
                    className="command-option"
                    role="option"
                    aria-selected={index === active}
                    onMouseEnter={() => setActive(index)}
                    onClick={item.run}
                  >
                    <span className="command-option-left">
                      {item.swatches ? (
                        <span className="theme-swatch-pair" aria-hidden>
                          <span style={{ background: item.swatches[0] }} />
                          <span style={{ background: item.swatches[1] }} />
                        </span>
                      ) : item.icon ? (
                        <Icon name={item.icon} size={13} />
                      ) : null}
                      <span>{item.label}</span>
                    </span>
                    <span className="command-hint">{item.hint}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        <div className="command-foot" aria-hidden>
          <span>MUSE // COMMAND INDEX</span>
          <span>↑↓ 选择 · ↵ 执行 · ESC 关闭</span>
        </div>
      </div>
    </>
  )
}
