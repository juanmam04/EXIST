import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'

interface AdminGuideStepProps {
  step: number
  title: string
  children: React.ReactNode
  links?: { label: string; to: string }[]
}

export function AdminGuideStep({ step, title, children, links }: AdminGuideStepProps) {
  return (
    <article className="rounded-xl border border-exist-border bg-exist-surface/40 p-5">
      <div className="flex items-start gap-4">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-exist-accent/30 bg-exist-accent/10 text-sm font-semibold text-exist-accent">
          {step}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-medium text-white">{title}</h3>
          <div className="mt-2 space-y-2 text-sm leading-relaxed text-exist-muted">{children}</div>
          {links && links.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {links.map((l) => (
                <Link key={l.to} to={l.to}>
                  <Button variant="secondary" size="sm">
                    {l.label}
                  </Button>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

interface AdminFunnelBarProps {
  label: string
  value: number
  max: number
  tone?: 'blue' | 'violet' | 'emerald' | 'amber'
}

const TONE: Record<NonNullable<AdminFunnelBarProps['tone']>, string> = {
  blue: 'bg-exist-accent',
  violet: 'bg-violet-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
}

export function AdminFunnelBar({ label, value, max, tone = 'blue' }: AdminFunnelBarProps) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-exist-muted">{label}</span>
        <span className="font-mono text-zinc-400">
          {value} {max > 0 && <span className="text-zinc-600">({pct}%)</span>}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className={`h-full rounded-full transition-all ${TONE[tone]}`}
          style={{ width: `${Math.max(pct, value > 0 ? 4 : 0)}%` }}
        />
      </div>
    </div>
  )
}
