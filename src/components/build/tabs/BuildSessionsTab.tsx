import type { Build, SessionStatus } from '../../../types/build'
import { useBuilds } from '../../../context/BuildsContext'

const STATUS_LABEL: Record<SessionStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  done: 'Done',
}

function StatusBadge({ status }: { status: SessionStatus }) {
  const colors = {
    not_started: 'border-zinc-700 text-zinc-500',
    in_progress: 'border-exist-accent/30 text-exist-accent',
    done: 'border-emerald-500/30 text-emerald-400',
  }
  return (
    <span className={`rounded border px-2 py-0.5 text-[10px] font-medium ${colors[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  )
}

const STATUS_OPTIONS: SessionStatus[] = ['not_started', 'in_progress', 'done']

export function BuildSessionsTab({ build }: { build: Build }) {
  const { canAddSessionToBuild, openUpgradeModal, updateBuild } = useBuilds()

  const setSessionStatus = (sessionId: string, status: SessionStatus) => {
    updateBuild(build.id, (b) => ({
      ...b,
      workspace: {
        ...b.workspace,
        sessions: b.workspace.sessions.map((s) => (s.id === sessionId ? { ...s, status } : s)),
      },
    }))
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-exist-muted">
        Status is manual — mark progress as you ship. EXIST does not auto-detect your codebase yet.
      </p>

      {build.workspace.sessions.map((s) => (
        <article
          key={s.id}
          className="rounded-xl border border-exist-border bg-exist-surface/40 p-5"
        >
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-mono text-zinc-600">
                Session {String(s.number).padStart(2, '0')}
              </p>
              <h3 className="mt-0.5 font-medium text-white">{s.title}</h3>
            </div>
            <StatusBadge status={s.status} />
          </div>

          <p className="mb-4 text-sm text-zinc-400">{s.goal}</p>

          <div className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <p className="mb-1 text-[10px] uppercase tracking-wider text-zinc-600">Build</p>
              <p className="text-zinc-300">{s.whatToBuild}</p>
            </div>
            <div>
              <p className="mb-1 text-[10px] uppercase tracking-wider text-zinc-600">Do not build</p>
              <p className="text-zinc-500">{s.whatNotToBuild}</p>
            </div>
          </div>

          <div className="mt-4 border-t border-exist-border pt-4">
            <p className="mb-1 text-[10px] uppercase tracking-wider text-zinc-600">Done when</p>
            <p className="text-sm text-zinc-300">{s.doneCriteria}</p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {STATUS_OPTIONS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setSessionStatus(s.id, status)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${
                  s.status === status
                    ? 'border-exist-accent/40 bg-exist-accent/10 text-white'
                    : 'border-exist-border text-exist-muted hover:border-zinc-600 hover:text-zinc-300'
                }`}
              >
                {STATUS_LABEL[status]}
              </button>
            ))}
          </div>
        </article>
      ))}

      <button
        type="button"
        onClick={() => {
          if (!canAddSessionToBuild(build.id)) openUpgradeModal()
        }}
        className="w-full rounded-xl border border-dashed border-exist-border py-3 text-sm text-exist-muted transition-colors hover:border-zinc-600 hover:text-zinc-400"
      >
        + New session
      </button>
    </div>
  )
}
