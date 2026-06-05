import type { DeepSectionId } from '../../types/executionSystem'

interface SectionTabsProps {
  activeSection: DeepSectionId | null
  onSelect: (section: DeepSectionId) => void
}

const sections: { id: DeepSectionId; label: string }[] = [
  { id: 'product', label: 'Product' },
  { id: 'build', label: 'Build' },
  { id: 'launch', label: 'Launch' },
  { id: 'risks', label: 'Risks' },
  { id: 'aiBuildPack', label: 'AI Build Pack' },
]

export function SectionTabs({ activeSection, onSelect }: SectionTabsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {sections.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          onClick={() => onSelect(id)}
          className={`rounded-lg border px-4 py-2 text-sm font-medium transition-all duration-200 ${
            activeSection === id
              ? 'border-exist-accent/50 bg-exist-accent/10 text-white'
              : 'border-exist-border bg-transparent text-exist-muted hover:border-zinc-600 hover:text-exist-text'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
