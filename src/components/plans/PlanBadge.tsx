interface PlanBadgeProps {
  children: string
  variant?: 'accent' | 'muted'
}

export function PlanBadge({ children, variant = 'accent' }: PlanBadgeProps) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
        variant === 'accent'
          ? 'border-exist-accent/30 bg-exist-accent/10 text-exist-accent'
          : 'border-white/[0.1] bg-white/[0.04] text-zinc-500'
      }`}
    >
      {children}
    </span>
  )
}
