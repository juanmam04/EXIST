import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { IdeaConsole } from '../components/landing/IdeaConsole'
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

const INCLUDES = ['Execution system', 'Build sessions', 'Scope control', 'Launch plan'] as const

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

  const handleSubmit = async (idea: string) => {
    if (!canCreateNewBuild) {
      trackFreeLimitHit(user?.email)
      openUpgradeModal()
      return
    }
    if (!idea.trim()) return
    startGenerating(idea)
    setError(null)
    try {
      const system = await generateExecutionSystem(idea)
      const build = saveBuild(system)
      if (build) {
        const ideaId = sourceIdeaId ?? consumePendingIdeaSourceId()
        if (ideaId) convertIdeaToBuild(ideaId, build.id)
        navigate(`/app/builds/${build.id}`)
      } else openUpgradeModal()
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
            to="/app/builds"
            className="inline-flex text-sm text-exist-muted transition-colors hover:text-white"
          >
            ← My Builds
          </Link>

          <header className="mt-6 mb-8 sm:mt-8">
            <p className="text-xs font-medium tracking-[0.22em] text-exist-muted uppercase sm:tracking-[0.28em]">
              New workspace
            </p>
            <h1 className="mt-2 text-[1.75rem] font-semibold leading-tight tracking-tight text-white sm:text-3xl">
              Start a Build
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-exist-muted sm:text-[15px]">
              Drop one important idea. Get a living workspace — not a one-time doc.
            </p>
          </header>

          <div className="rounded-[1.25rem] border border-white/[0.04] bg-white/[0.015] p-3 sm:p-4">
            <IdeaConsole
              onSubmit={handleSubmit}
              isLoading={isGenerating}
              error={error}
              id="new-build-idea"
              placeholder="What do you want to make exist?"
              hintText="Describe the idea in plain language. Messy is fine."
              inputLabel="Your idea"
              requireNonEmpty
              useDefaultIfEmpty={false}
              defaultValue={initialIdea}
            />
          </div>

          <div className="mt-8">
            <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-600">
              Your workspace will include
            </p>
            <div className="flex flex-wrap gap-2">
              {INCLUDES.map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-xs text-zinc-400"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
