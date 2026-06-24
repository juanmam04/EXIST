import { useState, type ReactNode } from 'react'

export function BlueprintCard({
  title,
  subtitle,
  badge,
  children,
  className = '',
  id,
  tone = 'default',
}: {
  title: string
  subtitle?: string
  badge?: string
  children: ReactNode
  className?: string
  id?: string
  tone?: 'default' | 'hero' | 'focus'
}) {
  const toneStyles = {
    default: 'border-white/[0.08] bg-[#0a0a0c]',
    hero: 'border-exist-accent/20 bg-gradient-to-b from-exist-accent/[0.06] to-[#0a0a0c]',
    focus: 'border-emerald-500/20 bg-gradient-to-b from-emerald-500/[0.04] to-[#0a0a0c]',
  }

  return (
    <section
      id={id}
      className={`overflow-hidden rounded-2xl border shadow-[0_0_0_1px_rgba(255,255,255,0.02)_inset] ${toneStyles[tone]} ${className}`}
    >
      <div className="border-b border-white/[0.06] px-5 py-4 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-medium text-white sm:text-lg">{title}</h2>
            {subtitle && <p className="mt-1 text-sm leading-relaxed text-zinc-500">{subtitle}</p>}
          </div>
          {badge && (
            <span className="shrink-0 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 text-[11px] text-zinc-400">
              {badge}
            </span>
          )}
        </div>
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  )
}

export function BlueprintCollapsible({
  title,
  subtitle,
  children,
  defaultOpen = false,
}: {
  title: string
  subtitle?: string
  children: ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <section className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0a0a0c]/80">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-white/[0.02] sm:px-6"
      >
        <div>
          <h2 className="text-sm font-medium text-zinc-200">{title}</h2>
          {subtitle && <p className="mt-1 text-xs leading-relaxed text-zinc-500">{subtitle}</p>}
        </div>
        <span className="mt-0.5 shrink-0 text-lg leading-none text-zinc-600">{open ? '−' : '+'}</span>
      </button>
      {open && <div className="border-t border-white/[0.06] px-5 py-5 sm:px-6">{children}</div>}
    </section>
  )
}

export function BlueprintField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-zinc-400">{label}</p>
      <div className="text-sm leading-relaxed text-zinc-200">{children}</div>
    </div>
  )
}

export function BlueprintList({
  items,
  ordered,
  variant = 'default',
}: {
  items: string[]
  ordered?: boolean
  variant?: 'default' | 'avoid' | 'check'
}) {
  const Tag = ordered ? 'ol' : 'ul'
  return (
    <Tag className="space-y-2.5">
      {items.map((item, i) => (
        <li
          key={`${item}-${i}`}
          className={`flex gap-3 text-sm leading-relaxed ${
            variant === 'avoid' ? 'text-zinc-500' : 'text-zinc-200'
          }`}
        >
          {variant === 'check' ? (
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-[10px] font-medium text-emerald-400">
              {i + 1}
            </span>
          ) : ordered ? (
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[10px] font-medium text-zinc-500">
              {i + 1}
            </span>
          ) : variant === 'avoid' ? (
            <span className="text-zinc-600">—</span>
          ) : (
            <span className="text-exist-accent">·</span>
          )}
          <span className={variant === 'avoid' ? 'text-zinc-500' : ''}>{item}</span>
        </li>
      ))}
    </Tag>
  )
}
