import { useMemo, useState } from 'react'
import { useAdmin } from '../../context/AdminContext'
import { AdminBadge } from '../../components/admin/AdminBadge'
import {
  AdminActionButton,
  AdminTable,
  AdminTableCell,
  AdminTableRow,
} from '../../components/admin/AdminTable'
import { UserDetailModal } from '../../components/admin/UserDetailModal'
import {
  setUserPlanOverride,
  toggleUserDisabled,
} from '../../lib/adminStorage'
import { isSupabaseConfigured } from '../../lib/supabase'
import { setUserRoleApi } from '../../services/adminApi'
import type { AdminUserRow } from '../../types/admin'

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function AdminUsersPage() {
  const { data, refresh, searchQuery } = useAdmin()
  const [selected, setSelected] = useState<AdminUserRow | null>(null)
  const [planMenu, setPlanMenu] = useState<string | null>(null)
  const [roleLoading, setRoleLoading] = useState<string | null>(null)

  const users = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return data.users
    return data.users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.plan.includes(q),
    )
  }, [data.users, searchQuery])

  const handlePlanChange = (userId: string, plan: AdminUserRow['plan']) => {
    setUserPlanOverride(userId, plan)
    setPlanMenu(null)
    refresh()
  }

  const handleDisable = (userId: string) => {
    toggleUserDisabled(userId)
    refresh()
  }

  const isRealUserId = (id: string) => !id.startsWith('mock-')

  const handleAdminRole = async (userId: string, makeAdmin: boolean) => {
    if (!isSupabaseConfigured()) return
    setRoleLoading(userId)
    try {
      await setUserRoleApi(userId, makeAdmin ? 'admin' : 'user')
      refresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not update role')
    } finally {
      setRoleLoading(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Users</h2>
        <p className="mt-1 text-sm text-exist-muted">{users.length} users</p>
      </div>

      <AdminTable
        columns={['Name', 'Email', 'Plan', 'Builds', 'Sessions', 'Joined', 'Last active', 'Waitlist', 'Actions']}
        isEmpty={users.length === 0}
        empty="No users match your search."
      >
        {users.map((user) => (
          <AdminTableRow key={user.id}>
            <AdminTableCell>
              <span className={user.disabled ? 'text-zinc-600 line-through' : 'text-white'}>
                {user.name}
              </span>
            </AdminTableCell>
            <AdminTableCell className="text-exist-muted">{user.email}</AdminTableCell>
            <AdminTableCell>
              <AdminBadge label={user.plan} tone={user.plan} />
            </AdminTableCell>
            <AdminTableCell>{user.builds}</AdminTableCell>
            <AdminTableCell>{user.sessions}</AdminTableCell>
            <AdminTableCell className="text-exist-muted">{fmt(user.joined)}</AdminTableCell>
            <AdminTableCell className="text-exist-muted">{fmt(user.lastActive)}</AdminTableCell>
            <AdminTableCell className="text-exist-muted">{user.waitlist}</AdminTableCell>
            <AdminTableCell>
              <div className="flex flex-wrap gap-1">
                <AdminActionButton onClick={() => setSelected(user)}>View</AdminActionButton>
                <div className="relative">
                  <AdminActionButton onClick={() => setPlanMenu(planMenu === user.id ? null : user.id)}>
                    Change plan
                  </AdminActionButton>
                  {planMenu === user.id && (
                    <div className="absolute top-full left-0 z-10 mt-1 min-w-[120px] rounded-lg border border-exist-border bg-exist-surface py-1 shadow-xl">
                      {(['free', 'builder', 'studio'] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => handlePlanChange(user.id, p)}
                          className="block w-full px-3 py-1.5 text-left text-xs text-exist-muted hover:bg-white/5 hover:text-white capitalize"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <AdminActionButton variant="danger" onClick={() => handleDisable(user.id)}>
                  {user.disabled ? 'Enable' : 'Disable'}
                </AdminActionButton>
                {isRealUserId(user.id) && isSupabaseConfigured() && (
                  <AdminActionButton
                    onClick={() => void handleAdminRole(user.id, user.role !== 'admin')}
                    disabled={roleLoading === user.id}
                  >
                    {roleLoading === user.id
                      ? '…'
                      : user.role === 'admin'
                        ? 'Remove admin'
                        : 'Make admin'}
                  </AdminActionButton>
                )}
              </div>
            </AdminTableCell>
          </AdminTableRow>
        ))}
      </AdminTable>

      <UserDetailModal
        user={selected}
        builds={data.builds}
        onClose={() => setSelected(null)}
      />
    </div>
  )
}
