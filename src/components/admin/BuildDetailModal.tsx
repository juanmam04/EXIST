import type { Build } from '../../types/build'
import { Modal } from '../ui/Modal'
import { AdminBadge } from './AdminBadge'

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

interface BuildDetailModalProps {
  build: Build | null
  ownerName: string
  featured?: boolean
  onClose: () => void
}

export function BuildDetailModal({
  build,
  ownerName,
  featured,
  onClose,
}: BuildDetailModalProps) {
  if (!build) return null
  const ws = build.workspace

  return (
    <Modal open={Boolean(build)} onClose={onClose} title={build.name}>
      <div className="max-h-[75vh] space-y-5 overflow-y-auto pr-1">
        <div className="flex flex-wrap gap-2">
          <AdminBadge label={ws.currentMode} tone={ws.currentMode} />
          {featured && <AdminBadge label="Featured" tone="builder" />}
          {ws.publicMeta.isPublic ? (
            <AdminBadge label="Public" tone="builder" />
          ) : (
            <AdminBadge label="Private" tone="neutral" />
          )}
          <span className="text-xs text-zinc-600">Owner: {ownerName}</span>
        </div>

        {ws.publicMeta.isPublic && (
          <section>
            <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Public page
            </p>
            <p className="mt-1 text-sm">
              <a
                href={`/p/${ws.publicMeta.slug}`}
                target="_blank"
                rel="noreferrer"
                className="text-exist-accent hover:underline"
              >
                /p/{ws.publicMeta.slug}
              </a>
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Category: {ws.publicMeta.category || '—'} · Followers: {ws.publicMeta.followerCount} ·
              Waitlist: {ws.publicMeta.waitlistCount}
            </p>
          </section>
        )}

        <section>
          <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Original idea
          </p>
          <p className="mt-1 text-sm leading-relaxed text-zinc-300">{build.originalIdea}</p>
        </section>

        <section>
          <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            What you&apos;re building
          </p>
          <p className="mt-1 text-sm leading-relaxed text-zinc-300">
            {build.executionSystem.whatYoureBuilding}
          </p>
        </section>

        <section>
          <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Current objective
          </p>
          <p className="mt-1 text-sm text-white">{ws.currentObjective}</p>
          <p className="mt-1 text-xs text-exist-muted">Next: {ws.nextAction}</p>
        </section>

        <section>
          <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Decisions ({ws.decisions.length})
          </p>
          <ul className="space-y-1.5">
            {ws.decisions.map((d) => (
              <li
                key={d.id}
                className="rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-zinc-300"
              >
                {d.text}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Sessions ({ws.sessions.length})
          </p>
          <ul className="space-y-2">
            {ws.sessions.map((s) => (
              <li
                key={s.id}
                className="rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-white">
                    {s.number}. {s.title}
                  </span>
                  <AdminBadge label={s.status.replace(/_/g, ' ')} tone="neutral" />
                </div>
                <p className="mt-1 text-xs text-exist-muted">{s.goal}</p>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Feedback ({ws.feedback.length})
          </p>
          {ws.feedback.length === 0 ? (
            <p className="text-sm text-exist-muted">No feedback yet.</p>
          ) : (
            <ul className="space-y-2">
              {ws.feedback.map((f) => (
                <li
                  key={f.id}
                  className="rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-zinc-300"
                >
                  {f.raw}
                  <p className="mt-1 text-xs text-zinc-600">{fmt(f.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex gap-4 text-xs text-zinc-600">
          <span>Build readiness: {ws.buildReadiness}%</span>
          <span>Launch readiness: {ws.launchReadiness}%</span>
          <span>Updated {fmt(build.updatedAt)}</span>
        </div>
      </div>
    </Modal>
  )
}
