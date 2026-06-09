import type { ThinkResponse } from '../../types/think'
import { Button } from '../ui/Button'

interface ThinkAnalysisPanelProps {
  analysis: ThinkResponse | null
  loading?: boolean
  assessing?: boolean
  onApplyRefined?: () => void
  onCancel?: () => void
}

export function ThinkAnalysisPanel({
  analysis,
  loading,
  assessing,
  onApplyRefined,
  onCancel,
}: ThinkAnalysisPanelProps) {
  if (assessing) {
    return (
      <div className="rounded-xl border border-exist-border bg-exist-surface/40 p-8 text-center">
        <p className="text-sm text-exist-muted">Checking if this is transformable into a build…</p>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="mt-4 text-xs text-zinc-500 transition-colors hover:text-white"
          >
            Cancel
          </button>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-exist-border bg-exist-surface/40 p-8 text-center">
        <p className="text-sm text-exist-muted">EXIST is pressure-testing your idea…</p>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="mt-4 text-xs text-zinc-500 transition-colors hover:text-white"
          >
            Cancel reasoning
          </button>
        )}
      </div>
    )
  }

  if (!analysis) {
    return (
      <div className="rounded-xl border border-dashed border-exist-border bg-exist-surface/20 p-8 text-center">
        <p className="text-sm font-medium text-zinc-400">EXIST analysis</p>
        <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-zinc-600">
          Write your idea, pick a lens, and refine. Analysis appears here — not in a chat thread.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-exist-accent/15 bg-exist-accent/[0.04] p-5 space-y-4">
      <div>
        <p className="text-[10px] uppercase tracking-wider text-exist-accent">Refined concept</p>
        <p className="mt-1 text-sm font-medium leading-relaxed text-white">{analysis.refinedIdea}</p>
        {onApplyRefined && (
          <button
            type="button"
            onClick={onApplyRefined}
            className="mt-2 text-xs text-exist-accent hover:underline"
          >
            Apply to your draft
          </button>
        )}
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-wider text-zinc-500">Direct critique</p>
        <p className="mt-1 text-sm leading-relaxed text-zinc-300">{analysis.critique}</p>
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-wider text-zinc-500">Better angle</p>
        <p className="mt-1 text-sm text-zinc-400">{analysis.betterAngle}</p>
      </div>
      {analysis.weakAssumptions.length > 0 && (
        <div>
          <p className="text-[10px] uppercase tracking-wider text-zinc-500">Weak assumptions</p>
          <ul className="mt-1 space-y-1">
            {analysis.weakAssumptions.map((a) => (
              <li key={a} className="text-sm text-zinc-400">
                · {a}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
        <p className="text-[10px] uppercase tracking-wider text-zinc-600">Worth exploring</p>
        <p className="mt-1 text-xs text-zinc-500">{analysis.nextQuestion}</p>
      </div>
    </div>
  )
}

interface ThinkReadinessBarProps {
  readiness: 'drafting' | 'ready'
  hasContent: boolean
  saveSuccess?: boolean
  onMarkReady: () => void
  onMarkDrafting: () => void
  onSave: () => void
  onTurnIntoBuild: () => void
  isAuthenticated: boolean
  onMyIdeas: () => void
}

export function ThinkReadinessBar({
  readiness,
  hasContent,
  saveSuccess,
  onMarkReady,
  onMarkDrafting,
  onSave,
  onTurnIntoBuild,
  isAuthenticated,
  onMyIdeas,
}: ThinkReadinessBarProps) {
  const isReady = readiness === 'ready'

  return (
    <div className="rounded-xl border border-exist-border bg-exist-surface/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-white">You decide when it&apos;s ready</p>
          <p className="mt-0.5 text-xs text-exist-muted">
            Save anytime. Mark ready when you want to build.
          </p>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-[10px] font-medium uppercase tracking-wider ${
            isReady
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-zinc-600/40 bg-zinc-800/40 text-zinc-400'
          }`}
        >
          {isReady ? 'Ready to build' : 'Still drafting'}
        </span>
      </div>

      {saveSuccess && (
        <p className="mt-3 text-sm font-medium text-emerald-400">Idea saved to My Ideas.</p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {!isReady ? (
          <Button onClick={onMarkReady} disabled={!hasContent}>
            Mark idea as ready
          </Button>
        ) : (
          <Button variant="secondary" onClick={onMarkDrafting}>
            Still drafting
          </Button>
        )}
        <Button variant="secondary" onClick={onSave} disabled={!hasContent}>
          Save to My Ideas
        </Button>
        <Button
          variant={isReady ? 'primary' : 'ghost'}
          onClick={onTurnIntoBuild}
          disabled={!hasContent || !isReady}
        >
          Turn into Build
        </Button>
        {isAuthenticated && (
          <Button variant="ghost" size="sm" onClick={onMyIdeas}>
            My Ideas
          </Button>
        )}
      </div>

      {!isReady && hasContent && (
        <p className="mt-3 text-xs text-zinc-600">
          Mark your idea as ready when you want to turn it into a Build.
        </p>
      )}
    </div>
  )
}
