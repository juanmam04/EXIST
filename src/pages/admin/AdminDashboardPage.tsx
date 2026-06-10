import { Link } from 'react-router-dom'
import { useAdmin } from '../../context/AdminContext'
import { AdminMetricCard } from '../../components/admin/AdminMetricCard'
import { AdminFunnelBar } from '../../components/admin/AdminGuideSection'
import { Button } from '../../components/ui/Button'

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

  const funnelMax = Math.max(metrics.totalIdeas, metrics.totalBuilds, 1)

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Dashboard</h2>
          <p className="mt-1 text-sm text-exist-muted">
            Think → Ideas → Builds → Public → Launch. Full product funnel.
          </p>
        </div>
        <Link to="/admin/guide">
          <Button variant="secondary" size="sm">
            Platform guide
          </Button>
        </Link>
      </div>

      <section className="rounded-xl border border-exist-border bg-exist-surface/30 p-5">
        <h3 className="mb-4 text-sm font-medium text-white">Product funnel</h3>
        <div className="space-y-3">
          <AdminFunnelBar label="Ideas saved" value={metrics.totalIdeas} max={funnelMax} tone="violet" />
          <AdminFunnelBar
            label="Ready to build"
            value={metrics.ideasReadyToBuild}
            max={funnelMax}
            tone="violet"
          />
          <AdminFunnelBar label="Builds created" value={metrics.totalBuilds} max={funnelMax} tone="blue" />
          <AdminFunnelBar
            label="Public on Explore"
            value={metrics.publicBuilds}
            max={funnelMax}
            tone="emerald"
          />
          <AdminFunnelBar
            label="Launched"
            value={metrics.launchedBuilds}
            max={funnelMax}
            tone="amber"
          />
        </div>
      </section>

      <div>
        <h3 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">Thinking</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AdminMetricCard label="Ideas saved" value={metrics.totalIdeas} />
          <AdminMetricCard label="Ready to build" value={metrics.ideasReadyToBuild} />
          <AdminMetricCard label="Converted to Build" value={metrics.ideasConverted} />
          <AdminMetricCard label="Ask EXIST messages" value={metrics.askExistMessages} />
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">Builds</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <AdminMetricCard label="Total builds" value={metrics.totalBuilds} />
          <AdminMetricCard label="Builds today" value={metrics.buildsToday} />
          <AdminMetricCard label="Active builds" value={metrics.activeBuilds} />
          <AdminMetricCard label="Public builds" value={metrics.publicBuilds} />
          <AdminMetricCard label="Featured" value={metrics.featuredBuilds} />
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
          Network & monetization
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <AdminMetricCard label="Launching" value={metrics.launchingBuilds} />
          <AdminMetricCard label="Launched" value={metrics.launchedBuilds} />
          <AdminMetricCard label="Feedback wanted" value={metrics.feedbackWantedBuilds} />
          <AdminMetricCard label="Total users" value={metrics.totalUsers} />
          <AdminMetricCard label="Free users" value={metrics.freeUsers} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AdminMetricCard label="Builder waitlist" value={metrics.builderWaitlist} />
        <AdminMetricCard label="Studio waitlist" value={metrics.studioWaitlist} />
        <AdminMetricCard label="Upgrade modal views" value={metrics.upgradeModalViews} />
        <AdminMetricCard label="Upgrade clicks" value={metrics.upgradeModalClicks} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <QuickLink to="/admin/guide" title="Platform guide" desc="How to publish & use the network" />
        <QuickLink to="/admin/ideas" title="Ideas" desc={`${metrics.totalIdeas} saved ideas`} />
        <QuickLink to="/admin/network" title="Network" desc={`${metrics.publicBuilds} public builds`} />
        <QuickLink to="/admin/launches" title="Launches" desc={`${metrics.launchedBuilds} launched`} />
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

function QuickLink({ to, title, desc }: { to: string; title: string; desc: string }) {
  return (
    <Link
      to={to}
      className="rounded-xl border border-exist-border bg-exist-surface/30 p-4 transition-colors hover:border-zinc-600"
    >
      <p className="text-sm font-medium text-white">{title}</p>
      <p className="mt-1 text-xs text-exist-muted">{desc}</p>
    </Link>
  )
}
