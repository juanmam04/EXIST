type BadgeVariant = 'plan' | 'mode' | 'status' | 'type' | 'neutral'

const styles: Record<string, string> = {
  free: 'border-zinc-600/50 bg-zinc-800/50 text-zinc-300',
  builder: 'border-exist-accent/30 bg-exist-accent/10 text-exist-accent',
  studio: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
  idea: 'border-zinc-600/50 bg-zinc-800/40 text-zinc-400',
  build: 'border-exist-accent/25 bg-exist-accent/8 text-exist-accent',
  launch: 'border-emerald-500/25 bg-emerald-500/8 text-emerald-400',
  iterate: 'border-amber-500/25 bg-amber-500/8 text-amber-300',
  new: 'border-exist-accent/25 bg-exist-accent/8 text-exist-accent',
  contacted: 'border-zinc-600/50 bg-zinc-800/40 text-zinc-400',
  reviewed: 'border-zinc-600/50 bg-zinc-800/40 text-zinc-400',
  question: 'border-sky-500/25 bg-sky-500/8 text-sky-300',
  blocker: 'border-red-500/25 bg-red-500/8 text-red-300',
  feedback: 'border-zinc-600/50 bg-zinc-800/40 text-zinc-300',
  bug: 'border-orange-500/25 bg-orange-500/8 text-orange-300',
  feature_request: 'border-violet-500/25 bg-violet-500/8 text-violet-300',
  neutral: 'border-exist-border bg-white/[0.03] text-exist-muted',
}

interface AdminBadgeProps {
  label: string
  variant?: BadgeVariant
  tone?: keyof typeof styles
}

export function AdminBadge({ label, tone = 'neutral' }: AdminBadgeProps) {
  const cls = styles[tone] ?? styles.neutral
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${cls}`}
    >
      {label.replace(/_/g, ' ')}
    </span>
  )
}
