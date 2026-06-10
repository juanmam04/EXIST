<<<<<<< HEAD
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
=======
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { useIdea } from '../hooks/useIdea'
import { useThinker } from '../hooks/useThinker'
import { IdeaStatusBadge } from '../components/ideas/IdeaStatusBadge'
import { RefinedIdeaPanel } from '../components/ideas/RefinedIdeaPanel'
import { Button } from '../components/ui/Button'
import type { RefinedIdeaOutput } from '../types/idea'
import { ThinkAnalysisPanel } from '../components/think/ThinkWorkspace'
import { THINK_MODES } from '../lib/mockThinkSpace'
import { onEnterSubmit } from '../lib/onEnterSubmit'
import type { ThinkMode } from '../types/think'

function DetailSection({ label, children }: { label: string; children: React.ReactNode }) {
  if (!children || (typeof children === 'string' && !children.trim())) return null
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</p>
      <div className="mt-1 text-sm leading-relaxed text-zinc-300">{children}</div>
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
    </div>
  )
}

export function IdeaDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
<<<<<<< HEAD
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
=======
  const [searchParams] = useSearchParams()
  const thinkRef = useRef<HTMLDivElement>(null)
  const {
    idea,
    loading,
    updateIdea,
    archiveIdea,
    generateRefined,
    saveRefinedVersion,
  } = useIdea(id)

  const handleUpdate = useCallback(
    (data: Parameters<typeof updateIdea>[0]) => {
      updateIdea(data)
    },
    [updateIdea],
  )

  const {
    draft,
    setDraft,
    analysis,
    revisions,
    loading: thinking,
    assessing,
    validationError,
    refine,
    cancelRefine,
    applyRefinedToDraft,
    saveDraft,
  } = useThinker(idea, handleUpdate)

  const [activeMode, setActiveMode] = useState<ThinkMode>('improve')
  const [focusNote, setFocusNote] = useState('')
  const [refined, setRefined] = useState<RefinedIdeaOutput | null>(null)
  const [refining, setRefining] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  useEffect(() => {
    if (searchParams.get('continue') === '1' && thinkRef.current) {
      thinkRef.current.scrollIntoView({ behavior: 'smooth' })
    }
    if (searchParams.get('refine') === '1' && idea) {
      void handleGenerateRefined()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, idea?.id])

  const handleGenerateRefined = async () => {
    if (!id) return
    setRefining(true)
    try {
      const result = await generateRefined()
      setRefined(result)
    } finally {
      setRefining(false)
    }
  }

  const handleRefine = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (thinking || assessing || !draft.trim()) return
    void refine(activeMode, focusNote).then((restored) => {
      setFocusNote(restored ?? '')
    })
  }

  const handleCancelRefine = () => {
    const restored = cancelRefine()
    if (restored) setFocusNote(restored)
  }

  const isRefineBusy = thinking || assessing
  const canRefine = !isRefineBusy && draft.trim().length > 0

  const handleMarkReady = () => {
    updateIdea({ status: 'ready_to_build' })
    setSaveSuccess(true)
    setTimeout(() => setSaveSuccess(false), 3000)
  }

  const handleSaveRefined = () => {
    if (!refined) return
    updateIdea({
      title: refined.title,
      summary: refined.oneLineConcept,
      targetUser: refined.targetUser,
      problem: refined.problem,
      productType: refined.productType,
      mvpSummary: refined.mvp,
      phaseTwoSummary: refined.phase2,
      risks: refined.risks,
      monetization: refined.monetization,
      firstUsers: refined.firstUsers,
      status: 'ready_to_build',
    })
    setSaveSuccess(true)
    setTimeout(() => setSaveSuccess(false), 3000)
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-4xl px-5 py-16 text-center text-exist-muted">
          Loading idea…
        </div>
      </AppLayout>
    )
  }

  if (!idea) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-4xl px-5 py-16 text-center">
          <p className="text-exist-muted">Idea not found.</p>
          <Link to="/ideas" className="mt-4 inline-block text-sm text-exist-accent hover:underline">
            ← My Ideas
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
          </Link>
        </div>
      </AppLayout>
    )
  }

<<<<<<< HEAD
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
=======
  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-6 sm:py-14">
        <Link
          to="/ideas"
          className="inline-flex text-sm text-exist-muted transition-colors hover:text-white"
        >
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
          ← My Ideas
        </Link>

        <header className="mt-6 mb-8">
