import { useRef, useState } from 'react'
import type { Build } from '../../../types/build'
import type { ExecutionBlueprint } from '../../../types/executionBlueprint'
import { resolveBuildBlueprint, syncBuildFromBlueprint } from '../../../lib/resolveBuildBlueprint'
import { generateExecutionBlueprint, GenerationError } from '../../../services/generateExecutionSystem'
import { ProjectNamePicker } from '../ProjectNamePicker'
import { Button } from '../../ui/Button'
import { BlueprintCard, BlueprintField, BlueprintList } from './BlueprintCard'
import { BlueprintScoreBar } from './BlueprintScoreBar'
import { useTranslation } from 'react-i18next'

const STAGE_STYLES: Record<ExecutionBlueprint['stage'], string> = {
  idea: 'border-zinc-600 bg-zinc-500/10 text-zinc-300',
  planning: 'border-exist-accent/30 bg-exist-accent/10 text-exist-accent',
  building: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  launching: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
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

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/[0.04] to-transparent p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-3">
            <ProjectNamePicker
              name={build.name}
              idea={build.originalIdea}
              context={blueprint.product_promise}
              onNameChange={onNameChange}
            />
            <p className="max-w-2xl text-sm leading-relaxed text-exist-muted">{build.originalIdea}</p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center rounded-md border px-2.5 py-1 text-xs font-medium uppercase tracking-wide ${STAGE_STYLES[blueprint.stage]}`}
          >
            {t(`buildPlan.stages.${blueprint.stage}`)}
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <BlueprintScoreBar
            label={t('buildPlan.clarityScore')}
            value={blueprint.clarity_score}
            variant="clarity"
          />
          <BlueprintScoreBar
            label={t('buildPlan.launchReadiness')}
            value={blueprint.launch_readiness_score}
            variant="launch"
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <span className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-1.5 text-xs text-red-300">
            <span className="text-red-400/70">{t('buildPlan.mainRisk')}:</span> {blueprint.main_risk}
          </span>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button size="sm" onClick={() => void handleRegenerate()} disabled={regenerating}>
            {regenerating ? t('buildPlan.updating') : t('buildPlan.updateBlueprint')}
          </Button>
          <Button size="sm" variant="secondary" onClick={scrollToActions}>
            {t('buildPlan.createNextActions')}
          </Button>
        </div>
        {regenError && <p className="mt-3 text-sm text-red-400">{regenError}</p>}
      </div>

      {/* Product Promise */}
      <BlueprintCard title={t('buildPlan.productPromise')}>
        <p className="mb-5 text-base font-medium leading-relaxed text-white">{blueprint.product_promise}</p>
        <div className="grid gap-5 sm:grid-cols-3">
          <BlueprintField label={t('buildPlan.targetUser')}>{blueprint.target_user}</BlueprintField>
          <BlueprintField label={t('buildPlan.coreProblem')}>{blueprint.core_pain}</BlueprintField>
          <BlueprintField label={t('buildPlan.desiredOutcome')}>{blueprint.desired_outcome}</BlueprintField>
        </div>
      </BlueprintCard>

      {/* MVP Scope */}
      <BlueprintCard title={t('buildPlan.mvpScope')} badge={t('buildPlan.mvpScopeBadge')}>
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="rounded-xl border border-exist-accent/20 bg-exist-accent/[0.04] p-4">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-exist-accent">
              {t('buildPlan.buildFirst')}
            </p>
            <BlueprintList items={blueprint.mvp_scope.build_first} ordered />
          </div>
          <div className="rounded-xl border border-red-500/15 bg-red-500/[0.03] p-4">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-red-400/80">
              {t('buildPlan.avoidForNow')}
            </p>
            <BlueprintList items={blueprint.mvp_scope.avoid_for_now} variant="avoid" />
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
              {t('buildPlan.later')}
            </p>
            <BlueprintList items={blueprint.mvp_scope.later} />
          </div>
        </div>
      </BlueprintCard>

      {/* Positioning */}
      <BlueprintCard title={t('buildPlan.positioning')}>
        <div className="space-y-5">
          <BlueprintField label={t('buildPlan.oneLiner')}>
            <span className="text-base text-white">{blueprint.positioning.one_liner}</span>
          </BlueprintField>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5">
            <p className="text-xl font-semibold text-white">{blueprint.positioning.headline}</p>
            <p className="mt-2 text-sm text-zinc-400">{blueprint.positioning.subheadline}</p>
            <span className="mt-4 inline-flex rounded-lg bg-exist-accent/15 px-3 py-1.5 text-sm font-medium text-exist-accent">
              {blueprint.positioning.cta}
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <BlueprintField label={t('buildPlan.category')}>{blueprint.positioning.category}</BlueprintField>
            <BlueprintField label={t('buildPlan.notThisButThis')}>
              {blueprint.positioning.not_this_but_this}
            </BlueprintField>
          </div>
        </div>
      </BlueprintCard>

      {/* Monetization */}
      <BlueprintCard title={t('buildPlan.monetization')}>
        <div className="grid gap-5 sm:grid-cols-2">
          <BlueprintField label={t('buildPlan.whoPays')}>{blueprint.monetization.who_pays}</BlueprintField>
          <BlueprintField label={t('buildPlan.whyTheyPay')}>{blueprint.monetization.why_they_pay}</BlueprintField>
          <BlueprintField label={t('buildPlan.model')}>{blueprint.monetization.model}</BlueprintField>
          <BlueprintField label={t('buildPlan.initialPrice')}>
            <span className="text-base font-medium text-white">{blueprint.monetization.initial_price}</span>
          </BlueprintField>
          <BlueprintField label={t('buildPlan.freeVsPaid')}>{blueprint.monetization.free_vs_paid}</BlueprintField>
          <BlueprintField label={t('buildPlan.paymentTest')}>
            {blueprint.monetization.payment_validation_test}
          </BlueprintField>
        </div>
      </BlueprintCard>

      {/* Launch Plan */}
      <BlueprintCard title={t('buildPlan.launchPlan')}>
        <div className="space-y-5">
          <BlueprintField label={t('buildPlan.launchAngle')}>{blueprint.launch_plan.angle}</BlueprintField>
          <div className="rounded-xl border border-white/[0.06] bg-black/30 p-4 font-mono text-[13px] leading-relaxed text-zinc-300">
            {blueprint.launch_plan.launch_tweet}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <BlueprintField label={t('buildPlan.whereToPost')}>
              <BlueprintList items={blueprint.launch_plan.where_to_post} />
            </BlueprintField>
            <BlueprintField label={t('buildPlan.whoToDm')}>
              <BlueprintList items={blueprint.launch_plan.who_to_dm} />
            </BlueprintField>
            <BlueprintField label={t('buildPlan.questionsToAsk')}>
              <BlueprintList items={blueprint.launch_plan.questions_to_ask} ordered />
            </BlueprintField>
            <BlueprintField label={t('buildPlan.successMetrics')}>
              <BlueprintList items={blueprint.launch_plan.success_metrics} />
            </BlueprintField>
          </div>
        </div>
      </BlueprintCard>

      {/* Risks */}
      <BlueprintCard title={t('buildPlan.risks')}>
        <div className="grid gap-4 sm:grid-cols-2">
          {blueprint.risks.map((r) => (
            <div
              key={`${r.type}-${r.risk}`}
              className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4"
            >
              <span className="mb-2 inline-block rounded border border-white/[0.08] px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-500">
                {r.type}
              </span>
              <p className="text-sm font-medium text-zinc-200">{r.risk}</p>
              <p className="mt-2 text-xs leading-relaxed text-exist-accent/90">
                → {r.mitigation}
              </p>
            </div>
          ))}
        </div>
      </BlueprintCard>

      {/* Next Actions */}
      <BlueprintCard title={t('buildPlan.nextActions')} id="next-actions" badge={`${blueprint.next_actions.length} steps`}>
        <div ref={actionsRef} className="scroll-mt-24 space-y-2">
          {blueprint.next_actions.map((action, i) => (
            <button
              key={action}
              type="button"
              onClick={() => toggleAction(i)}
              className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                checked.has(i)
                  ? 'border-emerald-500/30 bg-emerald-500/5 text-zinc-500 line-through'
                  : 'border-white/[0.06] bg-white/[0.02] text-zinc-200 hover:border-white/[0.1]'
              }`}
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] ${
                  checked.has(i)
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                    : 'border-white/10 text-zinc-500'
                }`}
              >
                {checked.has(i) ? '✓' : i + 1}
              </span>
              <span className="text-sm leading-relaxed">{action}</span>
            </button>
          ))}
        </div>
      </BlueprintCard>

      {/* Notes / Decisions */}
      <BlueprintCard title={t('buildPlan.notesDecisions')}>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <p className="mb-3 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
              {t('buildPlan.assumptions')}
            </p>
            <BlueprintList items={blueprint.assumptions} />
          </div>
          <div>
            <p className="mb-3 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
              {t('buildPlan.openQuestions')}
            </p>
            <BlueprintList items={blueprint.open_questions} />
          </div>
        </div>
        {build.workspace.decisions.length > 0 && (
          <div className="mt-5 border-t border-white/[0.06] pt-5">
            <p className="mb-3 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
              {t('buildPlan.decisionsMade')}
            </p>
            <ul className="space-y-2">
              {build.workspace.decisions.map((d) => (
                <li key={d.id} className="text-sm text-zinc-400">
                  · {d.text}
                </li>
              ))}
            </ul>
          </div>
        )}
      </BlueprintCard>
    </div>
  )
}
