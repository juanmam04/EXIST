import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../../context/AdminContext'
import { AdminBadge } from '../../components/admin/AdminBadge'
import {
  AdminActionButton,
  AdminTable,
  AdminTableCell,
  AdminTableRow,
} from '../../components/admin/AdminTable'
import { IDEA_STATUS_LABELS } from '../../types/idea'
import type { Idea } from '../../types/idea'

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function IdeaDetailPanel({ idea, onClose }: { idea: Idea; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl border border-exist-border bg-exist-surface p-6">
        <h3 className="text-lg font-semibold text-white">{idea.title}</h3>
        <p className="mt-1 text-sm text-exist-muted">{IDEA_STATUS_LABELS[idea.status]}</p>
        <p className="mt-4 text-sm leading-relaxed text-zinc-300">{idea.summary || idea.rawText}</p>
        <div className="mt-4 grid gap-2 text-xs text-zinc-500">
          {idea.productType && <p>Product: {idea.productType}</p>}
          {idea.targetUser && <p>Target: {idea.targetUser}</p>}
          {idea.mvpSummary && <p>MVP: {idea.mvpSummary}</p>}
          <p>Messages: {idea.conversationHistory.length}</p>
          {idea.convertedBuildId && (
            <Link to={`/app/builds/${idea.convertedBuildId}`} className="text-exist-accent hover:underline">
              → View converted Build
            </Link>
          )}
        </div>
        <div className="mt-6 flex gap-2">
          <Link to={`/app/ideas/${idea.id}`}>
            <AdminActionButton>Open in app</AdminActionButton>
          </Link>
        </div>
      </div>
    </div>
  )
}

export function AdminIdeasPage() {
  const { data, searchQuery } = useAdmin()
  const [selected, setSelected] = useState<Idea | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const ideas = useMemo(() => {
    let list = data.ideas.filter((i) => i.status !== 'archived')
    if (statusFilter !== 'all') list = list.filter((i) => i.status === statusFilter)
    const q = searchQuery.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.summary.toLowerCase().includes(q) ||
        i.rawText.toLowerCase().includes(q),
    )
  }, [data.ideas, searchQuery, statusFilter])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Ideas</h2>
        <p className="mt-1 text-sm text-exist-muted">
          Saved thinking from Think Space — separate from Builds until conversion.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {(
          [
            ['all', 'All active', data.metrics.totalIdeas],
            ['saved', 'Saved', data.ideaCounts.saved],
            ['exploring', 'Exploring', data.ideaCounts.exploring],
            ['refined', 'Refined', data.ideaCounts.refined],
            ['ready_to_build', 'Ready', data.ideaCounts.readyToBuild],
            ['converted', 'Converted', data.ideaCounts.converted],
          ] as const
        ).map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={`rounded-xl border px-4 py-3 text-left transition-colors ${
              statusFilter === key
                ? 'border-exist-accent/40 bg-exist-accent/10'
                : 'border-exist-border bg-exist-surface/30 hover:border-zinc-600'
            }`}
          >
            <p className="text-2xl font-semibold text-white">{count}</p>
            <p className="text-xs text-exist-muted">{label}</p>
          </button>
        ))}
      </div>

      <AdminTable
        columns={['Title', 'Status', 'Product', 'Target', 'Messages', 'Updated', 'Actions']}
        isEmpty={ideas.length === 0}
      >
        {ideas.map((idea) => (
          <AdminTableRow key={idea.id}>
            <AdminTableCell>
              <span className="font-medium text-white">{idea.title}</span>
            </AdminTableCell>
            <AdminTableCell>
              <AdminBadge label={IDEA_STATUS_LABELS[idea.status]} tone="neutral" />
            </AdminTableCell>
            <AdminTableCell className="text-exist-muted">{idea.productType || '—'}</AdminTableCell>
            <AdminTableCell className="max-w-[140px] truncate text-exist-muted">
              {idea.targetUser || '—'}
            </AdminTableCell>
            <AdminTableCell>{idea.conversationHistory.length}</AdminTableCell>
            <AdminTableCell className="text-exist-muted">{fmt(idea.updatedAt)}</AdminTableCell>
            <AdminTableCell>
              <AdminActionButton onClick={() => setSelected(idea)}>View</AdminActionButton>
            </AdminTableCell>
          </AdminTableRow>
        ))}
      </AdminTable>

      {ideas.length === 0 && (
        <p className="text-center text-sm text-zinc-600">
          Ideas live in localStorage (<code>exist_ideas</code>) until backend sync exists.
        </p>
      )}

      {selected && <IdeaDetailPanel idea={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
