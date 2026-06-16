import type {
  LaunchReadinessItem,
  StudioActivity,
  StudioChange,
  StudioDrawerTab,
  StudioEnvVar,
  StudioGitSync,
  StudioState,
  StudioVersion,
} from '../../types/studio'
import { Button } from '../ui/Button'
import { useTranslation } from 'react-i18next'

const TABS: { id: StudioDrawerTab; key: string }[] = [
  { id: 'changes', key: 'studio.drawerTabs.changes' },
  { id: 'versions', key: 'studio.drawerTabs.versions' },
  { id: 'external', key: 'studio.drawerTabs.external' },
  { id: 'environment', key: 'studio.drawerTabs.environment' },
  { id: 'logs', key: 'studio.drawerTabs.logs' },
  { id: 'launch', key: 'studio.drawerTabs.launch' },
  { id: 'source', key: 'studio.drawerTabs.source' },
]

const AREA_COLORS: Record<string, string> = {
  UI: 'text-blue-300',
  Data: 'text-purple-300',
  Auth: 'text-emerald-300',
  Payments: 'text-amber-300',
  Admin: 'text-pink-300',
  Environment: 'text-cyan-300',
  Launch: 'text-orange-300',
  External: 'text-zinc-300',
}

function ChangesTab({ changes }: { changes: StudioChange[] }) {
  if (!changes.length) {
    return <p className="text-sm text-zinc-500">No changes yet. Send a command to get started.</p>
  }
  return (
    <ul className="space-y-2">
      {changes.map((c) => (
        <li key={c.id} className="rounded-lg border border-exist-border bg-black/20 px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[10px] uppercase ${AREA_COLORS[c.area] ?? 'text-zinc-400'}`}>{c.area}</span>
            <span className={`rounded-full border px-1.5 py-0.5 text-[9px] ${
              c.status === 'applied' ? 'border-emerald-500/30 text-emerald-400' :
              c.status === 'external_required' ? 'border-amber-500/30 text-amber-300' :
              'border-zinc-600 text-zinc-500'
            }`}>
              {c.status.replace('_', ' ')}
            </span>
            {c.versionId && (
              <span className="text-[9px] text-zinc-600">version linked</span>
            )}
          </div>
          <p className="mt-1 text-sm text-zinc-200">{c.label}</p>
          {c.relatedPage && <p className="text-[10px] text-zinc-600">Page: {c.relatedPage}</p>}
          {c.filePath && <p className="font-mono text-[10px] text-zinc-500">{c.filePath}</p>}
          {c.createdAt && (
            <p className="text-[10px] text-zinc-600">{new Date(c.createdAt).toLocaleString()}</p>
          )}
        </li>
      ))}
    </ul>
  )
}

