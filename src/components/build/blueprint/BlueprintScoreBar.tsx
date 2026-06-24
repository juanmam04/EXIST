function ScoreBar({ label, value, accent = 'bg-exist-accent' }: { label: string; value: number; accent?: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[11px] text-zinc-500">{label}</span>
        <span className="font-mono text-[11px] text-zinc-400">{value}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div className={`h-full rounded-full ${accent}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}

export function BlueprintScoreBar(props: { label: string; value: number; variant?: 'clarity' | 'launch' }) {
  const accent =
    props.variant === 'launch' ? 'bg-violet-500/70' : 'bg-exist-accent/70'
  return <ScoreBar {...props} accent={accent} />
}
