import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { useIdea } from '../hooks/useIdea'
import { useThinker } from '../hooks/useThinker'
import { IdeaStatusBadge } from '../components/ideas/IdeaStatusBadge'
import { RefinedIdeaPanel } from '../components/ideas/RefinedIdeaPanel'
import { Button } from '../components/ui/Button'
import type { RefinedIdeaOutput } from '../types/idea'
import type { ThinkMode } from '../types/think'

const SUGGESTED_ACTIONS: { label: string; prompt: string; mode: ThinkMode }[] = [
  { label: 'Improve this idea', prompt: 'Improve this idea and make it sharper', mode: 'improve' },
  {
    label: 'Find weak assumptions',
    prompt: 'Kill weak assumptions in this idea',
    mode: 'killAssumptions',
  },
  { label: 'Generate MVP', prompt: 'Define the smallest real MVP for this idea', mode: 'toBuild' },
  {
    label: 'Generate Phase 2',
    prompt: 'What should phase 2 look like after MVP validation?',
    mode: 'improve',
  },
  {
    label: 'Generate business model',
    prompt: 'Suggest a realistic business model for this idea',
    mode: 'improve',
  },
  { label: 'Find first users', prompt: 'Find first users for this idea', mode: 'firstUsers' },
  {
    label: 'Compare with another idea',
    prompt: 'Compare this idea with a simpler alternative',
    mode: 'compare',
  },
  {
    label: 'Make this more ambitious',
    prompt: 'Make this idea more ambitious without losing focus',
    mode: 'bigIdea',
  },
]

function DetailSection({ label, children }: { label: string; children: React.ReactNode }) {
  if (!children || (typeof children === 'string' && !children.trim())) return null
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</p>
      <div className="mt-1 text-sm leading-relaxed text-zinc-300">{children}</div>
    </div>
  )
}

export function IdeaDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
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

  const { messages, loading: thinking, sendMessage, applySuggestedAction } = useThinker(
    idea,
    handleUpdate,
  )

  const [input, setInput] = useState('')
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void sendMessage(input)
    setInput('')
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
          </Link>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-6 sm:py-14">
        <Link
          to="/ideas"
          className="inline-flex text-sm text-exist-muted transition-colors hover:text-white"
        >
          ← My Ideas
        </Link>

        <header className="mt-6 mb-8">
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
            {refining ? 'Generating…' : 'Generate idea from this discussion'}
          </Button>
          <Button variant="secondary" onClick={() => navigate(`/ideas/${idea.id}/build`)}>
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
          <h2 className="text-lg font-medium text-white">Continue thinking with EXIST</h2>
          <p className="mt-1 text-sm text-exist-muted">
            Ask EXIST to improve, challenge, or strengthen this idea before you build.
          </p>

          <form onSubmit={handleSubmit} className="mt-4">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={3}
              placeholder="Ask EXIST to improve this idea, challenge it, or turn it into a stronger product…"
              className="w-full resize-none rounded-xl border border-exist-border bg-exist-surface px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/40 focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGESTED_ACTIONS.map(({ label, prompt, mode }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => applySuggestedAction(prompt, mode)}
                  className="rounded-full border border-exist-border px-3 py-1 text-xs text-exist-muted transition-colors hover:border-zinc-600 hover:text-white"
                >
                  {label}
                </button>
              ))}
            </div>
            <Button type="submit" className="mt-4" disabled={thinking || !input.trim()}>
              {thinking ? 'Thinking…' : 'Ask EXIST'}
            </Button>
          </form>
        </div>

        {messages.length > 0 && (
          <div className="space-y-4">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Conversation history</p>
            {messages.map((m) =>
              m.role === 'user' ? (
                <div
                  key={m.id}
                  className="rounded-xl border border-exist-border bg-white/[0.02] px-4 py-3 text-sm text-zinc-300"
                >
                  {m.content}
                </div>
              ) : m.response ? (
                <div
                  key={m.id}
                  className="rounded-xl border border-exist-accent/15 bg-exist-accent/[0.04] p-4 space-y-3"
                >
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-exist-accent">Critique</p>
                    <p className="mt-1 text-sm text-white">{m.response.critique}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-zinc-500">Better angle</p>
                    <p className="mt-1 text-sm text-zinc-300">{m.response.betterAngle}</p>
                  </div>
                  {m.response.weakAssumptions.length > 0 && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                        Weak assumptions
                      </p>
                      <ul className="mt-1 space-y-0.5">
                        {m.response.weakAssumptions.map((a) => (
                          <li key={a} className="text-sm text-zinc-400">
                            · {a}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : null,
            )}
          </div>
        )}

        <p className="mt-8 text-center text-xs text-zinc-600">
          Thinking and idea refinement are free. Build execution requires Builder when you&apos;re
          ready.
        </p>
      </div>
    </AppLayout>
  )
}
