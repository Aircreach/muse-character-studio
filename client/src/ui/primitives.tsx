import * as Dialog from '@radix-ui/react-dialog'
import { Slot } from '@radix-ui/react-slot'
import {
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { BrandCardSpinner } from './brand-card/BrandCardSpinner'
import { Icon, type IconName } from './icons'

export type ButtonVariant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger' | 'dangerOutline'
export type ButtonSize = 'sm' | 'md'

const BUTTON_VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'btn-primary',
  accent: 'btn-accent',
  outline: 'btn-outline',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
  dangerOutline: 'btn-danger-outline',
}

export function Button({
  variant = 'outline',
  size = 'md',
  loading = false,
  asChild,
  className = '',
  type,
  disabled,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  asChild?: boolean
}) {
  const Comp = asChild ? Slot : 'button'
  const classes = `btn btn-${size} ${BUTTON_VARIANT_CLASS[variant]} ${className}`.trim()
  if (asChild) {
    return (
      <Comp className={classes} {...props}>
        {children}
      </Comp>
    )
  }
  return (
    <Comp
      className={classes}
      type={type ?? 'button'}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <span className="btn-spinner" aria-hidden /> : null}
      {children}
    </Comp>
  )
}

export function MediaImage({
  src,
  alt,
  className = 'media-img',
  fallback = null,
}: {
  src: string
  alt: string
  className?: string
  fallback?: ReactNode
}) {
  const [failed, setFailed] = useState(false)
  if (failed) return <>{fallback}</>
  return <img className={className} src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
}

export function TextInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`field-input ${className}`.trim()} {...props} />
}

export function SearchInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`search-field ${className}`.trim()}>
      <Icon name="search" size={15} />
      <input className="field-input" {...props} />
    </label>
  )
}

export function TextArea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`field-input field-area ${className}`.trim()} {...props} />
}

export function SelectInput({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`field-input ${className}`.trim()} {...props} />
}

export function Field({
  label,
  counter,
  children,
  wide,
  className = '',
}: {
  label: string
  counter?: string
  children: ReactNode
  wide?: boolean
  className?: string
}) {
  return (
    <label className={`field ${wide ? 'span-2' : ''} ${className}`.trim()}>
      <span className="field-label-row">
        <span className="field-label">{label}</span>
        {counter ? <span className="field-counter">{counter}</span> : null}
      </span>
      {children}
    </label>
  )
}

export function Panel({
  id,
  title,
  note,
  children,
  actions,
  className = '',
}: {
  id?: string
  title?: string
  note?: string
  children: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <section id={id} className={`panel ${className}`.trim()}>
      {title || actions ? (
        <header className="panel-head">
          <div>
            {title ? <h2 className="panel-title">{title}</h2> : null}
            {note ? <p className="panel-note">{note}</p> : null}
          </div>
          {actions}
        </header>
      ) : null}
      <div className="panel-body">{children}</div>
    </section>
  )
}

const DOT_CLASS = {
  good: 'dot-good',
  warn: 'dot-warn',
  bad: 'dot-bad',
  accent: 'dot-accent',
  neutral: 'dot-neutral',
} as const

export function StatusMark({ tone, label }: { tone: keyof typeof DOT_CLASS; label: string }) {
  return (
    <span className="status-mark">
      <span className={`status-dot ${DOT_CLASS[tone]}`} aria-hidden />
      {label}
    </span>
  )
}

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'good' | 'warn' | 'accent' | 'glass'
  children: ReactNode
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function EmptyState({
  title,
  body,
  action,
  icon = 'mark',
}: {
  title: string
  body: string
  action?: ReactNode
  icon?: IconName
}) {
  return (
    <div className="empty">
      <span className="empty-mark">
        <Icon name={icon} size={20} />
      </span>
      <p className="empty-title">{title}</p>
      <p className="empty-body">{body}</p>
      {action ? <div className="cluster">{action}</div> : null}
    </div>
  )
}

export function LoadingNote({ children, eyebrow = 'MUSE // LOADING' }: { children: ReactNode; eyebrow?: string }) {
  return (
    <div className="loading-note" role="status">
      <BrandCardSpinner size="md" />
      <span className="loading-note-eyebrow">{eyebrow}</span>
      <p className="loading-note-text">{children}</p>
      <div className="loading-dots" aria-hidden>
        <span />
        <span />
        <span />
      </div>
    </div>
  )
}

export function Notice({
  tone = 'neutral',
  floating,
  children,
}: {
  tone?: 'neutral' | 'good'
  floating?: boolean
  children: ReactNode
}) {
  const toneClass = tone === 'good' ? 'notice notice-good' : 'notice'
  return (
    <div role="status" className={floating ? `${toneClass} notice-float` : toneClass}>
      {children}
    </div>
  )
}

export function Segmented({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
}: {
  value: string
  onChange: (value: string) => void
  options: Array<{ value: string; label: string; icon?: IconName }>
  ariaLabel: string
  className?: string
}) {
  return (
    <div className={`seg ${className}`.trim()} role="group" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="seg-btn"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.icon ? <Icon name={o.icon} size={14} /> : null}
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Modal({
  open,
  onOpenChange,
  title,
  children,
  wide,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: ReactNode
  wide?: boolean
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay" />
        <Dialog.Content className={`modal ${wide ? 'modal-wide' : 'modal-narrow'}`}>
          <Dialog.Title className="modal-title">{title}</Dialog.Title>
          <div className="modal-body">{children}</div>
          <Dialog.Close asChild>
            <button type="button" aria-label="关闭" className="modal-close">
              <Icon name="close" size={16} />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
