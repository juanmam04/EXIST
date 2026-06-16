import { useTranslation } from 'react-i18next'

export function OutputPills() {
  const { t } = useTranslation()
  const pills = t('landing.outputPills', { returnObjects: true }) as string[]
  return (
    <div className="flex flex-wrap gap-2">
      {pills.map((pill) => (
        <span
          key={pill}
          className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-[10px] font-medium text-zinc-500"
        >
          {pill}
        </span>
      ))}
    </div>
  )
}

export function TransformLabel({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <div
      className={`flex items-center gap-2.5 text-[11px] font-medium tracking-wide text-zinc-600 ${className}`}
    >
      <span>{t('landing.rawIdea')}</span>
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
        <path
          d="M2 7h8M7.5 4.5 10 7l-2.5 2.5"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-zinc-500">{t('landing.executionSystem')}</span>
    </div>
  )
}

export function BrandStatement() {
  const { t } = useTranslation()
  return (
    <p className="text-[13px] leading-relaxed text-zinc-500">
      <span className="text-zinc-400">{t('landing.brand')}</span>
    </p>
  )
}
