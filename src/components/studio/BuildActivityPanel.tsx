import { useMemo, useState } from 'react'
import type { BuildActivity, BuildActivityStepStatus } from '../../types/studio'
import { useTranslation } from 'react-i18next'

const STATUS_ICON: Record<BuildActivityStepStatus, string> = {
  waiting: '○',
  running: '◉',
  done: '✓',
  warning: '!',
  failed: '×',
}

function resolveStepStatus(
  activity: BuildActivity,
  stepId: string,
  stepStatus: BuildActivityStepStatus,
): BuildActivityStepStatus {
  if (stepStatus !== 'waiting') return stepStatus
  if (activity.status !== 'running') return 'waiting'
  const next = activity.steps.find((s) => s.status === 'waiting' || s.status === 'running')
  return next?.id === stepId ? 'running' : 'waiting'
}

function StepRow({
  step,
  displayStatus,
  showAdvanced,
}: {
  step: BuildActivity['steps'][0]
  displayStatus: BuildActivityStepStatus
  showAdvanced: boolean
}) {
  const active = displayStatus === 'running'
  const done = displayStatus === 'done'
  const warning = displayStatus === 'warning'
  const failed = displayStatus === 'failed'

  return (
    <li
      className={`flex gap-3 rounded-xl px-3 py-2.5 ${
        active ? 'bg-exist-accent/10 ring-1 ring-exist-accent/20' : warning ? 'bg-amber-500/5 ring-1 ring-amber-500/15' : ''
      }`}
    >
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-[11px] font-bold ${
          done ? 'text-emerald-400' : active ? 'text-exist-accent' : warning ? 'text-amber-400' : failed ? 'text-red-400' : 'text-zinc-600'
        }`}
        aria-hidden
      >
        {active ? (
          <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-exist-accent/30 border-t-exist-accent" />
        ) : (
          STATUS_ICON[displayStatus]
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className={`text-xs font-medium ${active || done ? 'text-zinc-200' : warning ? 'text-amber-200' : failed ? 'text-red-300' : 'text-zinc-500'}`}>
          {step.label}
        </p>
        <p className={`mt-0.5 text-[11px] leading-relaxed ${active ? 'text-zinc-400' : 'text-zinc-500'}`}>
          {step.description}
        </p>
        {showAdvanced && step.advancedDetails && (
          <p className="mt-1.5 font-mono text-[10px] text-zinc-600">{step.advancedDetails}</p>
        )}
      </div>
    </li>
  )
}

interface BuildActivityPanelProps {
  activity: BuildActivity | null | undefined
  open: boolean
  onToggle: () => void
  onClose: () => void
}

export function BuildActivityPanel({ activity, open, onToggle, onClose }: BuildActivityPanelProps) {
  const { t } = useTranslation()
  const [showAdvanced, setShowAdvanced] = useState(false)

  const running = activity?.status === 'running'
  const awaitingApply = activity?.status === 'warning'
  const cancelled = activity?.status === 'cancelled'
  const failed = activity?.status === 'failed'
  const done = activity?.status === 'done'

  const statusBanner = useMemo(() => {
    if (!activity) return null
    if (running) return { tone: 'accent' as const, text: t('studio.buildActivity.working'), spin: true }
    if (awaitingApply) return { tone: 'amber' as const, text: t('studio.buildActivity.awaitingApply'), spin: false }
    if (cancelled) return { tone: 'amber' as const, text: t('studio.buildActivity.paused'), spin: false }
    if (failed) return { tone: 'red' as const, text: t('studio.buildActivity.failed'), spin: false }
    if (done) return { tone: 'emerald' as const, text: t('studio.buildActivity.done'), spin: false }
    return null
  }, [activity, awaitingApply, cancelled, done, failed, running, t])

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors ${
          running
            ? 'border-exist-accent/40 bg-exist-accent/10 text-exist-accent'
            : awaitingApply
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:border-exist-accent/30 hover:text-white'
        }`}
      >
        {running && (
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-exist-accent opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-exist-accent" />
          </span>
        )}
        {awaitingApply && !running && (
          <span className="relative flex h-2 w-2">
            <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400" />
          </span>
        )}
        {running
          ? t('studio.buildActivity.workingShort')
          : awaitingApply
            ? t('studio.buildActivity.awaitingApplyShort')
            : t('studio.buildActivity.toggle')}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
            aria-label={t('studio.buildActivity.close')}
          />
          <aside className="relative z-10 flex h-full w-[min(360px,92vw)] flex-col border-l border-white/[0.08] bg-[#0a0a0c] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {t('studio.buildActivity.title')}
                </p>
                <p className="mt-0.5 text-sm font-medium text-white">
                  {activity?.title ?? t('studio.buildActivity.emptyTitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-2 py-1 text-xs text-zinc-500 hover:bg-white/5 hover:text-white"
              >
                ✕
              </button>
            </div>

            {statusBanner && (
              <div
                className={`mx-3 mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                  statusBanner.tone === 'accent'
                    ? 'border-exist-accent/25 bg-exist-accent/10 text-exist-accent'
                    : statusBanner.tone === 'amber'
                      ? 'border-amber-500/25 bg-amber-500/10 text-amber-200'
                      : statusBanner.tone === 'red'
                        ? 'border-red-500/25 bg-red-500/10 text-red-300'
                        : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                }`}
              >
                {statusBanner.spin && (
                  <span className="inline-block h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-current/30 border-t-current" />
                )}
                <span>{statusBanner.text}</span>
              </div>
            )}

            <div className="exist-studio-chat-scroll flex-1 overflow-y-auto p-3">
              {!activity ? (
                <p className="px-2 py-6 text-center text-xs leading-relaxed text-zinc-600">
                  {t('studio.buildActivity.empty')}
                </p>
              ) : (
                <>
                  <div className="mb-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                      {t('studio.agent.understandingLabel')}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-300">{activity.userPrompt}</p>
                    {activity.steps.find((s) => s.id === 'plan' && s.status === 'done') && (
                      <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
                        {activity.steps.find((s) => s.id === 'plan')?.description}
                      </p>
                    )}
                  </div>
                  <ol className="space-y-1">
                  {activity.steps.map((step) => (
                    <StepRow
                      key={step.id}
                      step={step}
                      displayStatus={resolveStepStatus(activity, step.id, step.status)}
                      showAdvanced={showAdvanced}
                    />
                  ))}
                </ol>
                </>
              )}
            </div>

            {activity?.advancedDetails?.length ? (
              <div className="border-t border-white/[0.06] px-4 py-2">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="text-[11px] text-zinc-500 hover:text-exist-accent"
                >
                  {showAdvanced ? t('studio.buildActivity.hideTechnical') : t('studio.buildActivity.showTechnical')}
                </button>
                {showAdvanced && (
                  <ul className="mt-2 space-y-1 pb-2">
                    {activity.advancedDetails.map((line) => (
                      <li key={line} className="font-mono text-[10px] text-zinc-600">
                        {line}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </aside>
        </div>
      )}
    </>
  )
}
