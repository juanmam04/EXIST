import type { StudioState } from '../../types/studio'
import { STUDIO_EXPLANATIONS } from '../../services/buildAgent/studioExplanations'

type SideTab = 'changes' | 'versions' | 'blockers' | 'git' | 'advanced'

interface StudioSidePanelProps {
  studio: StudioState
  activeTab: SideTab
  onTabChange: (tab: SideTab) => void
  onRestoreVersion: (id: string) => void
  onCreatePr: () => void
}

const TABS: { id: SideTab; label: string }[] = [
  { id: 'changes', label: 'Cambios' },
  { id: 'versions', label: 'Versiones' },
  { id: 'blockers', label: 'Bloqueadores' },
  { id: 'git', label: 'Git' },
  { id: 'advanced', label: 'Avanzado' },
]

export function StudioSidePanel({
  studio,
  activeTab,
  onTabChange,
  onRestoreVersion,
  onCreatePr,
}: StudioSidePanelProps) {
  return (
    <div className="rounded-xl border border-exist-border bg-exist-surface/20">
      <div className="flex flex-wrap gap-1 border-b border-exist-border p-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onTabChange(t.id)}
            className={`rounded-lg px-2.5 py-1 text-xs ${
              activeTab === t.id ? 'bg-exist-accent/15 text-exist-accent' : 'text-zinc-500 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="max-h-64 overflow-y-auto p-3 text-sm">
        {activeTab === 'changes' && (
          <ul className="space-y-2">
            {studio.changes.length === 0 && <li className="text-zinc-500">Sin cambios todavía.</li>}
            {studio.changes.map((c) => (
              <li key={c.id} className="rounded-lg border border-exist-border px-3 py-2">
                <p className="text-zinc-200">{c.summary}</p>
                <p className="mt-1 text-[10px] text-zinc-600">{c.areas.join(' · ')}</p>
              </li>
            ))}
          </ul>
        )}

        {activeTab === 'versions' && (
          <ul className="space-y-2">
            {studio.versions.map((v) => (
              <li key={v.id}>
                <button
                  type="button"
                  onClick={() => onRestoreVersion(v.id)}
                  className={`w-full rounded-lg border px-3 py-2 text-left text-xs ${
                    v.id === studio.activeVersionId
                      ? 'border-exist-accent/30 bg-exist-accent/10 text-white'
                      : 'border-exist-border text-zinc-400 hover:text-white'
                  }`}
                >
                  {v.summary}
                </button>
              </li>
            ))}
          </ul>
        )}

        {activeTab === 'blockers' && (
          <ul className="space-y-2">
            {studio.launchBlockers.filter((b) => !b.resolved).length === 0 && (
              <li className="text-emerald-400/80">Sin bloqueadores críticos.</li>
            )}
            {studio.launchBlockers
              .filter((b) => !b.resolved)
              .map((b) => (
                <li key={b.id} className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-amber-100/90">
                  <p className="font-medium">{b.label}</p>
                  <p className="mt-1 text-xs text-amber-200/70">{b.simpleExplanation}</p>
                </li>
              ))}
          </ul>
        )}

        {activeTab === 'git' && (
          <div className="space-y-3">
            <p className="text-xs text-zinc-400">
              {studio.gitStatus.synced
                ? 'Sincronizado con GitHub (mock).'
                : `${studio.gitStatus.pendingChanges} cambio(s) sin sincronizar.`}
            </p>
            {studio.gitStatus.prUrl && (
              <a href={studio.gitStatus.prUrl} className="block text-xs text-exist-accent hover:underline">
                Ver PR ({studio.gitStatus.prStatus})
              </a>
            )}
            <button
              type="button"
              onClick={onCreatePr}
              disabled={studio.gitStatus.synced && studio.gitStatus.pendingChanges === 0}
              className="rounded-lg border border-exist-border px-3 py-1.5 text-xs text-white hover:bg-white/5 disabled:opacity-40"
            >
              Crear PR (mock)
            </button>
            <p className="text-[10px] text-zinc-600">{STUDIO_EXPLANATIONS.github.simple}</p>
          </div>
        )}

        {activeTab === 'advanced' && (
          <div className="space-y-4 text-xs">
            <div>
              <p className="font-medium text-zinc-300">Variables de entorno</p>
              <p className="mt-1 text-zinc-600">{STUDIO_EXPLANATIONS.envVars.simple}</p>
              <ul className="mt-2 space-y-1">
                {studio.envVars.map((e) => (
                  <li key={e.key} className="rounded border border-exist-border px-2 py-1">
                    <code className="text-exist-accent">{e.key}</code>
                    <span className="ml-2 text-zinc-500">{e.configured ? '✓' : 'pendiente'}</span>
                    <p className="text-zinc-600">{e.simpleExplanation}</p>
                  </li>
                ))}
                {studio.envVars.length === 0 && <li className="text-zinc-600">Ninguna todavía.</li>}
              </ul>
            </div>
            <div>
              <p className="font-medium text-zinc-300">Setup externo</p>
              <ul className="mt-2 space-y-1">
                {studio.externalSetup.map((s) => (
                  <li key={s.id} className="rounded border border-exist-border px-2 py-1">
                    {s.title} — {s.status}
                    <p className="text-zinc-600">{s.simpleExplanation}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-medium text-zinc-300">Archivos ({studio.files.length})</p>
              <ul className="mt-1 text-zinc-600">
                {studio.files.map((f) => (
                  <li key={f.path}>{f.path}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-medium text-zinc-300">Activity log</p>
              <ul className="mt-1 max-h-24 overflow-y-auto text-zinc-600">
                {studio.activityLog.slice(0, 8).map((a) => (
                  <li key={a.id}>{a.message}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export type { SideTab }
