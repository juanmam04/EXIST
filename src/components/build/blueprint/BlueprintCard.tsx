import type { ReactNode } from 'react'

export function BlueprintCard({
  title,
  badge,
  children,
  className = '',
  id,
}: {
  title: string
  badge?: string
  children: ReactNode
  className?: string
  id?: string
}) {
  return (
    <section
      id={id}
      className={`overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a0a0c] shadow-[0_0_0_1px_rgba(255,255,255,0.02)_inset] ${className}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-3 sm:px-6">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-exist-accent">
          {title}
        </h2>
        {badge && (
          <span className="rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[10px] text-zinc-500">
            {badge}
          </span>
        )}
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  )
}

export function BlueprintField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-zinc-500">{label}</p>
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
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-white/10 text-[10px] text-zinc-600">
              {i + 1}
            </span>
          ) : ordered ? (
            <span className="font-mono text-xs text-zinc-600">{String(i + 1).padStart(2, '0')}</span>
          ) : variant === 'avoid' ? (
            <span className="text-red-400/60">×</span>
          ) : (
            <span className="text-exist-accent">·</span>
          )}
          <span className={variant === 'avoid' ? 'line-through decoration-zinc-600' : ''}>{item}</span>
        </li>
      ))}
    </Tag>
  )
}
