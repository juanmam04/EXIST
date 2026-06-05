interface AdminMetricCardProps {
  label: string
  value: number | string
  hint?: string
}

export function AdminMetricCard({ label, value, hint }: AdminMetricCardProps) {
  return (
    <div className="admin-metric-card rounded-xl border border-exist-border bg-exist-surface p-4">
      <p className="text-[11px] font-medium uppercase tracking-wider text-exist-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-white">{value}</p>
      {hint && <p className="mt-1 text-xs text-zinc-600">{hint}</p>}
    </div>
  )
}
