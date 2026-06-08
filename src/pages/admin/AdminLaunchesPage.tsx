import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../../context/AdminContext'
import { getBuildOwnerName } from '../../lib/adminData'
import type { Build } from '../../types/build'
import type { AdminUserRow } from '../../types/admin'
import { AdminBadge } from '../../components/admin/AdminBadge'
import {
  AdminActionButton,
  AdminTable,
  AdminTableCell,
  AdminTableRow,
} from '../../components/admin/AdminTable'

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function AdminLaunchesPage() {
  const { data, searchQuery } = useAdmin()

  const launchBuilds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    let list = data.builds.filter(
      (b) => b.workspace.stage === 'launching' || b.workspace.stage === 'launched',
    )
    if (!q) return list
    return list.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        getBuildOwnerName(b, data.users).toLowerCase().includes(q),
    )
  }, [data.builds, data.users, searchQuery])

  const launching = launchBuilds.filter((b) => b.workspace.stage === 'launching')
  const launched = launchBuilds.filter((b) => b.workspace.stage === 'launched')

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold text-white">Launches</h2>
        <p className="mt-1 text-sm text-exist-muted">
          Builds in launch mode — checklist, copy assets, and public updates.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Launching now" value={data.metrics.launchingBuilds} tone="amber" />
        <StatCard label="Launched" value={data.metrics.launchedBuilds} tone="emerald" />
        <StatCard label="Public + launching" value={launching.filter((b) => b.workspace.publicMeta.isPublic).length} />
      </div>

      <section className="rounded-xl border border-exist-border bg-exist-surface/30 p-5 text-sm text-exist-muted">
        <p>
          Para lanzar: workspace → tab <strong className="text-zinc-300">Launch</strong> → completar
          checklist → <em>Prepare launch</em>. El stage pasa a <code className="text-zinc-400">launching</code>.
          Builds públicos aparecen en Explore bajo “Recently launched”.
        </p>
      </section>

      {launching.length > 0 && (
        <LaunchSection title="Launching" builds={launching} users={data.users} />
      )}

      {launched.length > 0 && (
        <LaunchSection title="Launched" builds={launched} users={data.users} />
      )}

      {launchBuilds.length === 0 && (
        <p className="rounded-xl border border-exist-border px-6 py-12 text-center text-sm text-exist-muted">
          No builds in launch stages yet.
        </p>
      )}
    </div>
  )
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone?: 'amber' | 'emerald'
}) {
  const border =
    tone === 'amber'
      ? 'border-amber-500/20'
      : tone === 'emerald'
        ? 'border-emerald-500/20'
        : 'border-exist-border'
  return (
    <div className={`rounded-xl border ${border} bg-exist-surface/30 px-4 py-3`}>
      <p className="text-2xl font-semibold text-white">{value}</p>
      <p className="text-xs text-exist-muted">{label}</p>
    </div>
  )
}

function LaunchSection({
  title,
  builds,
  users,
}: {
  title: string
  builds: Build[]
  users: AdminUserRow[]
}) {
  return (
    <section>
      <h3 className="mb-3 text-sm font-medium text-white">{title}</h3>
      <AdminTable
        columns={['Build', 'Owner', 'Stage', 'Launch %', 'Public', 'Updated', 'Actions']}
        isEmpty={false}
      >
        {builds.map((build) => {
          const owner = getBuildOwnerName(build, users)
          const isPublic = build.workspace.publicMeta.isPublic
          return (
            <AdminTableRow key={build.id}>
              <AdminTableCell>
                <span className="font-medium text-white">{build.name}</span>
              </AdminTableCell>
              <AdminTableCell className="text-exist-muted">{owner}</AdminTableCell>
              <AdminTableCell>
                <AdminBadge label={build.workspace.stage} tone="neutral" />
              </AdminTableCell>
              <AdminTableCell>{build.workspace.launchReadiness}%</AdminTableCell>
              <AdminTableCell>
                {isPublic ? (
                  <AdminBadge label="Public" tone="builder" />
                ) : (
                  <span className="text-zinc-600">Private</span>
                )}
              </AdminTableCell>
              <AdminTableCell className="text-exist-muted">{fmt(build.updatedAt)}</AdminTableCell>
              <AdminTableCell>
                <Link to={`/app/builds/${build.id}?tab=launch`}>
                  <AdminActionButton>Launch tab</AdminActionButton>
                </Link>
              </AdminTableCell>
            </AdminTableRow>
          )
        })}
      </AdminTable>
    </section>
  )
}
