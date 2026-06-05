interface MetricProps {
  label: string
  value: number
}

export function ReadinessMetric({ label, value }: MetricProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-exist-muted">{label}</span>
        <span className="font-mono text-zinc-400">{value}%</span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full bg-exist-accent/65"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  )
}

interface FieldProps {
  label: string
  children: React.ReactNode
}

export function WorkspaceField({ label, children }: FieldProps) {
  return (
    <div className="space-y-1">
      <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <div className="text-sm leading-relaxed text-zinc-300">{children}</div>
    </div>
  )
}
