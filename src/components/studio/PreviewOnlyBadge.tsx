import { useTranslation } from 'react-i18next'
import type { StudioState } from '../../types/studio'
import { isPreviewOnly } from '../../lib/githubStudioState'

export function PreviewOnlyBadge({ studio }: { studio: StudioState }) {
  const { t } = useTranslation()
  if (!isPreviewOnly(studio) && studio.buildMode !== 'unset') return null
  if (studio.buildMode === 'real_build') return null

  return (
    <span
      className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-medium text-amber-300"
      title={t('studio.github.badgePreviewOnlyHint')}
    >
      {t('studio.github.badgePreviewOnly')}
    </span>
  )
}
