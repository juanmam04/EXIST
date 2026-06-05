import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { ProjectNamePicker } from '../components/build/ProjectNamePicker'
import { WorkspaceTabs, modeLabel } from '../components/build/WorkspaceTabs'
import { BuildOverviewTab } from '../components/build/tabs/BuildOverviewTab'
import { BuildSessionsTab } from '../components/build/tabs/BuildSessionsTab'
import { BuildScopeTab } from '../components/build/tabs/BuildScopeTab'
import { BuildDecisionsTab } from '../components/build/tabs/BuildDecisionsTab'
import { BuildPackTab } from '../components/build/tabs/BuildPackTab'
import { BuildLaunchTab } from '../components/build/tabs/BuildLaunchTab'
import { BuildFeedbackTab } from '../components/build/tabs/BuildFeedbackTab'
import { BuildChangelogTab } from '../components/build/tabs/BuildChangelogTab'
import { Button } from '../components/ui/Button'
import { useBuilds } from '../context/BuildsContext'
import type { WorkspaceTabId } from '../types/build'

const VALID_TABS: WorkspaceTabId[] = [
  'overview',
  'sessions',
  'scope',
  'decisions',
  'buildPack',
  'launch',
  'feedback',
  'changelog',
]

export function BuildWorkspacePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { getBuild, updateBuild } = useBuilds()

  const tabParam = searchParams.get('tab') as WorkspaceTabId | null
  const activeTab = tabParam && VALID_TABS.includes(tabParam) ? tabParam : 'overview'

  const build = id ? getBuild(id) : undefined

  if (!build) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-3xl px-6 py-24 text-center">
          <p className="text-exist-muted">Build not found.</p>
          <Link to="/app/builds" className="mt-4 inline-block text-sm text-exist-accent">
            Back to My Builds
          </Link>
        </div>
      </AppLayout>
    )
  }

  const setTab = (tab: WorkspaceTabId) => {
    setSearchParams({ tab })
  }

  const handleNameChange = (newName: string) => {
    updateBuild(build.id, (b) => ({
      ...b,
      name: newName,
      executionSystem: { ...b.executionSystem, projectName: newName },
    }))
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl px-5 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/app/builds')}>
            ← My Builds
          </Button>
          <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 text-[10px] font-medium text-zinc-500">
            {modeLabel(build.workspace.currentMode)} mode
          </span>
        </div>

        <header className="mb-8 space-y-2">
          <ProjectNamePicker
            name={build.name}
            idea={build.originalIdea}
            context={build.executionSystem.whatYoureBuilding}
            onNameChange={handleNameChange}
          />
          <p className="max-w-2xl text-sm leading-relaxed text-exist-muted">{build.originalIdea}</p>
        </header>

        <div className="mb-6 border-b border-exist-border pb-4">
          <WorkspaceTabs active={activeTab} onSelect={setTab} />
        </div>

        <div className="min-h-[320px]">
          {activeTab === 'overview' && <BuildOverviewTab build={build} />}
          {activeTab === 'sessions' && <BuildSessionsTab build={build} />}
          {activeTab === 'scope' && <BuildScopeTab build={build} />}
          {activeTab === 'decisions' && <BuildDecisionsTab build={build} />}
          {activeTab === 'buildPack' && <BuildPackTab build={build} />}
          {activeTab === 'launch' && <BuildLaunchTab build={build} />}
          {activeTab === 'feedback' && <BuildFeedbackTab build={build} />}
          {activeTab === 'changelog' && <BuildChangelogTab build={build} />}
        </div>
      </div>
    </AppLayout>
  )
}
