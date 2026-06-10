import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../../context/AdminContext'
import { getBuildOwnerName } from '../../lib/adminData'
import { loadFeaturedBuildIds, toggleFeaturedBuild } from '../../lib/adminStorage'
import { AdminBadge } from '../../components/admin/AdminBadge'
import {
  AdminActionButton,
  AdminTable,
  AdminTableCell,
  AdminTableRow,
} from '../../components/admin/AdminTable'
import { BuildDetailModal } from '../../components/admin/BuildDetailModal'
import type { Build } from '../../types/build'

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function AdminBuildsPage() {
  const { data, refresh, searchQuery } = useAdmin()
  const [selected, setSelected] = useState<Build | null>(null)
  const [featuredIds, setFeaturedIds] = useState(() => loadFeaturedBuildIds())
  const [sessionsBuild, setSessionsBuild] = useState<Build | null>(null)

  const builds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return data.builds
    return data.builds.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.originalIdea.toLowerCase().includes(q) ||
        getBuildOwnerName(b, data.users).toLowerCase().includes(q),
    )
  }, [data.builds, data.users, searchQuery])

  const handleFeatured = (id: string) => {
    const next = toggleFeaturedBuild(id)
    setFeaturedIds(next)
    refresh()
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Builds</h2>
        <p className="mt-1 text-sm text-exist-muted">{builds.length} builds</p>
      </div>

      <AdminTable
        columns={[
          'Build',
          'Public',
          'Original idea',
          'Owner',
          'Mode',
          'Build %',
          'Launch %',
          'Sessions',
          'Updated',
          'Actions',
        ]}
        isEmpty={builds.length === 0}
      >
        {builds.map((build) => {
          const owner = getBuildOwnerName(build, data.users)
          const featured = featuredIds.includes(build.id)
          const isPublic = build.workspace.publicMeta.isPublic
          const slug = build.workspace.publicMeta.slug
          return (
            <AdminTableRow key={build.id}>
              <AdminTableCell>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-white">{build.name}</span>
                  {featured && <AdminBadge label="Featured" tone="builder" />}
                </div>
              </AdminTableCell>
              <AdminTableCell>
                {isPublic ? (
                  <a
                    href={`/p/${slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-exist-accent hover:underline"
                  >
                    Public
                  </a>
                ) : (
                  <span className="text-xs text-zinc-600">Private</span>
                )}
              </AdminTableCell>
              <AdminTableCell className="max-w-[200px] truncate text-exist-muted">
                {build.originalIdea}
              </AdminTableCell>
              <AdminTableCell className="text-exist-muted">{owner}</AdminTableCell>
              <AdminTableCell>
                <AdminBadge label={build.workspace.currentMode} tone={build.workspace.currentMode} />
              </AdminTableCell>
              <AdminTableCell>{build.workspace.buildReadiness}%</AdminTableCell>
              <AdminTableCell>{build.workspace.launchReadiness}%</AdminTableCell>
              <AdminTableCell>{build.workspace.sessions.length}</AdminTableCell>
              <AdminTableCell className="text-exist-muted">{fmt(build.updatedAt)}</AdminTableCell>
              <AdminTableCell>
                <div className="flex flex-wrap gap-1">
                  <AdminActionButton onClick={() => setSelected(build)}>View</AdminActionButton>
                  <AdminActionButton onClick={() => handleFeatured(build.id)}>
                    {featured ? 'Unfeature' : 'Featured'}
                  </AdminActionButton>
                  {!isPublic && (
                    <Link to={`/app/builds/${build.id}?tab=settings`}>
                      <AdminActionButton>Publish</AdminActionButton>
                    </Link>
                  )}
                  <AdminActionButton onClick={() => setSessionsBuild(build)}>
                    Sessions
                  </AdminActionButton>
                </div>
              </AdminTableCell>
            </AdminTableRow>
          )
        })}
      </AdminTable>

      <BuildDetailModal
        build={selected}
        ownerName={selected ? getBuildOwnerName(selected, data.users) : ''}
        featured={selected ? featuredIds.includes(selected.id) : false}
        onClose={() => setSelected(null)}
      />

      {sessionsBuild && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSessionsBuild(null)}
          />
          <div className="relative max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-xl border border-exist-border bg-exist-surface p-6">
            <h3 className="text-lg font-semibold text-white">
              Sessions — {sessionsBuild.name}
            </h3>
            <ul className="mt-4 space-y-2">
              {sessionsBuild.workspace.sessions.map((s) => (
                <li
                  key={s.id}
                  className="rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm"
                >
                  <span className="font-medium text-white">
                    {s.number}. {s.title}
                  </span>
                  <AdminBadge label={s.status.replace(/_/g, ' ')} tone="neutral" />
                  <p className="mt-1 text-xs text-exist-muted">{s.goal}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
