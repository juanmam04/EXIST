import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PublicLayout } from '../components/layout/PublicLayout'
import { LandingIdeaBlock } from '../components/landing/LandingIdeaBlock'
import { ExecutionSystemPreview } from '../components/landing/ExecutionSystemPreview'
import { BrandStatement, OutputPills, TransformLabel } from '../components/landing/LandingOutputMeta'
import { useGeneration } from '../context/GenerationContext'
import { useAuth } from '../context/AuthContext'
import { useBuilds } from '../context/BuildsContext'
import { trackFreeLimitHit } from '../lib/adminStorage'
import { generateExecutionSystem, GenerationError } from '../services/generateExecutionSystem'
import { apiNetworkErrorMessage } from '../lib/api'
import { savePreview } from '../lib/storage'

export function LandingPage() {
  const navigate = useNavigate()
  const { isGenerating, startGenerating, stopGenerating } = useGeneration()
  const { isAuthenticated, user } = useAuth()
  const { saveBuild, openUpgradeModal, canCreateNewBuild } = useBuilds()
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (idea: string) => {
    setError(null)

    if (isAuthenticated && !canCreateNewBuild) {
      trackFreeLimitHit(user?.email)
      openUpgradeModal()
      return
    }

    startGenerating(idea)
    try {
      const system = await generateExecutionSystem(idea)

      if (isAuthenticated) {
        const build = saveBuild(system)
        if (build) navigate(`/app/builds/${build.id}`)
        else openUpgradeModal()
      } else {
        savePreview(system)
        navigate('/preview')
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
    <PublicLayout>
      <div className="exist-landing-bg relative min-h-[calc(100vh-var(--exist-navbar-h))]">
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pb-24 sm:pt-12">
          <div className="mb-7 text-center sm:mb-8">
            <p className="mb-3 text-xs font-medium tracking-[0.22em] text-exist-muted uppercase sm:text-[11px] sm:tracking-[0.28em]">
              Execution engine for builders
            </p>

            <h1 className="text-[2.875rem] font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl md:text-[4.25rem]">
              Make ideas exist.
            </h1>

            <p className="mx-auto mt-4 max-w-md text-lg font-medium text-zinc-400 sm:mt-3 sm:text-lg">
              One idea in. One execution system out.
            </p>

            <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-exist-muted sm:mt-2.5 sm:text-base">
              Drop a raw idea. Turn it into what to build, what to cut, how to build it, and how to
              launch.
            </p>
          </div>

          <div className="relative">
            <div className="pointer-events-none absolute -inset-x-8 top-1/2 -z-10 h-[480px] -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(10,132,255,0.09)_0%,transparent_68%)]" />

            <div className="rounded-[1.25rem] border border-white/[0.04] bg-white/[0.015] p-3 sm:p-4 lg:p-5">
              <div className="grid items-start gap-5 lg:grid-cols-2 lg:gap-6 xl:gap-7">
                <div className="lg:sticky lg:top-[4.5rem]">
                  <LandingIdeaBlock onSubmit={handleSubmit} isLoading={isGenerating} error={error} />
                </div>

                <div className="space-y-4 lg:space-y-5">
                  <TransformLabel className="lg:justify-start" />

                  <ExecutionSystemPreview />

                  <div>
                    <p className="mb-2.5 text-[10px] uppercase tracking-[0.14em] text-zinc-600">
                      Full system includes
                    </p>
                    <OutputPills />
                    <div className="mt-5 border-t border-white/[0.05] pt-5">
                      <BrandStatement />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  )
}
