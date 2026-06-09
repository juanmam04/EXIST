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
import { ThinkChatBox } from '../components/think/ThinkChatBox'

export function ThinkPage() {
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAuth()
  const { createIdea } = useIdeasContext()
  const {
    messages,
    loading,
    assessing,
    validationError,
    readiness,
    hasMessages,
    sendMessage,
    cancelReasoning,
    clearValidationError,
    markReady,
    markDrafting,
    prepareBuild,
    reset,
  } = useThinkSpace()

  const [input, setInput] = useState('')
  const [activeMode, setActiveMode] = useState<ThinkMode>('improve')
  const [saveSuccess, setSaveSuccess] = useState(false)

  const requireAuth = (action: () => void) => {
    if (!isAuthenticated) {
      navigate('/signin', { state: { from: '/think' } })
      return
    }
    action()
  }

  const handleSend = () => {
    const text = input.trim()
    if (!text || loading || assessing) return
    void sendMessage(text, activeMode).then((restored) => {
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
  }

  const isReady = readiness === 'ready'

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-3xl flex-col px-4 py-8 sm:px-5 sm:py-10">
        <header className="mb-6 text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-muted">
            Think Space
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Think with EXIST
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-exist-muted">
            Chat through your idea. Save it when it&apos;s worth keeping. Build when you&apos;re
            ready.
          </p>
        </header>

        {/* Mode lenses */}
        <div className="mb-3 flex flex-wrap justify-center gap-2">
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
          placeholder="What are you thinking about building?"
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
        </div>

        <p className="mt-4 text-center text-xs text-zinc-600">
          Think for free. Build when you&apos;re ready.
        </p>
      </div>
    </PublicLayout>
  )
}
