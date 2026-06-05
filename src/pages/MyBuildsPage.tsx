import { Link, useSearchParams } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { BuildCard } from '../components/builds/BuildCard'
import { EmptyBuilds } from '../components/builds/EmptyBuilds'
import { Button } from '../components/ui/Button'
import { useBuilds } from '../context/BuildsContext'

export function MyBuildsPage() {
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
              My Builds
            </h1>
            <p className="mt-2 text-exist-muted">
              Living workspaces for ideas that need to keep moving.
            </p>
          </div>
          {canCreateNewBuild ? (
            <Link to="/app/builds/new">
              <Button>New Build</Button>
            </Link>
          ) : (
            <Button onClick={openUpgradeModal}>New Build</Button>
          )}
        </div>

        {query && (
          <p className="mb-6 text-sm text-exist-muted">
            {filtered.length} result{filtered.length !== 1 ? 's' : ''} for &ldquo;{query}&rdquo;
          </p>
        )}

        {filtered.length === 0 ? (
          query ? (
            <div className="rounded-xl border border-exist-border px-6 py-16 text-center">
              <p className="text-exist-muted">No builds match your search.</p>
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
