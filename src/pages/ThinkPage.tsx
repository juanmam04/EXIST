import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { PublicLayout } from '../components/layout/PublicLayout'
import { useThinkSpace } from '../hooks/useThinkSpace'
import { THINK_MODES } from '../lib/mockThinkSpace'
import type { ThinkMode } from '../types/think'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { useIdeasContext } from '../context/IdeasContext'
import { buildIdeaFromThinkConversation } from '../lib/ideaFromThink'

function ThinkResponsePanel({
  critique,
  betterAngle,
  weakAssumptions,
  nextQuestion,
  refinedIdea,
  onSaveIdea,
  onGenerateSummary,
  onContinueThinking,
  onTurnIntoBuild,
  saveSuccess,
}: {
  critique: string
  betterAngle: string
  weakAssumptions: string[]
  nextQuestion: string
  refinedIdea: string
  onSaveIdea: () => void
  onGenerateSummary: () => void
  onContinueThinking: () => void
  onTurnIntoBuild: () => void
  saveSuccess: boolean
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
            <li key={a} className="text-sm text-zinc-400">
              · {a}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-wider text-zinc-500">Next question</p>
        <p className="mt-1 text-sm text-zinc-300">{nextQuestion}</p>
      </div>

      {saveSuccess && (
        <p className="text-sm font-medium text-emerald-400">Idea saved to My Ideas.</p>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <Button onClick={onSaveIdea}>Save idea</Button>
        <Button variant="secondary" onClick={onGenerateSummary}>
          Generate idea summary
        </Button>
        <Button variant="ghost" onClick={onContinueThinking}>
          Continue thinking
        </Button>
        <Button variant="ghost" onClick={onTurnIntoBuild}>
          Turn into Build
        </Button>
      </div>

      <p className="text-xs text-zinc-600">Refined: {refinedIdea}</p>
    </div>
  )
}

export function ThinkPage() {
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAuth()
  const { createIdea } = useIdeasContext()
  const { messages, loading, sendMessage, prepareBuild } = useThinkSpace()
  const [input, setInput] = useState('')
  const [activeMode, setActiveMode] = useState<ThinkMode>('improve')
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [showSummary, setShowSummary] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void sendMessage(input, activeMode)
    setInput('')
    setShowSummary(false)
  }

  const requireAuth = (action: () => void) => {
    if (!isAuthenticated) {
      navigate('/signin', { state: { from: '/think' } })
      return
    }
    action()
  }

  const handleSaveIdea = () => {
    requireAuth(() => {
      if (messages.length === 0) return
      const data = buildIdeaFromThinkConversation(messages, user?.id ?? null)
      createIdea(data)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 4000)
    })
  }

  const handleGenerateSummary = () => {
    setShowSummary(true)
  }

  const handleTurnIntoBuild = () => {
    prepareBuild()
    if (isAuthenticated) navigate('/app/builds/new')
    else navigate('/signin', { state: { from: '/think' } })
  }

  const lastResponse = [...messages].reverse().find((m) => m.response)?.response

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
        <div className="mb-8 text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-muted">Think</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Think with EXIST
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-exist-muted sm:text-base">
            Explore ideas, pressure-test them, and save the ones worth revisiting — without starting a
            Build.
          </p>
          <p className="mx-auto mt-2 text-xs text-zinc-600">Think for free. Build when you&apos;re ready.</p>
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
        </form>

        {showSummary && lastResponse && (
          <div className="mb-6 rounded-xl border border-violet-500/20 bg-violet-500/[0.06] p-5">
            <p className="text-[10px] uppercase tracking-wider text-violet-300">Idea summary</p>
            <p className="mt-2 text-sm font-medium text-white">{lastResponse.refinedIdea}</p>
            <p className="mt-3 text-sm text-zinc-400">{lastResponse.betterAngle}</p>
            <div className="mt-4 flex gap-2">
              <Button size="sm" onClick={handleSaveIdea}>
                Save idea
              </Button>
              {isAuthenticated && (
                <Button size="sm" variant="ghost" onClick={() => navigate('/ideas')}>
                  My Ideas
                </Button>
              )}
            </div>
          </div>
        )}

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
                onSaveIdea={handleSaveIdea}
                onGenerateSummary={handleGenerateSummary}
                onContinueThinking={() => setInput(m.response!.nextQuestion)}
                onTurnIntoBuild={handleTurnIntoBuild}
                saveSuccess={saveSuccess}
              />
            ) : null,
          )}
        </div>

        {messages.length > 0 && (
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button variant="secondary" size="sm" onClick={handleSaveIdea}>
              Save idea
            </Button>
            {isAuthenticated && (
              <Button variant="ghost" size="sm" onClick={() => navigate('/ideas')}>
                My Ideas
              </Button>
            )}
          </div>
        )}

        <p className="mt-8 text-center text-xs text-zinc-600">
          EXIST responds as product strategist, brutal cofounder, execution coach, growth thinker, and
          technical planner. Ideas stay in My Ideas until you choose to build.
        </p>
      </div>
    </PublicLayout>
  )
}
