import { Link } from 'react-router-dom'
import type { ExploreBuild } from '../../lib/mockExplore'
import { BuildStageBadge } from '../build/BuildStageBadge'
import { truncate } from '../../lib/truncate'

interface ExploreBuildCardProps {
  build: ExploreBuild
}

export function ExploreBuildCard({ build }: ExploreBuildCardProps) {
  return (
    <Link
      to={`/p/${build.slug}`}
      className="group flex flex-col rounded-xl border border-exist-border bg-exist-surface/50 p-5 transition-colors hover:border-zinc-600"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-medium text-white group-hover:text-exist-accent">
            {build.name}
          </h3>
          <p className="mt-0.5 text-xs text-exist-muted">by {build.builder}</p>
        </div>
        <BuildStageBadge stage={build.stage} />
      </div>

      <p className="mb-4 flex-1 text-sm leading-relaxed text-zinc-400">
        {truncate(build.description, 120)}
      </p>

      <p className="mb-4 text-xs text-zinc-500">
        <span className="text-zinc-400">Latest:</span> {truncate(build.latestUpdate, 70)}
      </p>

      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="rounded-full border border-exist-border px-2 py-0.5 text-exist-muted">
          {build.followers} followers
        </span>
        {build.waitlistCount > 0 && (
          <span className="rounded-full border border-exist-border px-2 py-0.5 text-exist-muted">
            {build.waitlistCount} waitlist
          </span>
        )}
        {build.repoConnected && (
          <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
            Repo
          </span>
        )}
        {build.feedbackWanted && (
          <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-amber-200">
            Feedback wanted
          </span>
        )}
      </div>
    </Link>
  )
}
