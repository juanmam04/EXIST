import { useMemo, useRef, useState } from 'react'
import type { Build } from '../../../types/build'
import type { ExecutionBlueprint } from '../../../types/executionBlueprint'
import { resolveBuildBlueprint, syncBuildFromBlueprint } from '../../../lib/resolveBuildBlueprint'
import { generateExecutionBlueprint, GenerationError } from '../../../services/generateExecutionSystem'
import { ProjectNamePicker } from '../ProjectNamePicker'
import { Button } from '../../ui/Button'
import { ShareProgressPanel } from '../../builds/ShareProgressPanel'
import {
  BlueprintCard,
  BlueprintCollapsible,
  BlueprintField,
  BlueprintList,
} from './BlueprintCard'
import { useTranslation } from 'react-i18next'

const STAGE_STYLES: Record<ExecutionBlueprint['stage'], string> = {
  idea: 'border-zinc-600/50 bg-zinc-500/10 text-zinc-300',
  planning: 'border-exist-accent/30 bg-exist-accent/10 text-exist-accent',
  building: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
  launching: 'border-violet-500/30 bg-violet-500/10 text-violet-200',
}

interface BuildBlueprintExperienceProps {
  build: Build
  onNameChange: (name: string) => void
  onBlueprintUpdate: (build: Build) => void
}

