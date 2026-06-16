import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { ProjectNamePicker } from '../components/build/ProjectNamePicker'
import { WorkspaceTabs } from '../components/build/WorkspaceTabs'
import { BuildOverviewTab } from '../components/build/tabs/BuildOverviewTab'
import { BuildSessionsTab } from '../components/build/tabs/BuildSessionsTab'
import { BuildScopeTab } from '../components/build/tabs/BuildScopeTab'
import { BuildLaunchTab } from '../components/build/tabs/BuildLaunchTab'
import { BuildFeedbackTab } from '../components/build/tabs/BuildFeedbackTab'
import { BuildChangelogTab } from '../components/build/tabs/BuildChangelogTab'
import { BuildGitHubTab } from '../components/build/tabs/BuildGitHubTab'
import { BuildSettingsTab } from '../components/build/tabs/BuildSettingsTab'
import { AskExistBlock } from '../components/build/AskExistBlock'
import { BuildCommandCard } from '../components/build/BuildCommandCard'
import { BuildScoresStrip } from '../components/build/BuildScoresStrip'
import { DailyBuildCommand } from '../components/build/DailyBuildCommand'
import { BuildStageBadge } from '../components/build/BuildStageBadge'
import { Button } from '../components/ui/Button'
import { StudioWorkspaceCard } from '../components/studio/StudioWorkspaceCard'
import { useBuilds } from '../context/BuildsContext'
import { useAuth } from '../context/AuthContext'
import { canAccessBuildStudio, getUserPlan } from '../lib/planLimits'
import { isAdminUser } from '../lib/adminAuth'
import { useBuildStages } from '../hooks/useBuildStages'
import { usePublicBuilds } from '../hooks/usePublicBuilds'
import { resolveWorkspaceTab } from '../lib/normalizeBuild'
import type { Build, WorkspaceTabId } from '../types/build'
import { useTranslation } from 'react-i18next'

function BuildWorkspaceContent({ build }: { build: Build }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { updateBuild, openUpgradeModal } = useBuilds()
  const { profile, user } = useAuth()
  const isAdmin = isAdminUser(user, profile)
  const canStudio = canAccessBuildStudio(getUserPlan(profile?.plan, { isAdmin }), { isAdmin })
  const { advanceStage } = useBuildStages(build)
  const { meta, publicUrl } = usePublicBuilds(build)

  const activeTab = resolveWorkspaceTab(searchParams.get('tab'))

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
    <div className="mx-auto max-w-4xl px-5 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/app/builds')}>
          {t('build.backToBuilds')}
        </Button>
        <div className="flex items-center gap-2">
          <Link
            to={`/app/builds/${build.id}/studio`}
            className="rounded-lg border border-exist-accent/30 bg-exist-accent/10 px-3 py-1 text-xs font-medium text-exist-accent hover:bg-exist-accent/20"
          >
            {t('build.openStudio')}
          </Link>
          <BuildStageBadge stage={build.workspace.stage} size="md" />
          {meta.isPublic && (
            <Link to={publicUrl} className="text-xs text-exist-accent hover:underline">
              Public page →
            </Link>
          )}
        </div>
      </div>

      <header className="mb-6 space-y-2">
        <ProjectNamePicker
          name={build.name}
          idea={build.originalIdea}
          context={build.executionSystem.whatYoureBuilding}
          onNameChange={handleNameChange}
        />
        <p className="max-w-2xl text-sm leading-relaxed text-exist-muted">{build.originalIdea}</p>
      </header>

      <BuildCommandCard build={build} onAdvanceStage={advanceStage} />

      <div className="mb-6">
        <StudioWorkspaceCard
          build={build}
          canAccess={canStudio}
          onOpenStudio={() => (canStudio ? navigate(`/app/builds/${build.id}/studio`) : openUpgradeModal())}
        />
      </div>

      <div className="mb-6">
        <BuildScoresStrip scores={build.workspace.scores} />
      </div>

      <div className="mb-6">
        <DailyBuildCommand build={build} />
      </div>

      {(activeTab === 'overview' || activeTab === 'askExist') && (
        <div className="mb-6">
          <AskExistBlock build={build} onNavigateTab={setTab} />
        </div>
      )}

      <div className="mb-6 border-b border-exist-border pb-4">
        <WorkspaceTabs active={activeTab} onSelect={setTab} />
      </div>

      <div className="min-h-[320px]">
        {activeTab === 'overview' && <BuildOverviewTab build={build} />}
        {activeTab === 'askExist' && (
          <p className="text-sm text-exist-muted">{t('build.askExistHint')}</p>
        )}
        {activeTab === 'sessions' && <BuildSessionsTab build={build} />}
        {activeTab === 'scope' && <BuildScopeTab build={build} />}
        {activeTab === 'github' && <BuildGitHubTab build={build} />}
        {activeTab === 'feedback' && <BuildFeedbackTab build={build} />}
        {activeTab === 'updates' && <BuildChangelogTab build={build} />}
        {activeTab === 'launch' && <BuildLaunchTab build={build} />}
        {activeTab === 'settings' && <BuildSettingsTab build={build} />}
      </div>
    </div>
  )
}

export function BuildWorkspacePage() {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const { getBuild } = useBuilds()
  const build = id ? getBuild(id) : undefined

  if (!build) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-3xl px-6 py-24 text-center">
          <p className="text-exist-muted">{t('build.notFound')}</p>
          <Link to="/app/builds" className="mt-4 inline-block text-sm text-exist-accent">
            {t('build.backToBuildsLink')}
          </Link>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <BuildWorkspaceContent build={build} />
    </AppLayout>
  )
}
