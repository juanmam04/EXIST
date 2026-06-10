import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { PublicLayout } from '../components/layout/PublicLayout'
import { useThinkSpace } from '../hooks/useThinkSpace'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
<<<<<<< HEAD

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
=======
import { useIdeasContext } from '../context/IdeasContext'
import { buildIdeaFromThinkConversation } from '../lib/ideaFromThink'
import { ThinkChatBox } from '../components/think/ThinkChatBox'
import { EvolvingIdeaPanel } from '../components/think/EvolvingIdeaPanel'

export function ThinkPage() {
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAuth()
  const { createIdea } = useIdeasContext()
  const {
    messages,
    loading,
    assessing,
    validationError,
    lastRefinedIdea,
    ideaDraft,
    buildReady,
    betterAngle,
    weakAssumptions,
    readiness,
    hasMessages,
    sessionRestored,
    dismissSessionRestored,
    sendMessage,
    cancelReasoning,
    clearValidationError,
    markReady,
    markDrafting,
    prepareBuild,
    reset,
  } = useThinkSpace()
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83

  const [input, setInput] = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)

  const requireAuth = (action: () => void) => {
    if (!isAuthenticated) {
      navigate('/signin', { state: { from: '/think' } })
      return
    }
    action()
  }

<<<<<<< HEAD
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
=======
  const handleSend = () => {
    const text = input.trim()
    if (!text || loading || assessing) return
    void sendMessage(text).then((restored) => {
      if (restored) setInput(restored)
      else setInput('')
    })
  }

  const handleCancel = () => {
    const restored = cancelReasoning()
    if (restored) setInput(restored)
  }

  const handleSaveIdea = () => {
    requireAuth(() => {
      if (!hasMessages) return
      const data = buildIdeaFromThinkConversation(messages, user?.id ?? null)
      if (readiness === 'ready') data.status = 'ready_to_build'
      createIdea(data)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 4000)
    })
  }

  const handleTurnIntoBuild = () => {
    prepareBuild()
    if (isAuthenticated) navigate('/app/builds/new')
    else navigate('/signin', { state: { from: '/think' } })
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
  }

  const isReady = readiness === 'ready'

  return (
    <PublicLayout>
<<<<<<< HEAD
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
=======
      <div className="mx-auto flex max-w-3xl flex-col px-4 py-8 sm:px-5 sm:py-10">
        <header className="mb-6 text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-muted">
            Think Space
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Encontrá tu idea
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-exist-muted">
            Un co-founder en chat. Te hace las preguntas que importan, conecta los puntos, y te ayuda
            a llegar a algo real — aunque empieces con un hola o un dolor a medias.
          </p>
        </header>
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83

        {sessionRestored && hasMessages && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-exist-border bg-exist-surface/60 px-3 py-2">
            <p className="text-xs text-zinc-400">Retomamos tu charla anterior</p>
            <button
              type="button"
              onClick={dismissSessionRestored}
              className="text-xs text-zinc-500 hover:text-white"
            >
              Ok
            </button>
          </div>
        )}

        <EvolvingIdeaPanel
          ideaDraft={ideaDraft}
          refinedIdea={lastRefinedIdea}
          buildReady={buildReady}
          betterAngle={betterAngle}
          weakAssumptions={weakAssumptions}
        />

        <ThinkChatBox
          messages={messages}
          loading={loading}
          assessing={assessing}
          validationError={validationError}
          input={input}
          onInputChange={(value) => {
            setInput(value)
            clearValidationError()
          }}
          onSend={handleSend}
          onCancel={handleCancel}
          placeholder="Escribí lo que estés pensando — puede estar incompleto"
        />

        {/* Actions */}
        <div className="mt-4 rounded-xl border border-exist-border bg-exist-surface/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                  isReady
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-zinc-600/40 text-zinc-500'
                }`}
              >
                {isReady ? 'Ready to build' : 'Thinking'}
              </span>
              {saveSuccess && (
                <span className="text-xs text-emerald-400">Saved to My Ideas</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {hasMessages && (
                <Button variant="ghost" size="sm" onClick={reset}>
                  New chat
                </Button>
              )}
              {!isReady ? (
                <Button size="sm" variant="secondary" onClick={markReady} disabled={!hasMessages}>
                  Mark as ready
                </Button>
              ) : (
                <Button size="sm" variant="ghost" onClick={markDrafting}>
                  Keep thinking
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={handleSaveIdea} disabled={!hasMessages}>
                Save idea
              </Button>
              {isAuthenticated && (
                <Button size="sm" variant="ghost" onClick={() => navigate('/ideas')}>
                  My Ideas
                </Button>
              )}
              <Button size="sm" onClick={handleTurnIntoBuild} disabled={!hasMessages}>
                Turn into Build
              </Button>
            </div>
          </div>
<<<<<<< HEAD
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
=======
        </div>

        <p className="mt-4 text-center text-xs text-zinc-600">
          Think for free. Build when you&apos;re ready.
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
        </p>
      </div>
    </PublicLayout>
  )
}
