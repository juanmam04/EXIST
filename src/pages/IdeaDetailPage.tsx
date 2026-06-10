import { Link, useNavigate, useParams } from 'react-router-dom'
import { useState } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { useThinkSpace } from '../hooks/useThinkSpace'
import { THINK_MODES } from '../lib/mockThinkSpace'
import type { ThinkMode } from '../types/think'
import { Button } from '../components/ui/Button'

function ThinkResponsePanel({
  critique,
  betterAngle,
  weakAssumptions,
  nextQuestion,
  refinedIdea,
}: {
  critique: string
  betterAngle: string
  weakAssumptions: string[]
  nextQuestion: string
  refinedIdea: string
}) {
  return (
    <div className="rounded-xl border border-exist-accent/15 bg-exist-accent/[0.04] p-5 space-y-4">
      <div>
        <p className="text-[10px] uppercase tracking-wider text-exist-accent">Direct critique</p>
        <p className="mt-1 text-sm leading-relaxed text-white">{critique}</p>
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-wider text-zinc-500">Better angle</p>
        <p className="mt-1 text-sm text-zinc-300">{betterAngle}</p>
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-wider text-zinc-500">Weak assumptions</p>
        <ul className="mt-1 space-y-1">
          {weakAssumptions.map((a) => (
            <li key={a} className="text-sm text-zinc-400">· {a}</li>
          ))}
        </ul>
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-wider text-zinc-500">Next question</p>
        <p className="mt-1 text-sm text-zinc-300">{nextQuestion}</p>
      </div>
      <p className="text-xs text-zinc-600">Refined: {refinedIdea}</p>
    </div>
  )
}

export function IdeaDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { messages, loading, error, activeIdea, lastRefinedIdea, sendMessage, prepareBuild } =
    useThinkSpace(id)

  const [input, setInput] = useState('')
  const [activeMode, setActiveMode] = useState<ThinkMode>('improve')

  if (!id || !activeIdea) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-3xl px-6 py-24 text-center">
          <p className="text-exist-muted">Idea not found.</p>
          <Link to="/app/ideas" className="mt-4 inline-block text-sm text-exist-accent">
            Back to My Ideas
          </Link>
        </div>
      </AppLayout>
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void sendMessage(input, activeMode)
    setInput('')
  }

  const handleTurnIntoBuild = () => {
    const { text, ideaId } = prepareBuild()
    navigate('/app/builds/new', { state: { pendingIdea: text, ideaId } })
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl px-5 py-10 sm:py-12">
        <Link to="/app/ideas" className="text-sm text-exist-muted hover:text-white">
          ← My Ideas
        </Link>

        <header className="mt-6 mb-8">
          <h1 className="text-2xl font-semibold text-white">{activeIdea.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">{activeIdea.refinedIdea}</p>
          {activeIdea.status === 'converted' && activeIdea.buildId && (
            <Link
              to={`/app/builds/${activeIdea.buildId}`}
              className="mt-3 inline-block text-sm text-exist-accent hover:underline"
            >
              View Build →
            </Link>
          )}
        </header>

        <div className="mb-6 flex flex-wrap gap-2">
          {activeIdea.status !== 'converted' && (
            <Button onClick={handleTurnIntoBuild}>Turn into Build</Button>
          )}
          <Link to="/think">
            <Button variant="secondary" size="sm">
              New Think session
            </Button>
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="mb-6">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={3}
            placeholder="Continue thinking…"
            className="w-full resize-none rounded-xl border border-exist-border bg-exist-surface px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/40 focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {THINK_MODES.map(({ id: modeId, label }) => (
              <button
                key={modeId}
                type="button"
                onClick={() => setActiveMode(modeId)}
                className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                  activeMode === modeId
                    ? 'border-exist-accent/40 bg-exist-accent/10 text-exist-accent'
                    : 'border-exist-border text-exist-muted hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <Button type="submit" className="mt-4" disabled={loading || !input.trim()}>
            {loading ? 'Thinking…' : 'Ask EXIST'}
          </Button>
          {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
        </form>

        <div className="space-y-4">
          {messages.map((m) =>
            m.role === 'user' ? (
              <div
                key={m.id}
                className="rounded-xl border border-exist-border bg-white/[0.02] px-4 py-3 text-sm text-zinc-300"
              >
                {m.content}
              </div>
            ) : m.response ? (
              <ThinkResponsePanel
                key={m.id}
                critique={m.response.critique}
                betterAngle={m.response.betterAngle}
                weakAssumptions={m.response.weakAssumptions}
                nextQuestion={m.response.nextQuestion}
                refinedIdea={m.response.refinedIdea}
              />
            ) : null,
          )}
        </div>

        {lastRefinedIdea && activeIdea.status !== 'converted' && (
          <div className="mt-8 rounded-xl border border-exist-border bg-exist-surface/20 p-4">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Latest refined idea</p>
            <p className="mt-2 text-sm text-zinc-300">{lastRefinedIdea}</p>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
