import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'
import { Wordmark } from '../brand/Wordmark'
import { useTranslation } from 'react-i18next'

export function EmptyBuilds() {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-exist-border px-6 py-20 text-center">
      <Wordmark size="sm" className="mb-5 opacity-90" />
      <p className="text-lg font-medium text-white">{t('build.emptyTitle')}</p>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-exist-muted">{t('build.emptyBody')}</p>
      <Link to="/app/builds/new" className="mt-8">
        <Button size="lg">{t('build.emptyCta')}</Button>
      </Link>
    </div>
  )
}
