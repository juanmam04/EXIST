import { Link, useNavigate } from 'react-router-dom'
import type { Idea } from '../../types/idea'
import { truncate } from '../../lib/truncate'
import { IdeaStatusBadge } from './IdeaStatusBadge'
import { Button } from '../ui/Button'

interface IdeaCardProps {
  idea: Idea
  onArchive: (id: string) => void
}

export function IdeaCard({ idea, onArchive }: IdeaCardProps) {
  const navigate = useNavigate()
  const date = new Date(idea.updatedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  const readiness =
    idea.status === 'ready_to_build'
      ? 'Ready'
      : idea.status === 'refined'
        ? 'Getting close'
        : idea.status === 'converted'
          ? 'Built'
          : null

  return (
    <article className="group flex flex-col rounded-xl border border-exist-border bg-exist-surface/50 p-6 transition-colors duration-200 hover:border-zinc-600">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-medium text-white">{idea.title}</h3>
          <p className="mt-1 text-sm text-exist-muted">Updated {date}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <IdeaStatusBadge status={idea.status} />
          {idea.status === 'converted' && (
            <span className="rounded-full border border-exist-accent/25 px-2 py-0.5 text-[10px] text-exist-accent">
              Converted
            </span>
          )}
        </div>
      </div>

      <p className="mb-4 flex-1 text-sm leading-relaxed text-zinc-400">
        {truncate(idea.summary || idea.rawText, 140)}
      </p>

      <div className="mb-4 flex flex-wrap gap-2 text-[10px]">
        {idea.productType && (
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-zinc-400">
            {idea.productType}
          </span>
        )}
        {idea.targetUser && (
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-zinc-400">
            {truncate(idea.targetUser, 40)}
          </span>
        )}
        {(idea.market || idea.country) && (
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-zinc-400">
            {[idea.market, idea.country].filter(Boolean).join(' · ')}
          </span>
        )}
        {readiness && (
          <span className="rounded-full border border-emerald-500/20 px-2 py-0.5 text-emerald-300">
            {readiness}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link to={`/ideas/${idea.id}`} className="flex-1">
          <Button variant="secondary" className="w-full">
            Open idea
          </Button>
        </Link>
        <Button
          variant="ghost"
          size="sm"
          className="flex-1 text-xs"
          onClick={() => navigate(`/ideas/${idea.id}?continue=1`)}
        >
          Continue thinking
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="flex-1 text-xs"
          onClick={() => navigate(`/ideas/${idea.id}?refine=1`)}
        >
          Generate Build Plan
        </Button>
        {idea.status !== 'converted' && (
          <Button
            variant="ghost"
            size="sm"
            className="flex-1 text-xs"
            onClick={() => navigate(`/ideas/${idea.id}/build`)}
          >
            Turn into Build
          </Button>
        )}
        {idea.status !== 'archived' && idea.status !== 'converted' && (
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-zinc-500 hover:text-zinc-300"
            onClick={() => onArchive(idea.id)}
          >
            Archive
          </Button>
        )}
      </div>
    </article>
  )
}
