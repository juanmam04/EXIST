import { Link, useSearchParams } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { BuildCard } from '../components/builds/BuildCard'
import { EmptyBuilds } from '../components/builds/EmptyBuilds'
import { Button } from '../components/ui/Button'
import { useBuilds } from '../context/BuildsContext'
import { useTranslation } from 'react-i18next'

export function MyBuildsPage() {
  const { t } = useTranslation()
  const { builds, canCreateNewBuild, openUpgradeModal } = useBuilds()
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q')?.toLowerCase() ?? ''

  const filtered = query
    ? builds.filter(
        (b) =>
          b.name.toLowerCase().includes(query) ||
          b.originalIdea.toLowerCase().includes(query),
      )
    : builds

  return (
    <AppLayout>
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-6 sm:py-14">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {t('build.myBuildsTitle')}
            </h1>
            <p className="mt-2 text-exist-muted">
              {t('build.myBuildsSubtitle')}
            </p>
          </div>
          {canCreateNewBuild ? (
            <Link to="/app/builds/new">
              <Button>{t('nav.newBuild')}</Button>
            </Link>
          ) : (
            <Button onClick={openUpgradeModal}>{t('nav.newBuild')}</Button>
          )}
        </div>

        {query && (
          <p className="mb-6 text-sm text-exist-muted">
            {t('build.resultsFor', {
              count: filtered.length,
              suffix: filtered.length !== 1 ? 's' : '',
              query,
            })}
          </p>
        )}

        {filtered.length === 0 ? (
          query ? (
            <div className="rounded-xl border border-exist-border px-6 py-16 text-center">
              <p className="text-exist-muted">{t('build.noMatchSearch')}</p>
            </div>
          ) : (
            <EmptyBuilds />
          )
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filtered.map((build) => (
              <BuildCard key={build.id} build={build} />
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
