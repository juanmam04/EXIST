import { useMemo, useState } from 'react'
import { useAdmin } from '../../context/AdminContext'
import { updateWaitlistStatus } from '../../lib/adminStorage'
import { AdminBadge } from '../../components/admin/AdminBadge'
import {
  AdminActionButton,
  AdminTable,
  AdminTableCell,
  AdminTableRow,
} from '../../components/admin/AdminTable'
import type { AdminWaitlistPlan } from '../../types/admin'

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function AdminWaitlistPage() {
  const { data, refresh, searchQuery } = useAdmin()
  const [tab, setTab] = useState<AdminWaitlistPlan>('builder')
  const [copied, setCopied] = useState<string | null>(null)

  const entries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return data.waitlist
      .filter((e) => e.plan === tab)
      .filter(
        (e) =>
          !q ||
          e.email.toLowerCase().includes(q) ||
          e.name?.toLowerCase().includes(q) ||
          e.source.includes(q),
      )
  }, [data.waitlist, tab, searchQuery])

  const handleContacted = (id: string) => {
    updateWaitlistStatus(id, 'contacted')
    refresh()
  }

  const handleCopy = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email)
      setCopied(email)
      setTimeout(() => setCopied(null), 2000)
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Waitlist</h2>
        <p className="mt-1 text-sm text-exist-muted">Builder and Studio interest signals.</p>
      </div>

      <div className="flex gap-2">
        {(['builder', 'studio'] as const).map((plan) => (
          <button
            key={plan}
            type="button"
            onClick={() => setTab(plan)}
            className={`rounded-lg px-4 py-2 text-sm capitalize transition-colors ${
              tab === plan
                ? 'bg-exist-accent/15 text-exist-accent'
                : 'text-exist-muted hover:bg-white/[0.03] hover:text-white'
            }`}
          >
            {plan}
            <span className="ml-2 text-xs opacity-70">
              {data.waitlist.filter((e) => e.plan === plan).length}
            </span>
          </button>
        ))}
      </div>

      <AdminTable
        columns={['Name / email', 'Plan', 'Source', 'Created', 'Status', 'Actions']}
        isEmpty={entries.length === 0}
        empty={`No ${tab} waitlist entries.`}
      >
        {entries.map((entry) => (
          <AdminTableRow key={entry.id}>
            <AdminTableCell>
              <p className="font-medium text-white">{entry.name ?? '—'}</p>
              <p className="text-xs text-exist-muted">{entry.email}</p>
            </AdminTableCell>
            <AdminTableCell>
              <AdminBadge label={entry.plan} tone={entry.plan} />
            </AdminTableCell>
            <AdminTableCell className="text-exist-muted">{entry.source.replace(/_/g, ' ')}</AdminTableCell>
            <AdminTableCell className="text-exist-muted">{fmt(entry.createdAt)}</AdminTableCell>
            <AdminTableCell>
              <AdminBadge label={entry.status} tone={entry.status} />
            </AdminTableCell>
            <AdminTableCell>
              <div className="flex gap-1">
                {entry.status === 'new' && (
                  <AdminActionButton onClick={() => handleContacted(entry.id)}>
                    Mark contacted
                  </AdminActionButton>
                )}
                <AdminActionButton onClick={() => void handleCopy(entry.email)}>
                  {copied === entry.email ? 'Copied' : 'Copy email'}
                </AdminActionButton>
              </div>
            </AdminTableCell>
          </AdminTableRow>
        ))}
      </AdminTable>
    </div>
  )
}
