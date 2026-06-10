import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { NewBuildWizard, type NewBuildWizardResult } from '../components/build/NewBuildWizard'
import { useGeneration } from '../context/GenerationContext'
import { useBuilds } from '../context/BuildsContext'
import { useIdeas } from '../context/IdeasContext'
import { useAuth } from '../context/AuthContext'
import { trackFreeLimitHit } from '../lib/adminStorage'
import { generateExecutionSystem, GenerationError } from '../services/generateExecutionSystem'
import { apiNetworkErrorMessage } from '../lib/api'
import { loadPendingIdea, clearPendingIdea } from '../lib/pendingIdea'
import { useState } from 'react'

export function NewBuildPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isGenerating, startGenerating, stopGenerating } = useGeneration()
  const { saveBuild, canCreateNewBuild, openUpgradeModal } = useBuilds()
  const { markConverted, getIdea } = useIdeas()
  const { user } = useAuth()
  const [error, setError] = useState<string | null>(null)

  const state = location.state as { pendingIdea?: string; ideaId?: string } | null
  const pendingFromState = state?.pendingIdea
  const ideaIdFromState = state?.ideaId
  const linkedIdea = ideaIdFromState ? getIdea(ideaIdFromState) : undefined
  const initialIdea = pendingFromState ?? linkedIdea?.refinedIdea ?? loadPendingIdea() ?? ''

  useEffect(() => {
    if (pendingFromState) clearPendingIdea()
  }, [pendingFromState])

  const handleSubmit = async ({ idea, config }: NewBuildWizardResult) => {
    if (!canCreateNewBuild) {
      trackFreeLimitHit(user?.email)
      openUpgradeModal()
      return
    }
    if (!idea.trim()) return
    startGenerating(idea)
    setError(null)
    try {
      const system = await generateExecutionSystem(idea, config)
      const build = saveBuild(system, { ideaId: config.ideaId, buildConfig: config })
      if (build) {
        if (config.ideaId) markConverted(config.ideaId, build.id)
        navigate(`/app/builds/${build.id}/studio`)
      } else {
        openUpgradeModal()
      }
    } catch (err) {
      const message =
        err instanceof GenerationError
          ? err.message
          : apiNetworkErrorMessage()
      setError(message)
    } finally {
      stopGenerating()
    }
  }

  return (
    <AppLayout>
      <div className="exist-landing-bg relative min-h-[calc(100vh-var(--exist-navbar-h))]">
        <div className="relative mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6 sm:pb-20 sm:pt-10">
          <Link
            to={ideaIdFromState ? `/app/ideas/${ideaIdFromState}` : '/app/builds'}
            className="inline-flex text-sm text-exist-muted transition-colors hover:text-white"
          >
            ← {ideaIdFromState ? 'Back to Idea' : 'My Builds'}
          </Link>

          <header className="mt-6 mb-8 sm:mt-8">
            <p className="text-xs font-medium tracking-[0.22em] text-exist-muted uppercase">
              New Build
            </p>
            <h1 className="mt-2 text-[1.75rem] font-semibold leading-tight tracking-tight text-white sm:text-3xl">
              Configure your Build
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-exist-muted sm:text-[15px]">
              Turn your refined idea into a living workspace with product type, market, modules and stack.
            </p>
          </header>

          <div className="rounded-[1.25rem] border border-white/[0.04] bg-white/[0.015] p-4 sm:p-6">
            <NewBuildWizard
              initialIdea={initialIdea}
              ideaId={ideaIdFromState ?? linkedIdea?.id}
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
