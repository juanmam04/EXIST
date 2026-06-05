import type { Build } from '../../types/build'
import { modeLabel } from './WorkspaceTabs'

interface BuildSummaryStripProps {
  build: Build
}

export function BuildSummaryStrip({ build }: BuildSummaryStripProps) {
  const { workspace } = build

  return (
    <div className="mb-6 grid gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 sm:grid-cols-[1fr_auto] sm:items-start sm:gap-4">
      <div className="min-w-0 space-y-3">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-500">
            Current objective
          </p>
          <p className="mt-1 text-sm leading-relaxed text-white">{workspace.currentObjective}</p>
        </div>
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-500">
            Next action
          </p>
          <p className="mt-1 text-sm leading-relaxed text-zinc-400">{workspace.nextAction}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
        <span className="rounded-full border border-exist-accent/25 bg-exist-accent/8 px-2.5 py-0.5 text-xs font-medium text-exist-accent">
          {modeLabel(workspace.currentMode)}
        </span>
        <div className="flex gap-3 text-[11px] text-zinc-500">
          <span>
            Build <span className="font-mono text-zinc-400">{workspace.buildReadiness}%</span>
          </span>
          <span>
            Launch <span className="font-mono text-zinc-400">{workspace.launchReadiness}%</span>
          </span>
        </div>
      </div>
    </div>
  )
}
