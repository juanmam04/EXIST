import type { AdminUserRow } from '../../types/admin'
import type { Build } from '../../types/build'
import { Modal } from '../ui/Modal'
import { AdminBadge } from './AdminBadge'
import { RoleBadge } from '../ui/RoleBadge'

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

interface UserDetailModalProps {
  user: AdminUserRow | null
  builds: Build[]
  onClose: () => void
}

export function UserDetailModal({ user, builds, onClose }: UserDetailModalProps) {
  if (!user) return null
  const userBuilds = builds.filter((b) => b.userId === user.id)

  return (
    <Modal open={Boolean(user)} onClose={onClose} title={user.name}>
      <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Email</p>
            <p className="mt-0.5 text-sm text-white">{user.email}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Plan</p>
            <div className="mt-1">
              <AdminBadge label={user.plan} tone={user.plan} />
            </div>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Role</p>
            <div className="mt-1">
              <RoleBadge role={user.role === 'admin' ? 'admin' : 'user'} size="md" />
            </div>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Joined</p>
            <p className="mt-0.5 text-sm text-zinc-300">{fmt(user.joined)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Last active</p>
            <p className="mt-0.5 text-sm text-zinc-300">{fmt(user.lastActive)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Waitlist</p>
            <p className="mt-0.5 text-sm text-zinc-300">{user.waitlist}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Sessions</p>
            <p className="mt-0.5 text-sm text-zinc-300">{user.sessions}</p>
          </div>
        </div>

        <div>
          <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Builds ({userBuilds.length})
          </p>
          {userBuilds.length === 0 ? (
            <p className="text-sm text-exist-muted">No builds yet.</p>
          ) : (
            <ul className="space-y-2">
              {userBuilds.map((b) => (
                <li
                  key={b.id}
                  className="rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm"
                >
                  <p className="font-medium text-white">{b.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-exist-muted">{b.originalIdea}</p>
                  <div className="mt-2 flex gap-2">
                    <AdminBadge label={b.workspace.currentMode} tone={b.workspace.currentMode} />
                    <span className="text-xs text-zinc-600">{fmt(b.updatedAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Recent activity
          </p>
          <ul className="space-y-1.5 text-sm text-zinc-400">
            <li>· {user.builds} build{user.builds !== 1 ? 's' : ''} created</li>
            <li>· {user.sessions} session{user.sessions !== 1 ? 's' : ''} generated</li>
            {user.waitlist !== '—' && <li>· On {user.waitlist} waitlist</li>}
            {user.disabled && <li className="text-red-400">· Account disabled (mock)</li>}
          </ul>
        </div>
      </div>
    </Modal>
  )
}
