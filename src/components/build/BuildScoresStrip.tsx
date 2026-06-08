import type { BuildScores } from '../../types/build'

const SCORE_LABELS: { key: keyof BuildScores; label: string }[] = [
  { key: 'clarity', label: 'Clarity' },
  { key: 'scopeControl', label: 'Scope control' },
  { key: 'shippingMomentum', label: 'Shipping momentum' },
  { key: 'feedbackStrength', label: 'Feedback strength' },
  { key: 'launchReadiness', label: 'Launch readiness' },
]

interface BuildScoresStripProps {
  scores: BuildScores
  compact?: boolean
}

export function BuildScoresStrip({ scores, compact }: BuildScoresStripProps) {
  return (
    <div className={`grid gap-3 ${compact ? 'grid-cols-2 sm:grid-cols-5' : 'sm:grid-cols-5'}`}>
      {SCORE_LABELS.map(({ key, label }) => (
        <div key={key} className="rounded-lg border border-exist-border bg-black/20 px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</p>
          <div className="mt-1.5 flex items-end gap-2">
            <span className="font-mono text-lg text-white">{scores[key]}</span>
            <div className="mb-1 h-1 flex-1 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-exist-accent/70"
                style={{ width: `${scores[key]}%` }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
