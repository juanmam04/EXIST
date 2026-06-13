import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { PublicLayout } from '../components/layout/PublicLayout'
import { useThinkSpace } from '../hooks/useThinkSpace'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { useIdeasContext } from '../context/IdeasContext'
import { buildIdeaFromThinkConversation } from '../lib/ideaFromThink'
import { savePendingIdeaSourceId } from '../lib/pendingIdea'
import { ThinkChatBox } from '../components/think/ThinkChatBox'
import { EvolvingIdeaPanel } from '../components/think/EvolvingIdeaPanel'
import { useTranslation } from 'react-i18next'

export function ThinkPage() {
  const { t } = useTranslation()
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

  const [input, setInput] = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [savedIdeaId, setSavedIdeaId] = useState<string | null>(null)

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
      const idea = createIdea(data)
      setSavedIdeaId(idea.id)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 4000)
    })
  }

  const handleTurnIntoBuild = () => {
    prepareBuild()
    if (savedIdeaId) savePendingIdeaSourceId(savedIdeaId)
    if (isAuthenticated) {
      navigate('/app/builds/new', { state: { sourceIdeaId: savedIdeaId ?? undefined } })
    } else {
      navigate('/signin', { state: { from: '/think' } })
    }
  }

  const isReady = readiness === 'ready'

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-3xl flex-col px-4 py-8 sm:px-5 sm:py-10">
        <header className="mb-6 text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-muted">
            {t('think.space')}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {t('think.title')}
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-exist-muted">
            {t('think.subtitle')}
          </p>
          {isAuthenticated && (
            <Link
              to="/app/ideas"
              className="mt-3 inline-block text-sm text-exist-accent hover:underline"
            >
              {t('think.myIdeasCta')}
            </Link>
          )}
        </header>

        {sessionRestored && hasMessages && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-exist-border bg-exist-surface/60 px-3 py-2">
            <p className="text-xs text-zinc-400">{t('think.resumeBanner')}</p>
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
          placeholder={t('think.placeholder')}
        />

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
                {isReady ? t('think.statusReady') : t('think.statusThinking')}
              </span>
              {saveSuccess && (
                <span className="text-xs text-emerald-400">{t('think.savedToIdeas')}</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {hasMessages && (
                <Button variant="ghost" size="sm" onClick={reset}>
                  {t('think.newChat')}
                </Button>
              )}
              {!isReady ? (
                <Button size="sm" variant="secondary" onClick={markReady} disabled={!hasMessages}>
                  {t('think.markReady')}
                </Button>
              ) : (
                <Button size="sm" variant="ghost" onClick={markDrafting}>
                  {t('think.keepThinking')}
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={handleSaveIdea} disabled={!hasMessages}>
                {t('think.saveIdea')}
              </Button>
              {isAuthenticated && (
                <Button size="sm" variant="ghost" onClick={() => navigate('/app/ideas')}>
                  {t('nav.myIdeas')}
                </Button>
              )}
              <Button size="sm" onClick={handleTurnIntoBuild} disabled={!hasMessages}>
                {t('think.turnIntoBuild')}
              </Button>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-zinc-600">
          {t('think.freeNote')}
        </p>
      </div>
    </PublicLayout>
  )
}
