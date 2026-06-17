import { useTranslation } from 'react-i18next'
import type { StudioConstructionPhase } from '../../types/studio'

const PHASE_ORDER: StudioConstructionPhase[] = ['interpret', 'plan', 'write', 'preview', 'version']

interface StudioConstructionProgressProps {
  phase: StudioConstructionPhase
  fileCount?: number
  versionNumber?: number
  compact?: boolean
}

export function StudioConstructionProgress({
  phase,
  fileCount,
  versionNumber,
  compact = false,
}: StudioConstructionProgressProps) {
  const { t } = useTranslation()
  const currentIdx = PHASE_ORDER.indexOf(phase)
  const progress = ((currentIdx + 1) / PHASE_ORDER.length) * 100

  const labelFor = (p: StudioConstructionPhase): string => {
    switch (p) {
      case 'interpret':
        return t('studio.construction.interpret')
      case 'plan':
        return t('studio.construction.plan')
      case 'write':
        return fileCount
          ? t('studio.construction.writeWithCount', { count: fileCount })
          : t('studio.construction.write')
      case 'preview':
        return t('studio.construction.preview')
      case 'version':
        return versionNumber
          ? t('studio.construction.versionWithNumber', { number: versionNumber })
          : t('studio.construction.version')
      default:
        return ''
    }
  }

  if (compact) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#111113]/95 p-4 shadow-2xl backdrop-blur-md">
        <div className="mb-3 h-1 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-exist-accent to-emerald-400 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex items-center gap-2.5 text-sm text-white">
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-exist-accent/30 border-t-exist-accent" />
          <span>{labelFor(phase)}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-exist-accent/20 bg-gradient-to-br from-exist-accent/[0.08] to-transparent p-4">
      <div className="mb-3 h-1 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-exist-accent to-emerald-400 transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-exist-accent/30 border-t-exist-accent" />
        <p className="text-sm font-medium text-white">{t('studio.construction.title')}</p>
      </div>
      <ul className="mt-3 space-y-2">
        {PHASE_ORDER.map((p, idx) => {
          const done = idx < currentIdx
          const current = idx === currentIdx
          return (
            <li
              key={p}
              className={`flex items-center gap-2.5 text-xs ${
                done ? 'text-emerald-400' : current ? 'text-white' : 'text-zinc-600'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${
                  done
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : current
                      ? 'bg-exist-accent/20 text-exist-accent ring-1 ring-exist-accent/30'
                      : 'border border-white/10 text-zinc-600'
                }`}
              >
                {done ? '✓' : current ? '…' : idx + 1}
              </span>
              <span className={current ? 'font-medium' : ''}>{labelFor(p)}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
