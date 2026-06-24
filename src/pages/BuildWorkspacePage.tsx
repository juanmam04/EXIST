import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { BuildBlueprintExperience } from '../components/build/blueprint/BuildBlueprintExperience'
import { WorkspaceTabs } from '../components/build/WorkspaceTabs'
import { BuildSessionsTab } from '../components/build/tabs/BuildSessionsTab'
import { BuildScopeTab } from '../components/build/tabs/BuildScopeTab'
import { BuildLaunchTab } from '../components/build/tabs/BuildLaunchTab'
import { BuildFeedbackTab } from '../components/build/tabs/BuildFeedbackTab'
import { BuildSettingsTab } from '../components/build/tabs/BuildSettingsTab'
import { ShareProgressPanel } from '../components/builds/ShareProgressPanel'
import { Button } from '../components/ui/Button'
import { useBuilds } from '../context/BuildsContext'
import { useAuth } from '../context/AuthContext'
import { canAccessBuildStudio, getUserPlan } from '../lib/planLimits'
import { isAdminUser } from '../lib/adminAuth'
import type { Build, WorkspaceTabId } from '../types/build'
import { useTranslation } from 'react-i18next'

const SECONDARY_TABS: WorkspaceTabId[] = ['sessions', 'scope', 'launch', 'feedback', 'settings']

function resolveSecondaryTab(tab: string | null): WorkspaceTabId | null {
  if (tab && SECONDARY_TABS.includes(tab as WorkspaceTabId)) {
    return tab as WorkspaceTabId
  }
  return null
}

function BuildWorkspaceContent({ build }: { build: Build }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { updateBuild, openUpgradeModal } = useBuilds()
  const { profile, user } = useAuth()
  const isAdmin = isAdminUser(user, profile)
  const canStudio = canAccessBuildStudio(getUserPlan(profile?.plan, { isAdmin }), { isAdmin })
  const [toolsOpen, setToolsOpen] = useState(false)

  const activeTab = resolveSecondaryTab(searchParams.get('tab')) ?? 'sessions'

  const setTab = (tab: WorkspaceTabId) => {
    setSearchParams({ tab })
    setToolsOpen(true)
  }

  const handleNameChange = (newName: string) => {
    updateBuild(build.id, (b) => ({
      ...b,
      name: newName,
      blueprint: b.blueprint ? { ...b.blueprint, name: newName } : b.blueprint,
      executionSystem: { ...b.executionSystem, projectName: newName },
    }))
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/app/builds')}>
          {t('build.backToBuilds')}
        </Button>
        <Link
          to={`/app/builds/${build.id}/studio`}
          onClick={(e) => {
            if (!canStudio) {
              e.preventDefault()
              openUpgradeModal()
            }
          }}
          className="rounded-lg border border-white/[0.06] px-3 py-1 text-[11px] text-zinc-600 transition-colors hover:text-zinc-400"
        >
          {t('build.experimentalStudio')}
        </Link>
      </div>

      <BuildBlueprintExperience
        build={build}
        onNameChange={handleNameChange}
        onBlueprintUpdate={(updated) => updateBuild(build.id, () => updated)}
      />

      <ShareProgressPanel build={build} />

      <div className="mt-10 border-t border-exist-border pt-6">
        <button
          type="button"
          onClick={() => setToolsOpen((o) => !o)}
          className="flex w-full items-center justify-between text-left text-sm text-exist-muted hover:text-white"
        >
          <span>{t('buildPlan.workspaceTools')}</span>
          <span className="text-xs">{toolsOpen ? '−' : '+'}</span>
        </button>

        {toolsOpen && (
          <div className="mt-4">
            <div className="mb-4 border-b border-exist-border pb-4">
              <WorkspaceTabs active={activeTab} onSelect={setTab} />
            </div>
            <div className="min-h-[160px]">
              {activeTab === 'sessions' && <BuildSessionsTab build={build} />}
              {activeTab === 'scope' && <BuildScopeTab build={build} />}
              {activeTab === 'launch' && <BuildLaunchTab build={build} />}
              {activeTab === 'feedback' && <BuildFeedbackTab build={build} />}
              {activeTab === 'settings' && <BuildSettingsTab build={build} />}
            </div>
          </div>
        )}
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
