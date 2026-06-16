import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { useIdea } from '../hooks/useIdea'
import { useThinkSpace } from '../hooks/useThinkSpace'
import { IdeaStatusBadge } from '../components/ideas/IdeaStatusBadge'
import { RefinedIdeaPanel } from '../components/ideas/RefinedIdeaPanel'
import { ThinkChatBox } from '../components/think/ThinkChatBox'
import { EvolvingIdeaPanel } from '../components/think/EvolvingIdeaPanel'
import { Button } from '../components/ui/Button'
import type { RefinedIdeaOutput } from '../types/idea'
import { ideaToBuildPrompt } from '../lib/ideaFromThink'
import { savePendingIdea, savePendingIdeaSourceId } from '../lib/pendingIdea'
import { useTranslation } from 'react-i18next'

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
  const { t } = useTranslation()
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

  const think = useThinkSpace(id)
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
      if (result) setRefined(result)
    } finally {
      setRefining(false)
    }
  }

  const handleSend = () => {
    const text = input.trim()
    if (!text || think.loading || think.assessing) return
    void think.sendMessage(text).then((restored) => {
      if (restored) setInput(restored)
      else setInput('')
    })
  }

  const handleCancel = () => {
    const restored = think.cancelReasoning()
    if (restored) setInput(restored)
  }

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

  const handleTurnIntoBuild = () => {
    if (!idea) return
    const prompt = ideaToBuildPrompt(idea)
    savePendingIdea(prompt)
    savePendingIdeaSourceId(idea.id)
    navigate('/app/builds/new', { state: { pendingIdea: prompt, sourceIdeaId: idea.id } })
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-4xl px-5 py-16 text-center text-exist-muted">
          {t('ideas.loadingIdea')}
        </div>
      </AppLayout>
    )
  }

  if (!idea) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-4xl px-5 py-16 text-center">
          <p className="text-exist-muted">{t('ideas.notFound')}</p>
          <Link to="/app/ideas" className="mt-4 inline-block text-sm text-exist-accent hover:underline">
            {t('ideas.backToIdeas')}
          </Link>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-6 sm:py-14">
        <Link
          to="/app/ideas"
          className="inline-flex text-sm text-exist-muted transition-colors hover:text-white"
        >
          {t('ideas.backToIdeas')}
        </Link>

        <header className="mt-6 mb-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-muted">
                {t('ideas.workspaceLabel')}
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
          {idea.status === 'converted' && idea.convertedBuildId && (
            <Link
              to={`/app/builds/${idea.convertedBuildId}/studio`}
              className="mt-3 inline-block text-sm text-exist-accent hover:underline"
            >
              {t('ideas.openStudio')}
            </Link>
          )}
        </header>

        <div className="mb-10 grid gap-6 rounded-xl border border-exist-border bg-exist-surface/30 p-6 sm:grid-cols-2">
          <DetailSection label={t('ideas.sections.originalThought')}>{idea.rawText}</DetailSection>
          <DetailSection label={t('ideas.sections.problem')}>{idea.problem}</DetailSection>
          <DetailSection label={t('ideas.sections.targetUser')}>{idea.targetUser}</DetailSection>
          <DetailSection label={t('ideas.sections.productType')}>{idea.productType}</DetailSection>
          <DetailSection label={t('ideas.sections.marketCountry')}>
            {[idea.market, idea.country].filter(Boolean).join(' · ') || null}
          </DetailSection>
          <DetailSection label={t('ideas.sections.monetization')}>{idea.monetization}</DetailSection>
          <DetailSection label={t('ideas.sections.risks')}>
            {idea.risks.length ? (
              <ul className="space-y-0.5">
                {idea.risks.map((r) => (
                  <li key={r}>· {r}</li>
                ))}
              </ul>
            ) : null}
          </DetailSection>
          <DetailSection label={t('ideas.sections.weakAssumptions')}>
            {idea.assumptions.length ? (
              <ul className="space-y-0.5">
                {idea.assumptions.map((a) => (
                  <li key={a}>· {a}</li>
                ))}
              </ul>
            ) : null}
          </DetailSection>
          <DetailSection label={t('ideas.sections.mvpConcept')}>{idea.mvpSummary}</DetailSection>
          <DetailSection label={t('ideas.sections.phase2Concept')}>{idea.phaseTwoSummary}</DetailSection>
          <DetailSection label={t('ideas.sections.firstUsers')}>{idea.firstUsers}</DetailSection>
        </div>

        <div className="mb-8 flex flex-wrap gap-2">
          <Button onClick={() => void handleGenerateRefined()} disabled={refining}>
            {refining ? t('ideas.generating') : t('ideas.generateRefined')}
          </Button>
          {idea.status !== 'ready_to_build' && idea.status !== 'converted' && (
            <Button variant="secondary" onClick={handleMarkReady}>
              {t('ideas.markAsReady')}
            </Button>
          )}
          {idea.status !== 'converted' && (
            <Button
              variant={idea.status === 'ready_to_build' ? 'primary' : 'ghost'}
              onClick={handleTurnIntoBuild}
            >
              {t('think.turnIntoBuild')}
            </Button>
          )}
          {idea.status !== 'archived' && (
            <Button
              variant="ghost"
              onClick={() => {
                archiveIdea()
                navigate('/app/ideas')
              }}
            >
              {t('ideas.archive')}
            </Button>
          )}
        </div>

        {saveSuccess && (
          <p className="mb-4 text-sm text-emerald-400">{t('ideas.updated')}</p>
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
                navigate(`/app/ideas/${created.id}`)
              }}
              onTurnIntoBuild={handleTurnIntoBuild}
            />
          </div>
        )}

        <div ref={thinkRef} className="mb-8">
          <h2 className="text-lg font-medium text-white">{t('think.continueThinking')}</h2>
          <p className="mt-1 text-sm text-exist-muted">
            {t('think.continueSubtitle')}
          </p>

          <div className="mt-6">
            <EvolvingIdeaPanel
              ideaDraft={think.ideaDraft}
              refinedIdea={think.lastRefinedIdea}
              buildReady={think.buildReady}
              betterAngle={think.betterAngle}
              weakAssumptions={think.weakAssumptions}
            />
            <ThinkChatBox
              messages={think.messages}
              loading={think.loading}
              assessing={think.assessing}
              validationError={think.validationError}
              input={input}
              onInputChange={(value) => {
                setInput(value)
                think.clearValidationError()
              }}
              onSend={handleSend}
              onCancel={handleCancel}
              placeholder={t('think.continuePlaceholder')}
            />
          </div>
        </div>

        <p className="mt-8 text-center text-xs text-zinc-600">
          {t('think.continueFreeNote')}
        </p>
      </div>
    </AppLayout>
  )
}