<<<<<<< HEAD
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
=======
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-muted">
                Idea workspace
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {idea.title}
              </h1>
            </div>
            <IdeaStatusBadge status={idea.status} />
          </div>
          {idea.summary && (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-exist-muted">{idea.summary}</p>
          )}
        </header>

        <div className="mb-10 grid gap-6 rounded-xl border border-exist-border bg-exist-surface/30 p-6 sm:grid-cols-2">
          <DetailSection label="Original thought">{idea.rawText}</DetailSection>
          <DetailSection label="Problem">{idea.problem}</DetailSection>
          <DetailSection label="Target user">{idea.targetUser}</DetailSection>
          <DetailSection label="Product type">{idea.productType}</DetailSection>
          <DetailSection label="Market / country">
            {[idea.market, idea.country].filter(Boolean).join(' · ') || null}
          </DetailSection>
          <DetailSection label="Monetization">{idea.monetization}</DetailSection>
          <DetailSection label="Risks">
            {idea.risks.length ? (
              <ul className="space-y-0.5">
                {idea.risks.map((r) => (
                  <li key={r}>· {r}</li>
                ))}
              </ul>
            ) : null}
          </DetailSection>
          <DetailSection label="Weak assumptions">
            {idea.assumptions.length ? (
              <ul className="space-y-0.5">
                {idea.assumptions.map((a) => (
                  <li key={a}>· {a}</li>
                ))}
              </ul>
            ) : null}
          </DetailSection>
          <DetailSection label="MVP concept">{idea.mvpSummary}</DetailSection>
          <DetailSection label="Phase 2 concept">{idea.phaseTwoSummary}</DetailSection>
          <DetailSection label="First users strategy">{idea.firstUsers}</DetailSection>
        </div>

        <div className="mb-8 flex flex-wrap gap-2">
          <Button onClick={() => void handleGenerateRefined()} disabled={refining}>
            {refining ? 'Generating…' : 'Generate structured idea'}
          </Button>
          {idea.status !== 'ready_to_build' && idea.status !== 'converted' && (
            <Button variant="secondary" onClick={handleMarkReady}>
              Mark as ready
            </Button>
          )}
          <Button
            variant={idea.status === 'ready_to_build' ? 'primary' : 'ghost'}
            onClick={() => navigate(`/ideas/${idea.id}/build`)}
          >
            Turn into Build
          </Button>
          {idea.status !== 'archived' && (
            <Button
              variant="ghost"
              onClick={() => {
                archiveIdea()
                navigate('/ideas')
              }}
            >
              Archive
            </Button>
          )}
        </div>

        {saveSuccess && (
          <p className="mb-4 text-sm text-emerald-400">Refined version saved.</p>
        )}

        {refined && (
          <div className="mb-10">
            <RefinedIdeaPanel
              refined={refined}
              loading={refining}
              onSaveRefined={handleSaveRefined}
              onReplace={() => {
                saveRefinedVersion(refined, 'replace')
                setSaveSuccess(true)
                setTimeout(() => setSaveSuccess(false), 3000)
              }}
              onSaveAsNew={() => {
                const created = saveRefinedVersion(refined, 'new')
                navigate(`/ideas/${created.id}`)
              }}
              onTurnIntoBuild={() => navigate(`/ideas/${idea.id}/build`)}
            />
          </div>
        )}

        <div ref={thinkRef} className="mb-8">
          <h2 className="text-lg font-medium text-white">Refine this idea</h2>
          <p className="mt-1 text-sm text-exist-muted">
            Edit your draft and pressure-test it. You decide when it&apos;s ready — this is not a
            chat.
          </p>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={saveDraft}
                rows={6}
                className="w-full resize-none rounded-xl border border-exist-border bg-exist-surface px-4 py-3 text-sm leading-relaxed text-white placeholder:text-zinc-600 focus:border-exist-accent/40 focus:outline-none"
                onKeyDown={(e) => onEnterSubmit(e, () => handleRefine(), { disabled: !canRefine })}
              />
              <div className="flex flex-wrap gap-2">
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
              <form onSubmit={handleRefine} className="flex flex-col gap-3">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    value={focusNote}
                    onChange={(e) => setFocusNote(e.target.value)}
                    placeholder="Optional focus…"
                    className="flex-1 rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/40 focus:outline-none"
                    onKeyDown={(e) => onEnterSubmit(e, () => handleRefine(), { disabled: !canRefine })}
                  />
                  {isRefineBusy ? (
                    <Button type="button" variant="secondary" onClick={handleCancelRefine}>
                      Cancel
                    </Button>
                  ) : (
                    <Button type="submit" disabled={!canRefine}>
                      Refine
                    </Button>
                  )}
                </div>
                {validationError && (
                  <p className="text-sm text-red-400">{validationError}</p>
                )}
              </form>
              {revisions.length > 0 && (
                <p className="text-xs text-zinc-600">
                  {revisions.length} refinement{revisions.length !== 1 ? 's' : ''} applied
                </p>
              )}
            </div>
            <ThinkAnalysisPanel
              analysis={analysis}
              loading={thinking}
              assessing={assessing}
              onApplyRefined={analysis ? applyRefinedToDraft : undefined}
              onCancel={handleCancelRefine}
            />
          </div>
        </div>

        <p className="mt-8 text-center text-xs text-zinc-600">
          Continue refining for free. Build when you mark the idea as ready.
        </p>
>>>>>>> 0b8b88049ffc5b797f98f54917119975fba3bf83
      </div>
    </AppLayout>
  )
}
