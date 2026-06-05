import { useState } from 'react'
import type { ExecutionSystem, DeepSectionId } from '../../types/executionSystem'
import { OverviewCard } from './OverviewCard'
import { SectionTabs } from './SectionTabs'
import { DeepSection } from './DeepSection'
import { ProjectNamePicker } from '../build/ProjectNamePicker'

interface ProjectViewProps {
  data: ExecutionSystem
  initialTab?: DeepSectionId | null
  onNameChange?: (name: string) => void
}

export function ProjectView({ data, initialTab = null, onNameChange }: ProjectViewProps) {
  const [activeSection, setActiveSection] = useState<DeepSectionId | null>(initialTab)

  const toggleSection = (section: DeepSectionId) => {
    setActiveSection((prev) => (prev === section ? null : section))
  }

  return (
    <>
      <header className="mb-16 space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-exist-accent/25 bg-exist-accent/8 px-3 py-1">
          <span className="h-1.5 w-1.5 rounded-full bg-exist-secondary shadow-[0_0_6px_rgba(255,101,72,0.5)]" />
          <span className="text-xs text-exist-accent">Execution system generated</span>
        </div>
        {onNameChange ? (
          <ProjectNamePicker
            name={data.projectName}
            idea={data.originalIdea}
            context={data.whatYoureBuilding}
            onNameChange={onNameChange}
            className="[&_h1]:text-3xl [&_h1]:sm:text-4xl"
          />
        ) : (
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {data.projectName}
          </h1>
        )}
        <p className="text-base leading-relaxed text-exist-muted">{data.originalIdea}</p>
      </header>

      <div className="space-y-6">
        <OverviewCard title="What you're building" index={1}>
          <p>{data.whatYoureBuilding}</p>
        </OverviewCard>

        <OverviewCard title="The smallest real version" index={2}>
          <ul className="space-y-3">
            {data.smallestRealVersion.map((item, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-exist-accent/60" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </OverviewCard>

        <OverviewCard title="Next 5 actions" index={3}>
          <ol className="space-y-3">
            {data.nextActions.map((action, i) => (
              <li key={i} className="flex gap-3">
                <span className="text-exist-muted">{i + 1}.</span>
                <span>{action}</span>
              </li>
            ))}
          </ol>
        </OverviewCard>
      </div>

      <div className="mt-16 space-y-6">
        <div className="border-t border-exist-border pt-12">
          <p className="mb-4 text-xs font-medium tracking-wider text-exist-muted uppercase">
            Go deeper
          </p>
          <SectionTabs activeSection={activeSection} onSelect={toggleSection} />
        </div>

        {activeSection && (
          <div className="transition-opacity duration-300">
            <DeepSection sectionId={activeSection} data={data} />
          </div>
        )}
      </div>
    </>
  )
}
