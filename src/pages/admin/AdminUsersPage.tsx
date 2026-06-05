import { useEffect, useMemo, useRef, useState } from 'react'
import { useAdmin } from '../../context/AdminContext'
import { AdminBadge } from '../../components/admin/AdminBadge'
import { RoleBadge } from '../../components/ui/RoleBadge'
import {
  AdminTable,
  AdminTableCell,
  AdminTableRow,
} from '../../components/admin/AdminTable'
import { UserDetailModal } from '../../components/admin/UserDetailModal'
import { setUserPlanOverride, toggleUserDisabled } from '../../lib/adminStorage'
import { isSupabaseConfigured } from '../../lib/supabase'
import { setUserRoleApi } from '../../services/adminApi'
import type { AdminUserRow } from '../../types/admin'

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function AdminUsersPage() {
  const { data, refresh, searchQuery } = useAdmin()
  const [selected, setSelected] = useState<AdminUserRow | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [roleLoading, setRoleLoading] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!openMenuId) return
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current?.contains(e.target as Node)) return
      setOpenMenuId(null)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [openMenuId])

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
    setOpenMenuId(null)
    refresh()
  }

  const handleDisable = (userId: string) => {
    toggleUserDisabled(userId)
    setOpenMenuId(null)
    refresh()
  }

  const isRealUserId = (id: string) => !id.startsWith('mock-')

  const handleAdminRole = async (userId: string, makeAdmin: boolean) => {
    if (!isSupabaseConfigured()) return
    setRoleLoading(userId)
    setOpenMenuId(null)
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
        columns={['Name', 'Email', 'Role', 'Plan', 'Builds', 'Sessions', 'Joined', 'Last active', 'Waitlist', 'Actions']}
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
              <RoleBadge role={user.role === 'admin' ? 'admin' : 'user'} />
            </AdminTableCell>
            <AdminTableCell>
              <AdminBadge label={user.plan} tone={user.plan} />
            </AdminTableCell>
            <AdminTableCell>{user.builds}</AdminTableCell>
            <AdminTableCell>{user.sessions}</AdminTableCell>
            <AdminTableCell className="text-exist-muted">{fmt(user.joined)}</AdminTableCell>
            <AdminTableCell className="text-exist-muted">{fmt(user.lastActive)}</AdminTableCell>
            <AdminTableCell className="text-exist-muted">{user.waitlist}</AdminTableCell>
            <AdminTableCell className="w-[1%] whitespace-nowrap">
              <div
                ref={openMenuId === user.id ? menuRef : undefined}
                className="relative inline-block"
              >
                <button
                  type="button"
                  aria-expanded={openMenuId === user.id}
                  aria-haspopup="menu"
                  disabled={roleLoading === user.id}
                  onClick={(e) => {
                    e.stopPropagation()
                    setOpenMenuId((current) => (current === user.id ? null : user.id))
                  }}
                  className="rounded-lg border border-exist-border bg-black/30 px-3 py-1.5 text-xs text-exist-muted transition-colors hover:border-zinc-600 hover:text-white disabled:opacity-40"
                >
                  {roleLoading === user.id ? '…' : 'Actions'}
                </button>
                {openMenuId === user.id && (
                  <div
                    role="menu"
                    className="absolute top-full right-0 z-20 mt-1 min-w-[160px] rounded-lg border border-exist-border bg-[#121214] py-1 shadow-xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      className="block w-full px-3 py-2 text-left text-xs text-exist-muted hover:bg-white/5 hover:text-white"
                      onClick={() => {
                        setOpenMenuId(null)
                        setSelected(user)
                      }}
                    >
                      View details
                    </button>
                    <div className="my-1 border-t border-exist-border/60" />
                    <p className="px-3 py-1 text-[10px] uppercase tracking-wider text-zinc-600">Plan</p>
                    {(['free', 'builder', 'studio'] as const).map((plan) => (
                      <button
                        key={plan}
                        type="button"
                        role="menuitem"
                        className={`block w-full px-3 py-2 text-left text-xs capitalize hover:bg-white/5 ${
                          user.plan === plan ? 'text-exist-accent' : 'text-exist-muted hover:text-white'
                        }`}
                        onClick={() => handlePlanChange(user.id, plan)}
                      >
                        {plan}
                        {user.plan === plan ? ' ✓' : ''}
                      </button>
                    ))}
                    <div className="my-1 border-t border-exist-border/60" />
                    <button
                      type="button"
                      role="menuitem"
                      className="block w-full px-3 py-2 text-left text-xs text-red-400 hover:bg-red-500/10"
                      onClick={() => handleDisable(user.id)}
                    >
                      {user.disabled ? 'Enable user' : 'Disable user'}
                    </button>
                    {isRealUserId(user.id) && isSupabaseConfigured() && (
                      <button
                        type="button"
                        role="menuitem"
                        className="block w-full px-3 py-2 text-left text-xs text-exist-muted hover:bg-white/5 hover:text-white"
                        onClick={() => void handleAdminRole(user.id, user.role !== 'admin')}
                      >
                        {user.role === 'admin' ? 'Remove admin role' : 'Make admin'}
                      </button>
                    )}
                  </div>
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
