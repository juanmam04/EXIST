import type { Build } from '../../types/build'
import { BuildStageBadge } from './BuildStageBadge'
import { useBuildStages } from '../../hooks/useBuildStages'

interface BuildCommandCardProps {
  build: Build
  onAdvanceStage?: () => void
}

export function BuildCommandCard({ build, onAdvanceStage }: BuildCommandCardProps) {
  const { stage, recommendations, nextStage } = useBuildStages(build)
  const { workspace } = build

  return (
    <div className="mb-6 rounded-xl border border-exist-accent/15 bg-gradient-to-br from-exist-accent/[0.06] to-transparent p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-exist-accent">
          Build command
        </p>
        <BuildStageBadge stage={stage} size="md" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-zinc-500">Current objective</p>
          <p className="mt-1 text-sm text-white">{workspace.currentObjective}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-zinc-500">Recommended next action</p>
          <p className="mt-1 text-sm text-zinc-300">{workspace.nextAction}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-zinc-500">Blockers</p>
          {workspace.blockers.length === 0 ? (
            <p className="mt-1 text-sm text-zinc-500">None right now</p>
          ) : (
            <ul className="mt-1 space-y-1">
              {workspace.blockers.map((b) => (
                <li key={b} className="text-sm text-amber-200/90">
                  · {b}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-zinc-500">Momentum</p>
          <p className="mt-1 text-sm text-zinc-300">{workspace.momentum}</p>
        </div>
      </div>

      <div className="mt-4 border-t border-white/[0.06] pt-4">
        <p className="text-[10px] uppercase tracking-wider text-zinc-500">Stage focus</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {recommendations.map((r) => (
            <span
              key={r}
              className="rounded-full border border-exist-border bg-black/20 px-2.5 py-1 text-[11px] text-exist-muted"
            >
              {r}
            </span>
          ))}
        </div>
        {nextStage && onAdvanceStage && (
          <button
            type="button"
            onClick={onAdvanceStage}
            className="mt-3 text-xs text-exist-accent transition-colors hover:text-exist-accent-hover"
          >
            Move to {nextStage} →
          </button>
        )}
      </div>
    </div>
  )
}