function VersionsTab({
  versions,
  activeId,
  onRestore,
}: {
  versions: StudioVersion[]
  activeId: string
  onRestore: (id: string) => void
}) {
  return (
    <ul className="space-y-2 max-h-48 overflow-y-auto">
      {versions.map((v) => (
        <li key={v.id}>
          <button
            type="button"
            onClick={() => onRestore(v.id)}
            className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
              v.id === activeId
                ? 'border-exist-accent/30 bg-exist-accent/10 text-white'
                : 'border-exist-border text-zinc-400 hover:text-white'
            }`}
          >
            <span className="font-medium">v{v.number} — {v.title.slice(0, 40)}</span>
            <span className="mt-0.5 block text-zinc-600 truncate">{v.command.slice(0, 80)}</span>
            <span className="mt-0.5 block text-zinc-600">{v.changes.length} change{v.changes.length !== 1 ? 's' : ''} · {v.changedFiles?.length ?? 0} file(s)</span>
            <span className="mt-1 block text-[10px] text-zinc-600">
              Launch {v.launchReadinessScore}% · {v.syncedToGitHub ? 'Synced (mock)' : 'Saved in EXIST only'}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function ExternalTab({
  items,
  onMarkDone,
}: {
  items: StudioState['externalSetup']
  onMarkDone: (id: string) => void
}) {
  if (!items.length) {
    return <p className="text-sm text-zinc-500">No external setup required yet.</p>
  }
  return (
    <div className="space-y-3">
      <p className="text-xs text-zinc-500">
        Some steps happen outside EXIST. We&apos;ll tell you exactly what to do.
      </p>
      {items.map((item) => (
        <div key={item.id} className="rounded-lg border border-exist-border bg-black/20 p-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium text-white">{item.name}</p>
            <span className={`text-[10px] ${
              item.status === 'done' ? 'text-emerald-400' : 'text-amber-300'
            }`}>
              {item.status}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">{item.whyNeeded}</p>
          <p className="mt-2 text-xs text-zinc-500">{item.instructions}</p>
          <p className="mt-1 text-[10px] text-zinc-600">
            EXIST can do this: {item.canExistDoIt}
          </p>
          {item.status !== 'done' && (
            <Button size="sm" variant="ghost" className="mt-2 text-xs" onClick={() => onMarkDone(item.id)}>
              Mark done
            </Button>
          )}
        </div>
      ))}
    </div>
  )
}

function EnvironmentTab({
  vars,
  onUpdate,
}: {
  vars: StudioEnvVar[]
  onUpdate: (id: string, value: string) => void
}) {
  if (!vars.length) {
    return <p className="text-sm text-zinc-500">No environment variables needed yet.</p>
  }
  return (
    <div className="space-y-3 max-h-48 overflow-y-auto">
      {vars.map((v) => (
        <div key={v.id} className="rounded-lg border border-exist-border p-3">
          <div className="flex items-center justify-between gap-2">
            <code className="text-xs text-exist-accent">{v.name}</code>
            <span className="text-[10px] text-zinc-500">{v.required ? 'Required' : 'Optional'}</span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">{v.explanation}</p>
          <p className="mt-1 text-[10px] text-zinc-600">{v.whereToGet}</p>
          <input
            type="password"
            placeholder="Paste value…"
            defaultValue={v.value ?? ''}
            onBlur={(e) => onUpdate(v.id, e.target.value)}
            className="mt-2 w-full rounded border border-exist-border bg-black/30 px-2 py-1.5 font-mono text-xs text-white"
          />
        </div>
      ))}
    </div>
  )
}

function LogsTab({ logs }: { logs: StudioActivity[] }) {
  if (!logs.length) return <p className="text-sm text-zinc-500">No activity yet.</p>
  return (
    <ul className="space-y-2 max-h-48 overflow-y-auto">
      {logs.map((log) => (
        <li key={log.id} className="rounded-lg border border-exist-border px-3 py-2 text-xs">
          <span className="text-zinc-600">{new Date(log.timestamp).toLocaleTimeString()}</span>
          <span className="ml-2 text-zinc-400">{log.status}</span>
          <p className="mt-1 text-zinc-300">{log.userPrompt.slice(0, 100)}</p>
          {log.appliedChanges.length > 0 && (
            <p className="mt-1 text-emerald-400/80">→ {log.appliedChanges.join(', ')}</p>
          )}
        </li>
      ))}
    </ul>
  )
}

function LaunchTab({
  items,
  score,
  blockers,
}: {
  items: LaunchReadinessItem[]
  score: number
  blockers: string[]
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="text-2xl font-semibold text-white">{score}%</div>
        <div className="flex-1 h-2 rounded-full bg-zinc-800 overflow-hidden">
          <div className="h-full bg-exist-accent transition-all" style={{ width: `${score}%` }} />
        </div>
      </div>
      {blockers.length > 0 && (
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
          <p className="text-[10px] uppercase text-amber-300">Blockers</p>
          <ul className="mt-1 space-y-0.5">
            {blockers.map((b) => (
              <li key={b} className="text-xs text-amber-100/80">· {b}</li>
            ))}
          </ul>
        </div>
      )}
      <ul className="grid gap-1 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 text-xs">
            <span className={item.done ? 'text-emerald-400' : 'text-zinc-600'}>{item.done ? '✓' : '○'}</span>
            <span className={item.done ? 'text-zinc-300' : 'text-zinc-500'}>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function SourceControlTab({
  gitSync,
  activeVersion,
  onCreatePr,
  onConnectRepo,
  repoConnected,
}: {
  gitSync: StudioGitSync
  activeVersion?: StudioVersion
  onCreatePr: () => void
  onConnectRepo: (name: string) => void
  repoConnected: boolean
}) {
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-200">
        GitHub sync is not connected yet. This is a simulated PR flow. Versions are saved in EXIST only.
      </div>
      <p className="text-xs text-zinc-400">
        Status: <span className="text-white">{gitSync.status.replace(/_/g, ' ')}</span>
        {gitSync.isMock && <span className="text-zinc-600"> · Preview only</span>}
      </p>
      {repoConnected ? (
        <>
          <p className="text-xs text-zinc-500">Repo: {gitSync.repoUrl}</p>
          {activeVersion && !activeVersion.syncedToGitHub && (
            <div className="space-y-2 rounded-lg border border-exist-border p-3">
              <p className="text-sm text-white">Sync v{activeVersion.number} to GitHub</p>
              <p className="text-xs text-zinc-500">Branch: exist/{activeVersion.command.slice(0, 20).toLowerCase().replace(/\s+/g, '-')}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={onCreatePr}>Create pull request</Button>
                <Button size="sm" variant="ghost">Save only in EXIST</Button>
              </div>
            </div>
          )}
          {gitSync.openPrs.map((pr) => (
            <a key={pr.url} href={pr.url} className="block text-xs text-exist-accent hover:underline">
              PR: {pr.title}
            </a>
          ))}
        </>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-zinc-300">Preview only — saved in EXIST. GitHub sync coming later.</p>
          <Button size="sm" variant="secondary" onClick={() => onConnectRepo('my-app')}>
            Connect repo (mock)
          </Button>
        </div>
      )}
    </div>
  )
}

interface StudioDrawerProps {
  studio: StudioState
  launchScore: number
  launchBlockers: string[]
  activeVersion?: StudioVersion
  onTabChange: (tab: StudioDrawerTab) => void
  onRestoreVersion: (id: string) => void
  onMarkExternalDone: (id: string) => void
  onUpdateEnvVar: (id: string, value: string) => void
  onCreatePr: () => void
  onConnectRepo: (name: string) => void
  repoConnected: boolean
}

export function StudioDrawer({
  studio,
  launchScore,
  launchBlockers,
  activeVersion,
  onTabChange,
  onRestoreVersion,
  onMarkExternalDone,
  onUpdateEnvVar,
  onCreatePr,
  onConnectRepo,
  repoConnected,
}: StudioDrawerProps) {
  const { t } = useTranslation()
  return (
    <div className="border-t border-exist-border bg-exist-surface/20">
      <div className="flex gap-0 overflow-x-auto border-b border-exist-border px-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`shrink-0 px-3 py-2 text-[11px] transition-colors ${
              studio.drawerTab === tab.id
                ? 'border-b-2 border-exist-accent text-white'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {t(tab.key)}
          </button>
        ))}
      </div>
      <div className="max-h-52 overflow-y-auto px-4 py-3">
        {studio.drawerTab === 'changes' && <ChangesTab changes={studio.lastChanges} />}
        {studio.drawerTab === 'versions' && (
          <VersionsTab versions={studio.versions} activeId={studio.activeVersionId} onRestore={onRestoreVersion} />
        )}
        {studio.drawerTab === 'external' && (
          <ExternalTab items={studio.externalSetup} onMarkDone={onMarkExternalDone} />
        )}
        {studio.drawerTab === 'environment' && (
          <EnvironmentTab vars={studio.envVars} onUpdate={onUpdateEnvVar} />
        )}
        {studio.drawerTab === 'logs' && <LogsTab logs={studio.activityLog} />}
        {studio.drawerTab === 'launch' && (
          <LaunchTab items={studio.launchReadiness} score={launchScore} blockers={launchBlockers} />
        )}
        {studio.drawerTab === 'source' && (
          <SourceControlTab
            gitSync={studio.gitSync}
            activeVersion={activeVersion}
            onCreatePr={onCreatePr}
            onConnectRepo={onConnectRepo}
            repoConnected={repoConnected}
          />
        )}
      </div>
    </div>
  )
}
