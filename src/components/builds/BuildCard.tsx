import { Link } from 'react-router-dom'
import type { Build } from '../../types/build'
import { truncate } from '../../lib/truncate'
import { modeLabel } from '../build/WorkspaceTabs'
import { Button } from '../ui/Button'

interface BuildCardProps {
  build: Build
}

export function BuildCard({ build }: BuildCardProps) {
  const date = new Date(build.updatedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <article className="group flex flex-col rounded-xl border border-exist-border bg-exist-surface/50 p-6 transition-colors duration-200 hover:border-zinc-600">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-medium text-white">{build.name}</h3>
          <p className="mt-1 text-sm text-exist-muted">Updated {date}</p>
        </div>
        <span className="shrink-0 rounded-full border border-exist-accent/20 bg-exist-accent/5 px-2.5 py-0.5 text-xs text-exist-accent">
          {modeLabel(build.workspace.currentMode)}
        </span>
      </div>

      <p className="mb-4 flex-1 text-sm leading-relaxed text-zinc-400">
        {truncate(build.originalIdea, 120)}
      </p>

      <p className="mb-4 text-xs text-zinc-500">
        <span className="text-zinc-400">Next:</span> {truncate(build.workspace.nextAction, 60)}
      </p>

      <div className="mb-5 grid grid-cols-2 gap-3">
        <div>
          <p className="text-[10px] text-exist-muted">Build</p>
          <p className="font-mono text-xs text-zinc-400">{build.workspace.buildReadiness}%</p>
        </div>
        <div>
          <p className="text-[10px] text-exist-muted">Launch</p>
          <p className="font-mono text-xs text-zinc-400">{build.workspace.launchReadiness}%</p>
        </div>
      </div>

      <Link to={`/app/builds/${build.id}`}>
        <Button variant="secondary" className="w-full">
          Open workspace
        </Button>
      </Link>
    </article>
  )
}
