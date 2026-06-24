import { useTranslation } from 'react-i18next'

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-[10px]">
        <span className="text-zinc-500">{label}</span>
        <span className="font-mono text-zinc-400">{value}%</span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
        <div className="h-full rounded-full bg-exist-accent/70" style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}

export function BuildPlanPreviewCard() {
  const { t } = useTranslation()
  const sample = t('landing.planPreview', { returnObjects: true }) as {
    name: string
    stage: string
    clarityScore: number
    mainRisk: string
    promise: string
    mvpScope: string[]
    buildFirst: string[]
    avoid: string[]
    pricing: string
    launch: string
    nextActions: string[]
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#08080a] shadow-[0_0_0_1px_rgba(255,255,255,0.03)_inset,0_24px_80px_rgba(0,0,0,0.45)]">
      {/* Workspace header */}
      <div className="border-b border-white/[0.06] bg-gradient-to-r from-exist-accent/[0.06] to-transparent px-5 py-4 sm:px-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.16em] text-exist-accent">
              {t('landing.planPreviewTitle')}
            </p>
            <h3 className="text-xl font-semibold text-white sm:text-2xl">{sample.name}</h3>
            <p className="mt-1 max-w-lg text-sm text-zinc-400">{sample.promise}</p>
          </div>
          <span className="rounded-md border border-violet-500/25 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-violet-300">
            {sample.stage}
          </span>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <ScoreBar label={t('landing.planPreviewLabels.clarity')} value={sample.clarityScore} />
          <div className="rounded-lg border border-red-500/15 bg-red-500/[0.04] px-3 py-2">
            <p className="text-[10px] uppercase tracking-wide text-red-400/80">{t('landing.planPreviewLabels.mainRisk')}</p>
            <p className="mt-0.5 text-xs text-red-200/90">{sample.mainRisk}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-px bg-white/[0.04] lg:grid-cols-3">
        {/* MVP Scope */}
        <div className="bg-[#0a0a0c] p-5 sm:p-6">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            {t('landing.planPreviewLabels.mvpScope')}
          </p>
          <ul className="space-y-2">
            {sample.mvpScope.map((item) => (
              <li key={item} className="flex gap-2 text-sm text-zinc-300">
                <span className="text-exist-accent">·</span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Build first */}
        <div className="border-x border-white/[0.04] bg-[#0a0a0c] p-5 sm:p-6">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-exist-accent">
            {t('landing.planPreviewLabels.buildFirst')}
          </p>
          <ol className="space-y-2.5">
            {sample.buildFirst.map((item, i) => (
              <li key={item} className="flex gap-2.5 text-sm text-zinc-200">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-white/10 text-[9px] text-zinc-500">
                  {i + 1}
                </span>
                {item}
              </li>
            ))}
          </ol>
        </div>

        {/* Avoid */}
        <div className="bg-[#0a0a0c] p-5 sm:p-6">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-red-400/70">
            {t('landing.planPreviewLabels.avoid')}
          </p>
          <ul className="space-y-2">
            {sample.avoid.map((item) => (
              <li key={item} className="text-sm text-zinc-500 line-through decoration-zinc-600">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-px border-t border-white/[0.04] bg-white/[0.04] sm:grid-cols-2">
        <div className="bg-[#0a0a0c] p-5 sm:p-6">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            {t('landing.planPreviewLabels.pricing')}
          </p>
          <p className="text-sm leading-relaxed text-zinc-300">{sample.pricing}</p>
        </div>
        <div className="border-l border-white/[0.04] bg-[#0a0a0c] p-5 sm:p-6">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            {t('landing.planPreviewLabels.launch')}
          </p>
          <p className="text-sm leading-relaxed text-zinc-300">{sample.launch}</p>
        </div>
      </div>

      <div className="border-t border-white/[0.04] bg-[#0a0a0c] p-5 sm:p-6">
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
          {t('landing.planPreviewLabels.nextActions')}
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {sample.nextActions.slice(0, 4).map((action, i) => (
            <div
              key={action}
              className="flex items-start gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-exist-accent/30 bg-exist-accent/10 text-[9px] text-exist-accent">
                {i + 1}
              </span>
              <span className="text-sm text-zinc-300">{action}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
