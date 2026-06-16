import type { WorkspaceTabId } from '../../types/build'
import { useTranslation } from 'react-i18next'

export const WORKSPACE_TABS: { id: WorkspaceTabId; key: string }[] = [
  { id: 'overview', key: 'build.workspaceTabs.overview' },
  { id: 'askExist', key: 'build.workspaceTabs.askExist' },
  { id: 'sessions', key: 'build.workspaceTabs.sessions' },
  { id: 'scope', key: 'build.workspaceTabs.scope' },
  { id: 'github', key: 'build.workspaceTabs.github' },
  { id: 'feedback', key: 'build.workspaceTabs.feedback' },
  { id: 'updates', key: 'build.workspaceTabs.updates' },
  { id: 'launch', key: 'build.workspaceTabs.launch' },
  { id: 'settings', key: 'build.workspaceTabs.settings' },
]

interface WorkspaceTabsProps {
  active: WorkspaceTabId
  onSelect: (tab: WorkspaceTabId) => void
}

export function WorkspaceTabs({ active, onSelect }: WorkspaceTabsProps) {
  const { t } = useTranslation()

  return (
    <div className="flex gap-1 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {WORKSPACE_TABS.map(({ id, key }) => (
        <button
          key={id}
          type="button"
          onClick={() => onSelect(id)}
          className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
            active === id
              ? 'bg-white/[0.08] text-white'
              : 'text-exist-muted hover:text-zinc-300'
          }`}
        >
          {t(key)}
        </button>
      ))}
    </div>
  )
}