export function BuildBlueprintExperience({
  build,
  onNameChange,
  onBlueprintUpdate,
}: BuildBlueprintExperienceProps) {
  const { t } = useTranslation()
  const blueprint = resolveBuildBlueprint(build)
  const actionsRef = useRef<HTMLDivElement>(null)
  const [regenerating, setRegenerating] = useState(false)
  const [regenError, setRegenError] = useState<string | null>(null)
  const [checked, setChecked] = useState<Set<number>>(new Set())

  const completedCount = checked.size
  const totalActions = blueprint.next_actions.length
  const progressPct = totalActions > 0 ? Math.round((completedCount / totalActions) * 100) : 0

  const stageHint = useMemo(() => t(`buildPlan.stageHints.${blueprint.stage}`), [blueprint.stage, t])

  const toggleAction = (index: number) => {
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  const handleRegenerate = async () => {
    setRegenError(null)
    setRegenerating(true)
    try {
      const next = await generateExecutionBlueprint(build.originalIdea, build.buildConfig)
      onBlueprintUpdate(syncBuildFromBlueprint(build, { ...next, name: build.name }))
    } catch (err) {
      setRegenError(err instanceof GenerationError ? err.message : t('buildPlan.regenerateError'))
    } finally {
      setRegenerating(false)
    }
  }

  const scrollToActions = () => {
    actionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const scrollToShareProgress = () => {
    document.getElementById('share-progress')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/[0.04] to-transparent p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-3">
            <p className="text-sm font-medium text-exist-accent">{t('buildPlan.guidingQuestion')}</p>
            <ProjectNamePicker
              name={build.name}
              idea={build.originalIdea}
              context={blueprint.product_promise}
              onNameChange={onNameChange}
            />
            <p className="max-w-2xl text-sm leading-relaxed text-zinc-500">{build.originalIdea}</p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-medium ${STAGE_STYLES[blueprint.stage]}`}
          >
            {t(`buildPlan.stages.${blueprint.stage}`)}
          </span>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-zinc-400">{stageHint}</p>

        {blueprint.main_risk && (
          <div className="mt-4 rounded-xl border border-amber-500/15 bg-amber-500/[0.04] px-4 py-3">
            <p className="text-sm text-zinc-300">
              <span className="font-medium text-amber-200/90">{t('buildPlan.watchOut')}:</span>{' '}
              {blueprint.main_risk}
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          <Button size="sm" onClick={scrollToActions}>
            {t('buildPlan.startHere')}
          </Button>
          <Button size="sm" variant="secondary" onClick={scrollToShareProgress}>
            {t('buildPlan.shareProgressJump')}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => void handleRegenerate()} disabled={regenerating}>
            {regenerating ? t('buildPlan.updating') : t('buildPlan.refreshPlan')}
          </Button>
        </div>
        {regenError && <p className="mt-3 text-sm text-red-400">{regenError}</p>}
      </div>

      {/* What you're building */}
      <BlueprintCard title={t('buildPlan.whatYoureBuilding')} tone="hero">
        <p className="text-lg font-medium leading-relaxed text-white sm:text-xl">{blueprint.product_promise}</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <BlueprintField label={t('buildPlan.whoItsFor')}>{blueprint.target_user}</BlueprintField>
          <BlueprintField label={t('buildPlan.problemItSolves')}>{blueprint.core_pain}</BlueprintField>
        </div>
      </BlueprintCard>

      {/* This week — primary CTA */}
      <BlueprintCard
        id="next-actions"
        title={t('buildPlan.thisWeek')}
        subtitle={t('buildPlan.thisWeekSubtitle')}
        badge={
          totalActions > 0
            ? t('buildPlan.stepsProgress', { done: completedCount, total: totalActions })
            : undefined
        }
        tone="focus"
      >
        {totalActions > 0 && (
          <div className="mb-5">
            <div className="mb-2 flex items-center justify-between text-xs text-zinc-500">
              <span>{t('buildPlan.yourProgress')}</span>
              <span>{progressPct}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-emerald-500/70 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        <div ref={actionsRef} className="scroll-mt-24 space-y-2">
          {blueprint.next_actions.map((action, i) => (
            <button
              key={action}
              type="button"
              onClick={() => toggleAction(i)}
              className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3.5 text-left transition-all ${
                checked.has(i)
                  ? 'border-emerald-500/20 bg-emerald-500/[0.03] text-zinc-500'
                  : 'border-white/[0.06] bg-white/[0.02] text-zinc-200 hover:border-white/[0.12] hover:bg-white/[0.03]'
              }`}
            >
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium transition-colors ${
                  checked.has(i)
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                    : 'border-white/10 bg-white/[0.03] text-zinc-500'
                }`}
              >
                {checked.has(i) ? '✓' : i + 1}
              </span>
              <span className={`text-sm leading-relaxed ${checked.has(i) ? 'line-through decoration-zinc-600' : ''}`}>
                {action}
              </span>
            </button>
          ))}
        </div>
      </BlueprintCard>

      <ShareProgressPanel build={build} />

      {/* Scope simplified */}
      <BlueprintCard
        title={t('buildPlan.focusNow')}
        subtitle={t('buildPlan.focusNowSubtitle')}
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-exist-accent/20 bg-exist-accent/[0.04] p-4 sm:p-5">
            <p className="mb-3 text-sm font-medium text-exist-accent">{t('buildPlan.doFirst')}</p>
            <BlueprintList items={blueprint.mvp_scope.build_first} ordered variant="check" />
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 sm:p-5">
            <p className="mb-3 text-sm font-medium text-zinc-400">{t('buildPlan.notYet')}</p>
            <BlueprintList items={blueprint.mvp_scope.avoid_for_now} variant="avoid" />
          </div>
        </div>
        {blueprint.mvp_scope.later.length > 0 && (
          <div className="mt-4 rounded-xl border border-dashed border-white/[0.08] px-4 py-3">
            <p className="mb-2 text-xs text-zinc-500">{t('buildPlan.saveForLater')}</p>
            <p className="text-sm text-zinc-400">{blueprint.mvp_scope.later.join(' · ')}</p>
          </div>
        )}
      </BlueprintCard>

      {/* Collapsible advanced sections */}
      <div className="space-y-3">
        <p className="px-1 text-xs text-zinc-600">{t('buildPlan.moreWhenReady')}</p>

        <BlueprintCollapsible title={t('buildPlan.howToTalkAboutIt')} subtitle={t('buildPlan.howToTalkAboutItSub')}>
          <div className="space-y-5">
            <BlueprintField label={t('buildPlan.oneSentence')}>
              <span className="text-base text-white">{blueprint.positioning.one_liner}</span>
            </BlueprintField>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5">
              <p className="text-lg font-medium text-white">{blueprint.positioning.headline}</p>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{blueprint.positioning.subheadline}</p>
              <span className="mt-4 inline-flex rounded-lg bg-exist-accent/15 px-3 py-1.5 text-sm font-medium text-exist-accent">
                {blueprint.positioning.cta}
              </span>
            </div>
            <BlueprintField label={t('buildPlan.differentiator')}>
              {blueprint.positioning.not_this_but_this}
            </BlueprintField>
          </div>
        </BlueprintCollapsible>

        <BlueprintCollapsible title={t('buildPlan.howToMakeMoney')} subtitle={t('buildPlan.howToMakeMoneySub')}>
          <div className="grid gap-5 sm:grid-cols-2">
            <BlueprintField label={t('buildPlan.whoPays')}>{blueprint.monetization.who_pays}</BlueprintField>
            <BlueprintField label={t('buildPlan.whyTheyPay')}>{blueprint.monetization.why_they_pay}</BlueprintField>
            <BlueprintField label={t('buildPlan.suggestedPrice')}>
              <span className="text-base font-medium text-white">{blueprint.monetization.initial_price}</span>
            </BlueprintField>
            <BlueprintField label={t('buildPlan.freeVsPaid')}>{blueprint.monetization.free_vs_paid}</BlueprintField>
          </div>
        </BlueprintCollapsible>

        <BlueprintCollapsible title={t('buildPlan.whenYouLaunch')} subtitle={t('buildPlan.whenYouLaunchSub')}>
          <div className="space-y-5">
            <BlueprintField label={t('buildPlan.launchAngle')}>{blueprint.launch_plan.angle}</BlueprintField>
            <div>
              <p className="mb-2 text-sm font-medium text-zinc-400">{t('buildPlan.samplePost')}</p>
              <div className="rounded-xl border border-white/[0.06] bg-black/30 p-4 text-sm leading-relaxed text-zinc-300">
                {blueprint.launch_plan.launch_tweet}
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <BlueprintField label={t('buildPlan.whereToShare')}>
                <BlueprintList items={blueprint.launch_plan.where_to_post} />
              </BlueprintField>
              <BlueprintField label={t('buildPlan.whoToReach')}>
                <BlueprintList items={blueprint.launch_plan.who_to_dm} />
              </BlueprintField>
            </div>
          </div>
        </BlueprintCollapsible>

        <BlueprintCollapsible title={t('buildPlan.thingsToWatch')} subtitle={t('buildPlan.thingsToWatchSub')}>
          <div className="grid gap-4 sm:grid-cols-2">
            {blueprint.risks.map((r) => (
              <div
                key={`${r.type}-${r.risk}`}
                className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4"
              >
                <p className="text-sm font-medium text-zinc-200">{r.risk}</p>
                <p className="mt-2 text-xs leading-relaxed text-exist-accent/90">
                  {t('buildPlan.whatToDo')}: {r.mitigation}
                </p>
              </div>
            ))}
          </div>
        </BlueprintCollapsible>

        <BlueprintCollapsible title={t('buildPlan.notesAndQuestions')} subtitle={t('buildPlan.notesAndQuestionsSub')}>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="mb-3 text-sm font-medium text-zinc-400">{t('buildPlan.assumptions')}</p>
              <BlueprintList items={blueprint.assumptions} />
            </div>
            <div>
              <p className="mb-3 text-sm font-medium text-zinc-400">{t('buildPlan.stillUnclear')}</p>
              <BlueprintList items={blueprint.open_questions} />
            </div>
          </div>
          {build.workspace.decisions.length > 0 && (
            <div className="mt-5 border-t border-white/[0.06] pt-5">
              <p className="mb-3 text-sm font-medium text-zinc-400">{t('buildPlan.decisionsMade')}</p>
              <ul className="space-y-2">
                {build.workspace.decisions.map((d) => (
                  <li key={d.id} className="text-sm text-zinc-400">
                    · {d.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </BlueprintCollapsible>
      </div>
    </div>
  )
}
