// client/src/ui/BackdropSwitcher.tsx — Reusable 3-tone optical backdrop swatch group.

import type { StudioBackdrop } from '../../../shared'

const BACKDROP_OPTIONS: ReadonlyArray<{
  value: StudioBackdrop
  swatchClass: string
  label: string
}> = [
  { value: 'white', swatchClass: 'swatch-white', label: '纯白背景' },
  { value: 'matte', swatchClass: 'swatch-matte', label: '柔灰背景' },
  { value: 'black', swatchClass: 'swatch-black', label: '纯黑背景' },
]

export function BackdropSwitcher({
  value,
  onChange,
  ariaLabel = '画布背景',
}: {
  value: StudioBackdrop
  onChange: (next: StudioBackdrop) => void
  ariaLabel?: string
}) {
  return (
    <div className="cluster" style={{ gap: 6, flexWrap: 'nowrap' }} role="group" aria-label={ariaLabel}>
      {BACKDROP_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={`swatch ${opt.swatchClass}`}
          aria-label={opt.label}
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
        />
      ))}
    </div>
  )
}
