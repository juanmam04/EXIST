import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { isAdminUser } from '../../lib/adminAuth'
import { RoleBadge } from '../ui/RoleBadge'

/** Admin-only shortcut — invisible to regular users. */
export function AdminPanelLink() {
  const { user, profile } = useAuth()

  if (!user || !isAdminUser(user, profile)) return null

  return (
    <div className="rounded-xl border border-exist-accent/20 bg-exist-accent/5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wider text-exist-muted uppercase">Admin</p>
          <div className="mt-2">
            <RoleBadge role="admin" size="md" />
          </div>
        </div>
        <Link
          to="/admin"
          className="text-sm text-exist-accent transition-colors hover:text-exist-accent-hover"
        >
          Open Admin Panel →
        </Link>
      </div>
    </div>
  )
}
