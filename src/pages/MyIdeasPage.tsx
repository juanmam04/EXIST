import { Link } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { Button } from '../components/ui/Button'
import { useIdeas } from '../context/IdeasContext'
import type { IdeaStatus } from '../types/idea'

const STATUS_LABEL: Record<IdeaStatus, string> = {
  thinking: 'Thinking',
  ready: 'Ready to build',
  converted: 'Converted',
}

const STATUS_COLOR: Record<IdeaStatus, string> = {
  thinking: 'text-zinc-400 border-zinc-600',
  ready: 'text-emerald-300 border-emerald-500/30',
  converted: 'text-exist-accent border-exist-accent/30',
}

export function MyIdeasPage() {
  const { ideas } = useIdeas()

  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl px-5 py-10 sm:py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-muted">Think</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              My Ideas
            </h1>
            <p className="mt-2 text-sm text-exist-muted">
              Future builds — pressure-tested before you commit to a Build.
            </p>
          </div>
          <Link to="/think">
            <Button size="sm">Think with EXIST</Button>
          </Link>
        </div>

        {ideas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-exist-border px-6 py-16 text-center">
            <p className="text-sm text-exist-muted">No ideas saved yet.</p>
            <p className="mt-2 text-sm text-zinc-500">
              Start in Think Space — your conversation will be saved here automatically.
            </p>
            <Link to="/think" className="mt-6 inline-block">
              <Button>Go to Think Space</Button>
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {ideas.map((idea) => (
              <li key={idea.id}>
                <Link
                  to={`/app/ideas/${idea.id}`}
                  className="block rounded-xl border border-exist-border bg-exist-surface/30 p-5 transition-colors hover:border-zinc-600"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h2 className="font-medium text-white">{idea.title}</h2>
                      <p className="mt-1 line-clamp-2 text-sm text-zinc-400">{idea.refinedIdea}</p>
                      <p className="mt-2 text-xs text-zinc-600">
                        {idea.messages.length} messages · Updated{' '}
                        {new Date(idea.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs ${STATUS_COLOR[idea.status]}`}
                    >
                      {STATUS_LABEL[idea.status]}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppLayout>
  )
}
