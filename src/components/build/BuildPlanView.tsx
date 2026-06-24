import type { Build } from '../../types/build'
import { useTranslation } from 'react-i18next'

function PlanSection({
  label,
  children,
  className = '',
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-xl border border-white/[0.06] bg-white/[0.02] p-5 sm:p-6 ${className}`}>
      <h2 className="mb-3 text-[10px] font-medium uppercase tracking-[0.14em] text-exist-accent">
        {label}
      </h2>
      <div className="text-sm leading-relaxed text-zinc-200">{children}</div>
    </section>
  )
}

export function BuildPlanView({ build }: { build: Build }) {
  const { t } = useTranslation()
  const { executionSystem: es, workspace } = build
  const avoidItems = [
    ...workspace.scope.killed.map((s) => s.text),
    ...es.risks.validateFirst.slice(0, 3),
  ].filter((v, i, a) => a.indexOf(v) === i)

  const launchSteps = [
    es.launch.positioning,
    es.launch.firstLaunchPost,
    ...es.launch.channels.slice(0, 2),
  ].filter(Boolean)

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <PlanSection label={t('buildPlan.productPromise')}>{es.whatYoureBuilding}</PlanSection>
        <PlanSection label={t('buildPlan.targetUser')}>{es.product.targetUser}</PlanSection>
        <PlanSection label={t('buildPlan.coreProblem')}>{es.product.coreProblem}</PlanSection>
        <PlanSection label={t('buildPlan.pricingAngle')}>{es.launch.positioning}</PlanSection>
      </div>

      <PlanSection label={t('buildPlan.mvpScope')}>
        <ul className="space-y-2">
          {es.smallestRealVersion.map((item) => (
            <li key={item} className="flex gap-2">
              <span className="text-exist-accent">·</span>
              {item}
            </li>
          ))}
        </ul>
      </PlanSection>

      <div className="grid gap-4 sm:grid-cols-2">
        <PlanSection label={t('buildPlan.buildFirst')}>
          <ol className="space-y-2">
            {es.build.buildOrder.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="font-mono text-xs text-zinc-500">{String(i + 1).padStart(2, '0')}</span>
                {step}
              </li>
            ))}
          </ol>
        </PlanSection>

        <PlanSection label={t('buildPlan.avoidForNow')}>
          <ul className="space-y-2">
            {avoidItems.length > 0 ? (
              avoidItems.map((item) => (
                <li key={item} className="text-zinc-400">
                  {item}
                </li>
              ))
            ) : (
              es.risks.weakAssumptions.map((item) => (
                <li key={item} className="text-zinc-400">
                  {item}
                </li>
              ))
            )}
          </ul>
        </PlanSection>
      </div>

      <PlanSection label={t('buildPlan.launchPlan')}>
        <ul className="space-y-2">
          {launchSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
      </PlanSection>

      <PlanSection label={t('buildPlan.risks')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-xs text-zinc-500">{t('buildPlan.weakAssumptions')}</p>
            <ul className="space-y-1.5">
              {es.risks.weakAssumptions.map((r) => (
                <li key={r} className="text-zinc-400">
                  {r}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 text-xs text-zinc-500">{t('buildPlan.whyItCouldFail')}</p>
            <ul className="space-y-1.5">
              {es.risks.whyItCouldFail.map((r) => (
                <li key={r} className="text-zinc-400">
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </PlanSection>

      <PlanSection label={t('buildPlan.nextActions')}>
        <ol className="space-y-2">
          {es.nextActions.map((action, i) => (
            <li key={action} className="flex gap-2">
              <span className="text-exist-muted">{i + 1}.</span>
              {action}
            </li>
          ))}
        </ol>
      </PlanSection>
    </div>
  )
}
