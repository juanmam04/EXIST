import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { PublicLayout } from '../components/layout/PublicLayout'
import { useThinkSpace } from '../hooks/useThinkSpace'
import { THINK_MODES } from '../lib/mockThinkSpace'
import type { ThinkMode } from '../types/think'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'

function ThinkResponsePanel({
  critique,
  betterAngle,
  weakAssumptions,
  nextQuestion,
  refinedIdea,
  onSaveIdea,
  onCreateBuild,
  showSave,
}: {
  critique: string
  betterAngle: string
  weakAssumptions: string[]
  nextQuestion: string
  refinedIdea: string
  onSaveIdea?: () => void
  onCreateBuild: () => void
  showSave: boolean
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
      <div className="flex flex-wrap gap-2">
        {showSave && onSaveIdea && (
          <Button variant="secondary" onClick={onSaveIdea}>
            View in My Ideas
          </Button>
        )}
        <Button onClick={onCreateBuild}>Turn into Build</Button>
      </div>
      <p className="text-xs text-zinc-600">Refined: {refinedIdea}</p>
    </div>
  )
}

export function ThinkPage() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { messages, loading, error, activeIdea, ideaId, sendMessage, prepareBuild } = useThinkSpace()
  const [input, setInput] = useState('')
  const [activeMode, setActiveMode] = useState<ThinkMode>('improve')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void sendMessage(input, activeMode)
    setInput('')
  }

  const handleCreateBuild = () => {
    const { text, ideaId: id } = prepareBuild()
    if (!isAuthenticated) {
      navigate('/signup')
      return
    }
    navigate('/app/builds/new', { state: { pendingIdea: text, ideaId: id } })
  }

  const handleViewIdea = () => {
    if (ideaId) navigate(`/app/ideas/${ideaId}`)
    else if (isAuthenticated) navigate('/app/ideas')
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
        <div className="mb-8 text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-muted">Think</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Think with EXIST
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-exist-muted sm:text-base">
            Free thinking space — pressure-test ideas before you commit to a Build.
          </p>
          {isAuthenticated && (
            <Link to="/app/ideas" className="mt-3 inline-block text-sm text-exist-accent hover:underline">
              My Ideas →
            </Link>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mb-4">
          <label className="text-[10px] uppercase tracking-wider text-zinc-500">
            What are you thinking about building?
          </label>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={3}
            placeholder="I want to build a habit app for founders who ship daily…"
            className="mt-2 w-full resize-none rounded-xl border border-exist-border bg-exist-surface px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/40 focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {THINK_MODES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveMode(id)}
                className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                  activeMode === id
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
          {!isAuthenticated && (
            <p className="mt-2 text-xs text-zinc-600">
              Sign in to save ideas automatically to My Ideas.
            </p>
          )}
        </form>

        {activeIdea && (
          <p className="mb-4 text-xs text-emerald-400/90">
            Saving to: {activeIdea.title}
          </p>
        )}

        <div className="space-y-4">
          {messages.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="rounded-xl border border-exist-border bg-white/[0.02] px-4 py-3 text-sm text-zinc-300">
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
                onCreateBuild={handleCreateBuild}
                onSaveIdea={handleViewIdea}
                showSave={isAuthenticated && Boolean(ideaId)}
              />
            ) : null,
          )}
        </div>

        <p className="mt-8 text-center text-xs text-zinc-600">
          EXIST responds as product strategist, brutal cofounder, and execution coach — powered by AI.
        </p>
      </div>
    </PublicLayout>
  )
}
