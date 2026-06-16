import { Link, NavLink, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAdmin } from '../../context/AdminContext'
import { getUserRole } from '../../lib/adminAuth'
import { Logo } from '../brand/Logo'
import { Button } from '../ui/Button'
import { RoleBadge } from '../ui/RoleBadge'
import { useTranslation } from 'react-i18next'

const NAV: { to: string; key: string; end?: boolean }[] = [
  { to: '/admin', key: 'admin.dashboard', end: true },
  { to: '/admin/guide', key: 'admin.guide' },
  { to: '/admin/users', key: 'admin.users' },
  { to: '/admin/ideas', key: 'admin.ideas' },
  { to: '/admin/builds', key: 'admin.builds' },
  { to: '/admin/network', key: 'admin.network' },
  { to: '/admin/launches', key: 'admin.launches' },
  { to: '/admin/waitlist', key: 'admin.waitlist' },
  { to: '/admin/feedback', key: 'admin.feedback' },
  { to: '/admin/plans', key: 'admin.plans' },
]

interface AdminLayoutProps {
  children: ReactNode
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { t } = useTranslation()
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
            {t('admin.title')}
          </p>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {NAV.map(({ to, key, end }) => (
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
              {t(key)}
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

          <h1 className="text-sm font-semibold text-white">{t('admin.title')}</h1>

          <div className="flex flex-1 justify-center px-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('admin.searchPlaceholder')}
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
                {t('admin.backToApp')}
              </Button>
            </Link>
          </div>
        </header>

        {/* Mobile nav */}
        <div className="flex gap-1 overflow-x-auto border-b border-exist-border px-4 py-2 lg:hidden">
          {NAV.map(({ to, key, end }) => {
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
                {t(key)}
              </Link>
            )
          })}
        </div>

        <main className="admin-main flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  )
}
