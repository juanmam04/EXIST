import { useState } from 'react'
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
import type { ProjectFile } from '../../types/projectFiles'
import { friendlyPartLabel } from '../../lib/studioFriendlyLabels'
import { copyEnvTemplateFromStudio } from '../../services/projectFiles/exportProject'
import { Button } from '../ui/Button'
import { useTranslation } from 'react-i18next'

const TABS: { id: StudioDrawerTab; key: string }[] = [
  { id: 'changes', key: 'studio.drawerTabs.changes' },
  { id: 'files', key: 'studio.drawerTabs.files' },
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

function areaLabel(area: string, t: (k: string) => string): string {
  const key = `studio.areas.${area}`
  const translated = t(key)
  return translated === key ? area : translated
}

function ChangesTab({ changes }: { changes: StudioChange[] }) {
  const { t } = useTranslation()
  if (!changes.length) {
    return <p className="text-sm text-zinc-500">{t('studio.drawer.changesEmpty')}</p>
  }
  return (
    <ul className="space-y-2">
      {changes.map((c) => (
        <li key={c.id} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[10px] uppercase ${AREA_COLORS[c.area] ?? 'text-zinc-400'}`}>
              {areaLabel(c.area, t)}
            </span>
            <span className={`rounded-full border px-1.5 py-0.5 text-[9px] ${
              c.status === 'applied' ? 'border-emerald-500/30 text-emerald-400' :
              c.status === 'external_required' ? 'border-amber-500/30 text-amber-300' :
              'border-zinc-600 text-zinc-500'
            }`}>
              {t(`studio.drawer.changeStatus.${c.status}`)}
            </span>
            {c.versionId && (
              <span className="text-[9px] text-zinc-600">{t('studio.drawer.versionLinked')}</span>
            )}
          </div>
          <p className="mt-1 text-sm text-zinc-200">{c.label}</p>
          {c.relatedPage && (
            <p className="text-[10px] text-zinc-600">{t('studio.drawer.page', { page: c.relatedPage })}</p>
          )}
          {c.createdAt && (
            <p className="text-[10px] text-zinc-600">{new Date(c.createdAt).toLocaleString()}</p>
          )}
        </li>
      ))}
    </ul>
  )
}

function FilesTab({ files }: { files: ProjectFile[] }) {
  const { t, i18n } = useTranslation()
  const [expanded, setExpanded] = useState<string | null>(null)
  const locale = i18n.language.startsWith('es') ? 'es' : 'en'

  if (!files.length) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-zinc-500">{t('studio.drawer.filesEmpty')}</p>
        <p className="text-xs text-zinc-600">{t('studio.drawer.filesEmptyHint')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-zinc-500">{t('studio.drawer.filesHint', { count: files.length })}</p>
      <ul className="max-h-56 space-y-1 overflow-y-auto">
        {files.map((f) => {
          const label = friendlyPartLabel(f.path, locale)
          const isOpen = expanded === f.path
          return (
            <li key={f.path} className="rounded-xl border border-white/[0.06] bg-white/[0.02]">
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : f.path)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-white/5"
              >
                <span className="text-zinc-200">{label}</span>
                <span className="shrink-0 text-[10px] text-zinc-600">
                  {isOpen ? t('studio.drawer.hideTechnical') : t('studio.drawer.showTechnical')}
                </span>
              </button>
              {isOpen && (
                <pre className="max-h-36 overflow-auto border-t border-exist-border px-3 py-2 font-mono text-[10px] leading-relaxed text-zinc-500">
                  {f.content.length > 2000 ? `${f.content.slice(0, 2000)}\n…` : f.content}
                </pre>
              )}
            </li>
          )
        })}
      </ul>
    </div>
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
  const { t } = useTranslation()
  return (
    <>
      <p className="mb-2 text-[10px] text-zinc-600">{t('studio.drawer.restoreHint')}</p>
      <ul className="max-h-48 space-y-2 overflow-y-auto">
      {versions.map((v) => (
        <li key={v.id}>
          <button
            type="button"
            onClick={() => onRestore(v.id)}
            className={`w-full rounded-xl border px-3 py-2.5 text-left text-xs transition-all ${
              v.id === activeId
                ? 'border-exist-accent/30 bg-exist-accent/10 text-white ring-1 ring-exist-accent/20'
                : 'border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:border-white/10 hover:text-white'
            }`}
          >
            <span className="font-medium">
              {t('studio.workspaceCard.step', { number: v.number, title: v.title.slice(0, 40) })}
            </span>
            <span className="mt-0.5 block truncate text-zinc-600">{v.command.slice(0, 80)}</span>
            <span className="mt-0.5 block text-zinc-600">
              {t('studio.drawer.versionMeta', { changes: v.changes.length })}
            </span>
            <span className="mt-1 block text-[10px] text-zinc-600">
              {t('studio.drawer.versionLaunch', {
                score: v.launchReadinessScore,
                sync: v.syncedToGitHub
                  ? t('studio.drawer.syncedMock')
                  : t('studio.drawer.savedInExist'),
              })}
            </span>
          </button>
        </li>
      ))}
    </ul>
    </>
  )
}

function ExternalTab({
  items,
  onMarkDone,
}: {
  items: StudioState['externalSetup']
  onMarkDone: (id: string) => void
}) {
  const { t } = useTranslation()
  if (!items.length) {
    return <p className="text-sm text-zinc-500">{t('studio.drawer.externalEmpty')}</p>
  }
  return (
    <div className="space-y-3">
      <p className="text-xs text-zinc-500">{t('studio.drawer.externalIntro')}</p>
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
            {t('studio.drawer.existCanDo', { answer: item.canExistDoIt })}
          </p>
          {item.status !== 'done' && (
            <Button size="sm" variant="ghost" className="mt-2 text-xs" onClick={() => onMarkDone(item.id)}>
              {t('studio.drawer.markDone')}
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
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)

  if (!vars.length) {
    return <p className="text-sm text-zinc-500">{t('studio.drawer.envEmpty')}</p>
  }

  const handleCopyTemplate = async () => {
    const template = copyEnvTemplateFromStudio(vars.map((v) => ({ name: v.name, required: v.required })))
    await navigator.clipboard.writeText(template)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-3 max-h-48 overflow-y-auto">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-zinc-500">{t('studio.drawer.envHint')}</p>
        <Button size="sm" variant="ghost" className="text-[10px]" onClick={() => void handleCopyTemplate()}>
          {copied ? t('studio.drawer.envCopied') : t('studio.drawer.copyEnvTemplate')}
        </Button>
      </div>
      {vars.map((v) => (
        <div key={v.id} className="rounded-lg border border-exist-border p-3">
          <div className="flex items-center justify-between gap-2">
            <code className="text-xs text-exist-accent">{v.name}</code>
            <span className="text-[10px] text-zinc-500">
              {v.required ? t('studio.drawer.required') : t('studio.drawer.optional')}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">{v.explanation}</p>
          <p className="mt-1 text-[10px] text-zinc-600">{v.whereToGet}</p>
          <input
            type="password"
            placeholder={t('studio.drawer.pasteValue')}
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
  const { t } = useTranslation()
  if (!logs.length) return <p className="text-sm text-zinc-500">{t('studio.drawer.logsEmpty')}</p>
  return (
    <ul className="max-h-48 space-y-2 overflow-y-auto">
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
  const { t } = useTranslation()
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="text-2xl font-semibold text-white">{score}%</div>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
          <div className="h-full bg-exist-accent transition-all" style={{ width: `${score}%` }} />
        </div>
      </div>
      {blockers.length > 0 && (
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
          <p className="text-[10px] uppercase text-amber-300">{t('studio.drawer.blockers')}</p>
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
  const { t } = useTranslation()
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-200">
        {t('studio.drawer.gitHonestBanner')}
      </div>
      <p className="text-xs text-zinc-400">
        {t('studio.drawer.gitStatus')}: <span className="text-white">{gitSync.status.replace(/_/g, ' ')}</span>
        {gitSync.isMock && <span className="text-zinc-600"> · {t('studio.drawer.previewOnly')}</span>}
      </p>
      {repoConnected ? (
        <>
          <p className="text-xs text-zinc-500">{t('studio.drawer.repo')}: {gitSync.repoUrl}</p>
          {activeVersion && !activeVersion.syncedToGitHub && (
            <div className="space-y-2 rounded-lg border border-exist-border p-3">
              <p className="text-sm text-white">{t('studio.drawer.syncVersion', { version: activeVersion.number })}</p>
              <p className="text-xs text-zinc-500">
                {t('studio.drawer.branch')}: exist/{activeVersion.command.slice(0, 20).toLowerCase().replace(/\s+/g, '-')}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={onCreatePr}>{t('studio.drawer.createPr')}</Button>
                <Button size="sm" variant="ghost">{t('studio.drawer.saveExistOnly')}</Button>
              </div>
            </div>
          )}
          {gitSync.openPrs.map((pr) => (
            <a key={pr.url} href={pr.url} className="block text-xs text-exist-accent hover:underline">
              {pr.title}
            </a>
          ))}
        </>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-zinc-300">{t('studio.drawer.gitNotConnected')}</p>
          <Button size="sm" variant="secondary" onClick={() => onConnectRepo('my-app')}>
            {t('studio.drawer.connectRepoMock')}
          </Button>
        </div>
      )}
    </div>
  )
}

interface StudioDrawerProps {
  studio: StudioState
  projectFiles: ProjectFile[]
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
  projectFiles,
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
    <div className="flex h-full flex-col">
      <div className="exist-studio-chat-scroll flex gap-1.5 overflow-x-auto border-b border-white/[0.06] px-3 py-2.5">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`exist-studio-drawer-tab ${
              studio.drawerTab === tab.id
                ? 'exist-studio-drawer-tab-active'
                : 'exist-studio-drawer-tab-idle'
            }`}
          >
            {t(tab.key)}
            {tab.id === 'files' && projectFiles.length > 0 && (
              <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-exist-accent/20 px-1 text-[9px] text-exist-accent">
                {projectFiles.length}
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="exist-studio-chat-scroll max-h-full flex-1 overflow-y-auto px-4 py-4">
        {studio.drawerTab === 'changes' && <ChangesTab changes={studio.lastChanges} />}
        {studio.drawerTab === 'files' && <FilesTab files={projectFiles} />}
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
