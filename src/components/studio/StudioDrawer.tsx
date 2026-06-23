import { useState } from 'react'
import type {
  LaunchReadinessItem,
  StudioActivity,
  StudioChange,
  StudioDrawerTab,
  StudioEnvVar,
  StudioState,
  StudioVersion,
} from '../../types/studio'
import type { ProjectFile } from '../../types/projectFiles'
import type { FileOperation } from '../../services/buildEngine/types'
import { StudioFileEditor } from './StudioFileEditor'
import { StudioFileDiff } from './StudioFileDiff'
import { StudioTerminal } from './StudioTerminal'
import { copyEnvTemplateFromStudio } from '../../services/projectFiles/exportProject'
import { Button } from '../ui/Button'
import { useTranslation } from 'react-i18next'
import { SourceControlPanel } from './SourceControlPanel'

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

function ChangesTab({
  changes,
  fileDiffs,
}: {
  changes: StudioChange[]
  fileDiffs: FileOperation[]
}) {
  const { t } = useTranslation()
  if (!changes.length && !fileDiffs.length) {
    return <p className="text-sm text-zinc-500">{t('studio.drawer.changesEmpty')}</p>
  }
  return (
    <div className="space-y-4">
      {fileDiffs.length > 0 && (
        <div>
          <p className="mb-2 text-[10px] uppercase tracking-wide text-zinc-500">{t('studio.diff.title')}</p>
          <StudioFileDiff diffs={fileDiffs} />
        </div>
      )}
      {changes.length > 0 && (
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
      )}
    </div>
  )
}

function VersionsTab({
  versions,
  activeId,
  onRestore,
  onRestoreCloud,
}: {
  versions: StudioVersion[]
  activeId: string
  onRestore: (id: string) => void
  onRestoreCloud?: (versionId: string) => void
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
              {v.githubStatus
                ? t(`studio.github.versionStatus.${v.githubStatus}`, { defaultValue: v.githubStatus })
                : v.syncedToGitHub
                  ? t('studio.github.versionStatus.pr_created')
                  : t('studio.github.versionStatus.unsynced_changes')}
            </span>
            {v.fileSnapshotId && onRestoreCloud && (
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation()
                  onRestoreCloud(v.id)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.stopPropagation()
                    onRestoreCloud(v.id)
                  }
                }}
                className="mt-2 block text-[10px] text-exist-accent hover:underline"
              >
                {t('studio.drawer.restoreCloudSnapshot', { defaultValue: 'Restore cloud snapshot' })}
              </span>
            )}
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

function LogsTab({
  activityLog,
  previewLogs,
}: {
  activityLog: StudioActivity[]
  previewLogs: string[]
}) {
  const { t } = useTranslation()
  const agentLogs = activityLog.map(
    (log) =>
      `${new Date(log.timestamp).toLocaleTimeString()} · ${log.status} · ${log.userPrompt.slice(0, 80)}`,
  )
  return (
    <div className="space-y-4">
      <StudioTerminal logs={previewLogs} agentLogs={agentLogs} />
      {!activityLog.length && !previewLogs.length && (
        <p className="text-sm text-zinc-500">{t('studio.drawer.logsEmpty')}</p>
      )}
    </div>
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

interface StudioDrawerProps {
  studio: StudioState
  projectFiles: ProjectFile[]
  lastFileDiffs: FileOperation[]
  previewLogs: string[]
  launchScore: number
  launchBlockers: string[]
  activeVersion?: StudioVersion
  githubBusy?: boolean
  onSaveFile: (path: string, content: string) => void
  onTabChange: (tab: StudioDrawerTab) => void
  onRestoreVersion: (id: string) => void
  onRestoreCloudSnapshot?: (versionId: string) => void
  onMarkExternalDone: (id: string) => void
  onUpdateEnvVar: (id: string, value: string) => void
  onCreatePr: () => void
  onConnectGitHub: () => void
  onDisconnectGitHub: () => void
  onRefreshGitHub?: () => void
  onCreateRepo: () => void
  onUseExistingRepo: () => void
  onCommitMain: () => void
  onDisconnectRepo: () => void
}

export function StudioDrawer({
  studio,
  projectFiles,
  lastFileDiffs,
  previewLogs,
  launchScore,
  launchBlockers,
  activeVersion,
  githubBusy = false,
  onSaveFile,
  onTabChange,
  onRestoreVersion,
  onRestoreCloudSnapshot,
  onMarkExternalDone,
  onUpdateEnvVar,
  onCreatePr,
  onConnectGitHub,
  onDisconnectGitHub,
  onRefreshGitHub,
  onCreateRepo,
  onUseExistingRepo,
  onCommitMain,
  onDisconnectRepo,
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
        {studio.drawerTab === 'changes' && (
          <ChangesTab changes={studio.lastChanges} fileDiffs={lastFileDiffs} />
        )}
        {studio.drawerTab === 'files' && (
          <StudioFileEditor files={projectFiles} onSaveFile={onSaveFile} />
        )}
        {studio.drawerTab === 'versions' && (
          <VersionsTab
            versions={studio.versions}
            activeId={studio.activeVersionId}
            onRestore={onRestoreVersion}
            onRestoreCloud={onRestoreCloudSnapshot}
          />
        )}
        {studio.drawerTab === 'external' && (
          <ExternalTab items={studio.externalSetup} onMarkDone={onMarkExternalDone} />
        )}
        {studio.drawerTab === 'environment' && (
          <EnvironmentTab vars={studio.envVars} onUpdate={onUpdateEnvVar} />
        )}
        {studio.drawerTab === 'logs' && (
          <LogsTab activityLog={studio.activityLog} previewLogs={previewLogs} />
        )}
        {studio.drawerTab === 'launch' && (
          <LaunchTab items={studio.launchReadiness} score={launchScore} blockers={launchBlockers} />
        )}
        {studio.drawerTab === 'source' && (
          <SourceControlPanel
            studio={studio}
            activeVersion={activeVersion}
            busy={githubBusy}
            onConnectGitHub={onConnectGitHub}
            onDisconnectGitHub={onDisconnectGitHub}
            onRefreshGitHub={onRefreshGitHub}
            onCreateRepo={onCreateRepo}
            onUseExistingRepo={onUseExistingRepo}
            onCreatePr={onCreatePr}
            onCommitMain={onCommitMain}
            onDisconnectRepo={onDisconnectRepo}
          />
        )}
      </div>
    </div>
  )
}
