import { memo, useEffect, useRef, type MouseEvent as ReactMouseEvent } from 'react'
import { SETTINGS_GROUPS, type CharacterSettings } from '../../../../../shared'

export const ChapterStrip = memo(function ChapterStrip({
  merged,
  activeSection,
  onSelectSection,
}: {
  merged: CharacterSettings
  activeSection: string
  onSelectSection: (id: string) => void
}) {
  const stripRef = useRef<HTMLElement>(null)
  const pillRefs = useRef<Record<string, HTMLAnchorElement | null>>({})

  useEffect(() => {
    const pill = pillRefs.current[activeSection]
    pill?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
  }, [activeSection])

  useEffect(() => {
    const el = stripRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 4) return
      if (Math.abs(e.deltaY) >= Math.abs(e.deltaX) && Math.abs(e.deltaY) > 1) {
        e.preventDefault()
        el.scrollLeft += e.deltaY
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const scrollTo = (id: string, event: ReactMouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    onSelectSection(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <nav ref={stripRef} className="chapter-strip" aria-label="设定章节导航">
      {SETTINGS_GROUPS.map((g) => {
        const filled = g.fields.filter((f) => String(merged[f.key] ?? '').trim().length > 0).length
        const ratio = filled / Math.max(g.fields.length, 1)
        return (
          <a
            key={g.id}
            ref={(el) => {
              pillRefs.current[g.id] = el
            }}
            href={`#${g.id}`}
            className="chapter-pill"
            aria-current={activeSection === g.id ? 'true' : undefined}
            onClick={(e) => scrollTo(g.id, e)}
          >
            <span className="num">{g.num}</span>
            <span>{g.title}</span>
            <span className="num">
              {filled}/{g.fields.length}
            </span>
            <span className="chapter-pill-bar" style={{ transform: `scaleX(${ratio.toFixed(3)})` }} aria-hidden />
          </a>
        )
      })}
      <a
        ref={(el) => {
          pillRefs.current['group-custom'] = el
        }}
        href="#group-custom"
        className="chapter-pill"
        aria-current={activeSection === 'group-custom' ? 'true' : undefined}
        onClick={(e) => scrollTo('group-custom', e)}
      >
        <span className="num">07</span>
        <span>自定义补充</span>
        <span className="num">{merged.customFields.length}</span>
        <span
          className="chapter-pill-bar"
          style={{ transform: `scaleX(${merged.customFields.length > 0 ? 1 : 0})` }}
          aria-hidden
        />
      </a>
    </nav>
  )
})
