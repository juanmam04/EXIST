import { STUDIO_CAPABILITIES } from '../../lib/studioConfig'
import { useTranslation } from 'react-i18next'

export function StudioHonestyBar() {
  const { t } = useTranslation()

  const items: string[] = [
    t('studio.honesty.fileBacked'),
    t('studio.honesty.localStorage'),
  ]
  if (!STUDIO_CAPABILITIES.realGitHub) items.push(t('studio.honesty.gitMock'))
  if (!STUDIO_CAPABILITIES.realDeploy) items.push(t('studio.honesty.deployLater'))

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-exist-border/80 bg-zinc-950/80 px-4 py-1.5 text-[10px] text-zinc-500">
      {items.map((item) => (
        <span key={item} className="flex items-center gap-1.5">
          <span className="h-1 w-1 rounded-full bg-zinc-600" aria-hidden />
          {item}
        </span>
      ))}
    </div>
  )
}
