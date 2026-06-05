import { useAdmin } from '../../context/AdminContext'
import { AdminMetricCard } from '../../components/admin/AdminMetricCard'

function fmtTime(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 48) return `${hrs}h ago`
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function AdminDashboardPage() {
  const { data, searchQuery } = useAdmin()
  const { metrics, activity } = data

  const filteredActivity = searchQuery.trim()
    ? activity.filter(
        (e) =>
          e.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.userEmail?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.buildName?.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : activity

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold text-white">Dashboard</h2>
        <p className="mt-1 text-sm text-exist-muted">
          Product signals, usage and monetization at a glance.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <AdminMetricCard label="Total users" value={metrics.totalUsers} />
        <AdminMetricCard label="Total builds" value={metrics.totalBuilds} />
        <AdminMetricCard label="Builds today" value={metrics.buildsToday} />
        <AdminMetricCard label="Active builds" value={metrics.activeBuilds} />
        <AdminMetricCard label="Free users" value={metrics.freeUsers} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <AdminMetricCard label="Builder waitlist" value={metrics.builderWaitlist} />
        <AdminMetricCard label="Studio waitlist" value={metrics.studioWaitlist} />
        <AdminMetricCard label="Upgrade modal views" value={metrics.upgradeModalViews} />
        <AdminMetricCard label="Upgrade clicks" value={metrics.upgradeModalClicks} />
        <AdminMetricCard label="Ask EXIST messages" value={metrics.askExistMessages} />
      </div>

      <section>
        <h3 className="mb-3 text-sm font-medium text-white">Recent activity</h3>
        <div className="rounded-xl border border-exist-border bg-exist-surface divide-y divide-exist-border/60">
          {filteredActivity.slice(0, 12).map((event) => (
            <div
              key={event.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-white/[0.02]"
            >
              <div>
                <p className="text-sm text-white">{event.label}</p>
                <p className="mt-0.5 text-xs text-exist-muted">
                  {[event.userEmail, event.buildName].filter(Boolean).join(' · ')}
                </p>
              </div>
              <span className="text-xs text-zinc-600">{fmtTime(event.createdAt)}</span>
            </div>
          ))}
          {filteredActivity.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-exist-muted">No activity yet.</p>
          )}
        </div>
      </section>
    </div>
  )
}
