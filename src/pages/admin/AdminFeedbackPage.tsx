import { useMemo } from 'react'
import { useAdmin } from '../../context/AdminContext'
import { updateFeedbackStatus } from '../../lib/adminStorage'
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

export function AdminFeedbackPage() {
  const { data, refresh, searchQuery } = useAdmin()

  const feedback = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return data.feedback
    return data.feedback.filter(
      (f) =>
        f.userName.toLowerCase().includes(q) ||
        f.userEmail.toLowerCase().includes(q) ||
        f.buildName?.toLowerCase().includes(q) ||
        f.message.toLowerCase().includes(q) ||
        f.type.includes(q),
    )
  }, [data.feedback, searchQuery])

  const handleReviewed = (id: string) => {
    updateFeedbackStatus(id, 'reviewed')
    refresh()
  }

  const handleInsight = (id: string) => {
    updateFeedbackStatus(id, 'reviewed')
    refresh()
    // mock only — no real insight pipeline
    console.info('[Admin] Converted feedback to insight (mock):', id)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Feedback</h2>
        <p className="mt-1 text-sm text-exist-muted">
          Questions, blockers and requests — where users get stuck.
        </p>
      </div>

      <AdminTable
        columns={['User', 'Build', 'Type', 'Message', 'Created', 'Status', 'Actions']}
        isEmpty={feedback.length === 0}
      >
        {feedback.map((item) => (
          <AdminTableRow key={item.id}>
            <AdminTableCell>
              <p className="text-white">{item.userName}</p>
              <p className="text-xs text-exist-muted">{item.userEmail}</p>
            </AdminTableCell>
            <AdminTableCell className="text-exist-muted">{item.buildName ?? '—'}</AdminTableCell>
            <AdminTableCell>
              <AdminBadge label={item.type} tone={item.type} />
            </AdminTableCell>
            <AdminTableCell className="max-w-[240px]">
              <p className="line-clamp-2 text-sm text-zinc-300">{item.message}</p>
            </AdminTableCell>
            <AdminTableCell className="text-exist-muted">{fmt(item.createdAt)}</AdminTableCell>
            <AdminTableCell>
              <AdminBadge label={item.status} tone={item.status} />
            </AdminTableCell>
            <AdminTableCell>
              <div className="flex flex-wrap gap-1">
                {item.status === 'new' && (
                  <AdminActionButton onClick={() => handleReviewed(item.id)}>
                    Mark reviewed
                  </AdminActionButton>
                )}
                <AdminActionButton onClick={() => handleInsight(item.id)}>
                  To insight
                </AdminActionButton>
              </div>
            </AdminTableCell>
          </AdminTableRow>
        ))}
      </AdminTable>
    </div>
  )
}
