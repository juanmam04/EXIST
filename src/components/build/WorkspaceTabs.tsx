import type { BuildMode, WorkspaceTabId } from '../../types/build'

export const WORKSPACE_TABS: { id: WorkspaceTabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'sessions', label: 'Sessions' },
  { id: 'scope', label: 'Scope' },
  { id: 'decisions', label: 'Decisions' },
  { id: 'buildPack', label: 'Build Pack' },
  { id: 'launch', label: 'Launch' },
  { id: 'feedback', label: 'Feedback' },
  { id: 'changelog', label: 'Changelog' },
]

export function modeLabel(mode: BuildMode): string {
  const labels: Record<BuildMode, string> = {
    idea: 'Idea',
    build: 'Build',
    launch: 'Launch',
    iterate: 'Iterate',
  }
  return labels[mode]
}

interface WorkspaceTabsProps {
  active: WorkspaceTabId
  onSelect: (tab: WorkspaceTabId) => void
}

export function WorkspaceTabs({ active, onSelect }: WorkspaceTabsProps) {
  return (
    <div className="flex gap-1 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {WORKSPACE_TABS.map(({ id, label }) => (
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
          {label}
        </button>
      ))}
    </div>
  )
}
