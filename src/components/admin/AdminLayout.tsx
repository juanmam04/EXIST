import { Link, NavLink, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAdmin } from '../../context/AdminContext'
import { getUserRole } from '../../lib/adminAuth'
import { Logo } from '../brand/Logo'
import { Button } from '../ui/Button'
import { RoleBadge } from '../ui/RoleBadge'

const NAV: { to: string; label: string; end?: boolean }[] = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/guide', label: 'Guide' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/ideas', label: 'Ideas' },
  { to: '/admin/builds', label: 'Builds' },
  { to: '/admin/network', label: 'Network' },
  { to: '/admin/launches', label: 'Launches' },
  { to: '/admin/waitlist', label: 'Waitlist' },
  { to: '/admin/feedback', label: 'Feedback' },
  { to: '/admin/plans', label: 'Plans' },
]

interface AdminLayoutProps {
  children: ReactNode
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { adminUser, searchQuery, setSearchQuery } = useAdmin()
  const location = useLocation()

  const initials = adminUser.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="admin-shell flex min-h-screen bg-exist-bg">
      <aside className="admin-sidebar hidden w-56 shrink-0 flex-col border-r border-exist-border bg-[#0a0a0c] lg:flex">
        <div className="border-b border-exist-border px-5 py-5">
          <Link to="/" className="inline-flex items-baseline">
            <Logo size="sm" />
          </Link>
          <p className="mt-3 text-[10px] font-medium uppercase tracking-[0.2em] text-exist-muted">
            Admin
          </p>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {NAV.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-exist-accent/10 text-exist-accent'
                    : 'text-exist-muted hover:bg-white/[0.03] hover:text-white'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="admin-header sticky top-0 z-40 flex flex-wrap items-center gap-3 border-b border-exist-border bg-exist-bg/95 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3 lg:hidden">
            <Link to="/" className="shrink-0">
              <Logo size="sm" />
            </Link>
          </div>

          <h1 className="text-sm font-semibold text-white">Admin</h1>

          <div className="flex flex-1 justify-center px-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users, builds, emails…"
              className="w-full max-w-md rounded-lg border border-exist-border bg-exist-surface px-3 py-1.5 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/40 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-exist-border bg-exist-surface text-xs font-medium text-white">
                {initials}
              </div>
              <div className="text-right">
                <div className="flex items-center justify-end gap-2">
                  <p className="text-xs font-medium text-white">{adminUser.name}</p>
                  <RoleBadge role={getUserRole(adminUser)} />
                </div>
                <p className="text-[11px] text-exist-muted">{adminUser.email}</p>
              </div>
            </div>
            <Link to="/app/builds">
              <Button variant="secondary" size="sm">
                Back to app
              </Button>
            </Link>
          </div>
        </header>

        {/* Mobile nav */}
        <div className="flex gap-1 overflow-x-auto border-b border-exist-border px-4 py-2 lg:hidden">
          {NAV.map(({ to, label, end }) => {
            const active = end ? location.pathname === to : location.pathname.startsWith(to)
            return (
              <Link
                key={to}
                to={to}
                className={`shrink-0 rounded-full px-3 py-1 text-xs transition-colors ${
                  active
                    ? 'bg-exist-accent/15 text-exist-accent'
                    : 'text-exist-muted hover:text-white'
                }`}
              >
                {label}
              </Link>
            )
          })}
        </div>

        <main className="admin-main flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  )
}
