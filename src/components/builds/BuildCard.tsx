import { Link } from 'react-router-dom'
import type { Build } from '../../types/build'
import { truncate } from '../../lib/truncate'
import { BuildStageBadge } from '../build/BuildStageBadge'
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
  const { workspace } = build

  return (
    <article className="group flex flex-col rounded-xl border border-exist-border bg-exist-surface/50 p-6 transition-colors duration-200 hover:border-zinc-600">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-medium text-white">{build.name}</h3>
          <p className="mt-1 text-sm text-exist-muted">Updated {date}</p>
        </div>
        <BuildStageBadge stage={workspace.stage} />
      </div>

      <p className="mb-4 flex-1 text-sm leading-relaxed text-zinc-400">
        {truncate(build.originalIdea, 120)}
      </p>

      <p className="mb-4 text-xs text-zinc-500">
        <span className="text-zinc-400">Next:</span> {truncate(workspace.nextAction, 60)}
      </p>

      <div className="mb-5 grid grid-cols-3 gap-2 text-[10px]">
        <div>
          <p className="text-exist-muted">Momentum</p>
          <p className="font-mono text-xs text-zinc-400">{workspace.scores.shippingMomentum}</p>
        </div>
        <div>
          <p className="text-exist-muted">Clarity</p>
          <p className="font-mono text-xs text-zinc-400">{workspace.scores.clarity}</p>
        </div>
        <div>
          <p className="text-exist-muted">Launch</p>
          <p className="font-mono text-xs text-zinc-400">{workspace.scores.launchReadiness}</p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {workspace.github.status === 'connected' && (
          <span className="rounded-full border border-emerald-500/25 px-2 py-0.5 text-[10px] text-emerald-300">
            Repo
          </span>
        )}
        {workspace.publicMeta.isPublic && (
          <span className="rounded-full border border-violet-500/25 px-2 py-0.5 text-[10px] text-violet-300">
            Public
          </span>
        )}
      </div>

      <Link to={`/app/builds/${build.id}`}>
        <Button variant="secondary" className="w-full">
          Open workspace
        </Button>
      </Link>
    </article>
  )
}
