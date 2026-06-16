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
      <div className="flex items-center gap-2 text-xs text-exist-accent">
        <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-exist-accent/30 border-t-exist-accent" />
        <span>{labelFor(phase)}</span>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-exist-accent/25 bg-exist-accent/[0.06] p-4">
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
              className={`flex items-center gap-2 text-xs ${
                done ? 'text-emerald-400' : current ? 'text-white' : 'text-zinc-600'
              }`}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px]">
                {done ? '✓' : current ? '…' : '·'}
              </span>
              <span className={current ? 'animate-pulse' : ''}>{labelFor(p)}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
