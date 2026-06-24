import type { WorkspaceTabId } from '../../types/build'
import { useTranslation } from 'react-i18next'

/** Secondary workspace tools — plan view is always visible above tabs. */
export const SECONDARY_WORKSPACE_TABS: { id: WorkspaceTabId; key: string }[] = [
  { id: 'sessions', key: 'build.workspaceTabs.sessions' },
  { id: 'scope', key: 'build.workspaceTabs.scope' },
  { id: 'launch', key: 'build.workspaceTabs.launch' },
  { id: 'feedback', key: 'build.workspaceTabs.feedback' },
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
      {SECONDARY_WORKSPACE_TABS.map(({ id, key }) => (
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

/** @deprecated Use SECONDARY_WORKSPACE_TABS */
export const WORKSPACE_TABS = SECONDARY_WORKSPACE_TABS
