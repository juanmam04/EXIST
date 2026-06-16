import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { NewBuildWizard, type NewBuildWizardResult } from '../components/build/NewBuildWizard'
import { useGeneration } from '../context/GenerationContext'
import { useBuilds } from '../context/BuildsContext'
import { useAuth } from '../context/AuthContext'
import { useIdeasContext } from '../context/IdeasContext'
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

export function NewBuildPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isGenerating, startGenerating, stopGenerating } = useGeneration()
  const { saveBuild, canCreateNewBuild, openUpgradeModal } = useBuilds()
  const { user } = useAuth()
  const { convertIdeaToBuild } = useIdeasContext()
  const [error, setError] = useState<string | null>(null)

  const locationState = location.state as { pendingIdea?: string; sourceIdeaId?: string } | null
  const pendingFromState = locationState?.pendingIdea
  const sourceIdeaId = locationState?.sourceIdeaId ?? loadPendingIdeaSourceId()
  const initialIdea = pendingFromState ?? loadPendingIdea() ?? ''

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
      const build = saveBuild(system, {
        ideaId: config.ideaId ?? sourceIdeaId ?? undefined,
        buildConfig: config,
      })
      if (build) {
        const ideaId = config.ideaId ?? sourceIdeaId ?? consumePendingIdeaSourceId()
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

  return (
    <AppLayout>
      <div className="exist-landing-bg relative min-h-[calc(100vh-var(--exist-navbar-h))]">
        <div className="relative mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6 sm:pb-20 sm:pt-10">
          <Link
            to={sourceIdeaId ? `/ideas/${sourceIdeaId}` : '/app/builds'}
            className="inline-flex text-sm text-exist-muted transition-colors hover:text-white"
          >
            ← {sourceIdeaId ? 'Back to Idea' : 'My Builds'}
          </Link>

          <header className="mt-6 mb-8 sm:mt-8">
            <p className="text-xs font-medium tracking-[0.22em] text-exist-muted uppercase">
              Nuevo Build
            </p>
            <h1 className="mt-2 text-[1.75rem] font-semibold leading-tight tracking-tight text-white sm:text-3xl">
              EXIST entiende tu idea
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-exist-muted sm:text-[15px]">
              No es un formulario — es un setup inteligente. Contanos qué querés construir y te recomendamos producto, mercado, MVP y stack.
            </p>
          </header>

          <div className="rounded-[1.25rem] border border-white/[0.04] bg-white/[0.015] p-4 sm:p-6">
            <NewBuildWizard
              initialIdea={initialIdea}
              ideaId={sourceIdeaId ?? undefined}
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
