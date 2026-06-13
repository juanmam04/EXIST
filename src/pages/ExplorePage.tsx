import { Link } from 'react-router-dom'
import { PublicLayout } from '../components/layout/PublicLayout'
import { ExploreBuildCard } from '../components/explore/ExploreBuildCard'
import { useExplore } from '../hooks/useExplore'
import { useTranslation } from 'react-i18next'

export function ExplorePage() {
  const { t } = useTranslation()
  const {
    sections,
    sectionMeta,
    categories,
    category,
    setCategory,
    query,
    setQuery,
  } = useExplore()

  const totalBuilds = Object.values(sections).flat().length

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <div className="mb-10">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-muted">{t('explore.title')}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {t('explore.headline')}
          </h1>
          <p className="mt-3 max-w-xl text-sm text-exist-muted">
            {t('explore.subtitle')}
          </p>
        </div>

        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-full border px-3 py-1 text-xs ${
                  category === c
                    ? 'border-exist-accent/40 bg-exist-accent/10 text-exist-accent'
                    : 'border-exist-border text-exist-muted hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('explore.searchPlaceholder')}
            className="w-full rounded-lg border border-exist-border bg-exist-surface px-3 py-2 text-sm text-white sm:max-w-xs"
          />
        </div>

        {totalBuilds === 0 ? (
          <div className="rounded-xl border border-dashed border-exist-border px-6 py-16 text-center">
            <p className="text-sm text-exist-muted">{t('explore.empty')}</p>
            <p className="mt-2 text-sm text-zinc-500">
              {t('explore.emptyHint')}
            </p>
            <Link to="/think" className="mt-6 inline-block text-sm text-exist-accent hover:underline">
              {t('explore.startThink')}
            </Link>
          </div>
        ) : (
          <div className="space-y-12">
            {sectionMeta.map(({ id, title }) => {
              const items = sections[id] ?? []
              if (items.length === 0) return null
              return (
                <section key={id}>
                  <h2 className="mb-4 text-lg font-medium text-white">{title}</h2>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((build) => (
                      <ExploreBuildCard key={build.id} build={build} />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </div>
    </PublicLayout>
  )
}
