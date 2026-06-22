import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { NewBuildWizard, type NewBuildWizardResult } from '../components/build/NewBuildWizard'
import { useGeneration } from '../context/GenerationContext'
import { useBuilds } from '../context/BuildsContext'
import { useIdeasContext } from '../context/IdeasContext'
import { useAuth } from '../context/AuthContext'
import { trackFreeLimitHit } from '../lib/adminStorage'
import { generateExecutionSystem, GenerationError } from '../services/generateExecutionSystem'
import { IdeaInputError } from '../services/assessIdeaInput'
import { apiNetworkErrorMessage } from '../lib/api'
import {
  loadPendingIdea,
  clearPendingIdea,
  consumePendingIdeaSourceId,
  loadPendingIdeaSourceId,
} from '../lib/pendingIdea'
import { createBuildFromRepo } from '../lib/createBuildFromRepo'
import { buildContextFromBuild } from '../services/buildStudio/types'
import { ensureProjectFiles } from '../services/buildEngine/buildEngine'
import * as projectFiles from '../services/projectFiles/projectFileService'
import {
  connectExistingRepo,
  fetchGitHubConnection,
  importRepoSourceFiles,
  setGitHubUserIdProvider,
} from '../services/github'
import { useTranslation } from 'react-i18next'

export function NewBuildPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { isGenerating, startGenerating, stopGenerating } = useGeneration()
  const { saveBuild, registerBuild, canCreateNewBuild, openUpgradeModal } = useBuilds()
  const { convertIdeaToBuild, getIdea } = useIdeasContext()
  const { user } = useAuth()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setGitHubUserIdProvider(() => user?.id ?? null)
  }, [user?.id])

  const locationState = location.state as {
    pendingIdea?: string
    sourceIdeaId?: string
    ideaId?: string
  } | null
  const pendingFromState = locationState?.pendingIdea
  const sourceIdeaId =
    locationState?.sourceIdeaId ?? locationState?.ideaId ?? loadPendingIdeaSourceId()
  const linkedIdea = sourceIdeaId ? getIdea(sourceIdeaId) : undefined
  const initialIdea =
    pendingFromState ?? linkedIdea?.summary ?? linkedIdea?.rawText ?? loadPendingIdea() ?? ''

  useEffect(() => {
    if (pendingFromState) clearPendingIdea()
  }, [pendingFromState])

  const handleSubmit = async (result: NewBuildWizardResult) => {
    if (!canCreateNewBuild) {
      trackFreeLimitHit(user?.email)
      openUpgradeModal()
      return
    }
    if (!user?.id) return

    if (result.source === 'existing_repo') {
      if (!result.selectedRepo) return
      startGenerating(result.selectedRepo.fullName)
      setError(null)
      try {
        const githubConnection = await fetchGitHubConnection(user.id)
        const repoConnection = await connectExistingRepo({
          owner: result.selectedRepo.owner,
          name: result.selectedRepo.name,
        })
        const imported = await importRepoSourceFiles(
          result.selectedRepo.owner,
          result.selectedRepo.name,
          result.selectedRepo.defaultBranch,
        )

        const build = createBuildFromRepo(repoConnection, githubConnection, user.id, {
          note: result.idea,
          buildConfig: result.config,
        })

        const saved = registerBuild(build)
        if (!saved) {
          openUpgradeModal()
          return
        }

        if (imported.files.length > 0) {
          projectFiles.bulkWriteFiles(saved.id, imported.files, 'system')
        } else {
          const ctx = buildContextFromBuild(saved)
          ensureProjectFiles(saved.id, ctx)
        }

        const ideaId = result.config.ideaId ?? sourceIdeaId ?? consumePendingIdeaSourceId()
        if (ideaId) convertIdeaToBuild(ideaId, saved.id)

        navigate(`/app/builds/${saved.id}/studio`)
      } catch (err) {
        const message = err instanceof Error ? err.message : apiNetworkErrorMessage()
        setError(message)
      } finally {
        stopGenerating()
      }
      return
    }

    const idea = result.idea.trim()
    if (!idea) return
    startGenerating(idea)
    setError(null)
    try {
      const system = await generateExecutionSystem(idea, result.config)
      const ideaId = result.config.ideaId ?? sourceIdeaId ?? consumePendingIdeaSourceId()
      const build = saveBuild(system, { ideaId: ideaId ?? undefined, buildConfig: result.config })
      if (build) {
        if (ideaId) convertIdeaToBuild(ideaId, build.id)
        navigate(`/app/builds/${build.id}/studio`)
      } else {
        openUpgradeModal()
      }
    } catch (err) {
      const message =
        err instanceof GenerationError || err instanceof IdeaInputError
          ? err.message
          : apiNetworkErrorMessage()
      setError(message)
    } finally {
      stopGenerating()
    }
  }

  if (!user?.id) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-zinc-400">
          <Link to="/sign-in" className="text-exist-accent hover:underline">
            {t('nav.signIn')}
          </Link>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="exist-landing-bg relative min-h-[calc(100vh-var(--exist-navbar-h))]">
        <div className="relative mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6 sm:pb-20 sm:pt-10">
          <Link
            to={sourceIdeaId ? `/app/ideas/${sourceIdeaId}` : '/app/builds'}
            className="inline-flex text-sm text-exist-muted transition-colors hover:text-white"
          >
            ← {sourceIdeaId ? t('build.backToIdea') : t('nav.myBuilds')}
          </Link>

          <header className="mt-6 mb-8 sm:mt-8">
            <p className="text-xs font-medium tracking-[0.22em] text-exist-muted uppercase">
              {t('build.newBuildLabel')}
            </p>
            <h1 className="mt-2 text-[1.75rem] font-semibold leading-tight tracking-tight text-white sm:text-3xl">
              {t('build.configureTitle')}
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-exist-muted sm:text-[15px]">
              {t('build.configureSubtitle')}
            </p>
          </header>

          <div className="rounded-[1.25rem] border border-white/[0.04] bg-white/[0.015] p-4 sm:p-6">
            <NewBuildWizard
              userId={user.id}
              initialIdea={initialIdea}
              ideaId={sourceIdeaId ?? linkedIdea?.id}
              isLoading={isGenerating}
              error={error}
              onSubmit={handleSubmit}
            />
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
