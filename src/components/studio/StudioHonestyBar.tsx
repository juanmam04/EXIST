import { STUDIO_CAPABILITIES } from '../../lib/studioConfig'
import { useTranslation } from 'react-i18next'

export function StudioHonestyBar() {
  const { t } = useTranslation()

  const items: string[] = [
    t('studio.honesty.fileBacked'),
    t('studio.honesty.localStorage'),
  ]
  if (STUDIO_CAPABILITIES.realGitHub) items.push(t('studio.honesty.gitReal'))
  else items.push(t('studio.honesty.gitMock'))
  if (STUDIO_CAPABILITIES.cloudFileStorage) items.push(t('studio.honesty.cloudFiles'))
  if (STUDIO_CAPABILITIES.realDeploy) items.push(t('studio.honesty.deployReady'))
  else items.push(t('studio.honesty.deployLater'))

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/[0.04] px-4 py-2 lg:px-5">
      {items.map((item) => (
        <span
          key={item}
          className="rounded-full border border-white/[0.06] bg-white/[0.02] px-2.5 py-1 text-[10px] text-zinc-500"
        >
          {item}
        </span>
      ))}
    </div>
  )
}
