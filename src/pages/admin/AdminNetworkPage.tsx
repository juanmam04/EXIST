import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../../context/AdminContext'
import { getBuildOwnerName } from '../../lib/adminData'
import { buildPublicUrl } from '../../lib/adminPlatform'
import { loadFeaturedBuildIds, toggleFeaturedBuild } from '../../lib/adminStorage'
import { AdminBadge } from '../../components/admin/AdminBadge'
import {
  AdminActionButton,
  AdminTable,
  AdminTableCell,
  AdminTableRow,
} from '../../components/admin/AdminTable'
import type { Build } from '../../types/build'

export function AdminNetworkPage() {
  const { data, refresh, searchQuery } = useAdmin()
  const [featuredIds, setFeaturedIds] = useState(() => loadFeaturedBuildIds())

  const publicBuilds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    let list = data.builds.filter((b) => b.workspace.publicMeta.isPublic)
    if (!q) return list
    return list.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.workspace.publicMeta.slug.toLowerCase().includes(q) ||
        getBuildOwnerName(b, data.users).toLowerCase().includes(q),
    )
  }, [data.builds, data.users, searchQuery])

  const handleFeatured = (id: string) => {
    setFeaturedIds(toggleFeaturedBuild(id))
    refresh()
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold text-white">Network & Explore</h2>
        <p className="mt-1 text-sm text-exist-muted">
          Public Builds visible on Explore and /p/:slug. Featured builds appear first in Explore.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Public builds" value={data.metrics.publicBuilds} />
        <StatCard label="Featured" value={data.metrics.featuredBuilds} />
        <StatCard label="Feedback wanted" value={data.metrics.feedbackWantedBuilds} />
        <StatCard label="Repo connected" value={data.builds.filter((b) => b.workspace.github.status === 'connected' && b.workspace.publicMeta.isPublic).length} />
      </div>

      <section className="rounded-xl border border-exist-border bg-exist-surface/30 p-5">
        <h3 className="text-sm font-medium text-white">Cómo publicar un Build</h3>
        <ol className="mt-3 list-decimal space-y-1 pl-4 text-sm text-exist-muted">
          <li>Usuario abre workspace → Settings tab</li>
          <li>Activa “Publish this Build publicly”</li>
          <li>Define slug + categoría + demo URL</li>
          <li>Aparece en /explore y /p/[slug]</li>
          <li>Admin puede marcar Featured aquí o en Builds</li>
        </ol>
        <Link to="/admin/guide" className="mt-4 inline-block text-sm text-exist-accent hover:underline">
          Ver guía completa →
        </Link>
      </section>

      <div className="flex items-center justify-between gap-4">
        <h3 className="text-sm font-medium text-white">{publicBuilds.length} public builds</h3>
        <Link to="/explore" className="text-sm text-exist-accent hover:underline">
          Open Explore →
        </Link>
      </div>

      <AdminTable
        columns={[
          'Build',
          'Slug',
          'Owner',
          'Stage',
          'Category',
          'Followers',
          'Waitlist',
          'Flags',
          'Actions',
        ]}
        isEmpty={publicBuilds.length === 0}
      >
        {publicBuilds.map((build) => (
          <PublicBuildRow
            key={build.id}
            build={build}
            owner={getBuildOwnerName(build, data.users)}
            featured={featuredIds.includes(build.id)}
            onFeatured={() => handleFeatured(build.id)}
          />
        ))}
      </AdminTable>

      {publicBuilds.length === 0 && (
        <p className="text-center text-sm text-zinc-600">
          No public builds yet. Publish from Build workspace → Settings.
        </p>
      )}
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-exist-border bg-exist-surface/30 px-4 py-3">
      <p className="text-2xl font-semibold text-white">{value}</p>
      <p className="text-xs text-exist-muted">{label}</p>
    </div>
  )
}

function PublicBuildRow({
  build,
  owner,
  featured,
  onFeatured,
}: {
  build: Build
  owner: string
  featured: boolean
  onFeatured: () => void
}) {
  const meta = build.workspace.publicMeta
  const slug = meta.slug

  return (
    <AdminTableRow>
      <AdminTableCell>
        <span className="font-medium text-white">{build.name}</span>
      </AdminTableCell>
      <AdminTableCell>
        <a
          href={buildPublicUrl(slug)}
          target="_blank"
          rel="noreferrer"
          className="text-exist-accent hover:underline"
        >
          /p/{slug}
        </a>
      </AdminTableCell>
      <AdminTableCell className="text-exist-muted">{owner}</AdminTableCell>
      <AdminTableCell>
        <AdminBadge label={build.workspace.stage} tone="neutral" />
      </AdminTableCell>
      <AdminTableCell className="text-exist-muted">{meta.category || '—'}</AdminTableCell>
      <AdminTableCell>{meta.followerCount}</AdminTableCell>
      <AdminTableCell>{meta.waitlistCount}</AdminTableCell>
      <AdminTableCell>
        <div className="flex flex-wrap gap-1">
          {featured && <AdminBadge label="Featured" tone="builder" />}
          {meta.feedbackWanted && <AdminBadge label="Feedback" tone="neutral" />}
          {build.workspace.github.status === 'connected' && (
            <AdminBadge label="Repo" tone="neutral" />
          )}
        </div>
      </AdminTableCell>
      <AdminTableCell>
        <div className="flex flex-wrap gap-1">
          <AdminActionButton onClick={onFeatured}>{featured ? 'Unfeature' : 'Feature'}</AdminActionButton>
          <Link to={`/app/builds/${build.id}?tab=settings`}>
            <AdminActionButton>Settings</AdminActionButton>
          </Link>
        </div>
      </AdminTableCell>
    </AdminTableRow>
  )
}
