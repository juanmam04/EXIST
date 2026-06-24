import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { LandingLayout } from '../components/layout/LandingLayout'
import { LandingIdeaBlock } from '../components/landing/LandingIdeaBlock'
import { ExecutionSystemPreview } from '../components/landing/ExecutionSystemPreview'
import { BrandStatement, OutputPills, TransformLabel } from '../components/landing/LandingOutputMeta'
import { LandingProductFlow } from '../components/landing/LandingProductFlow'
import { BuildPlanPreviewCard } from '../components/landing/BuildPlanPreviewCard'
import { LandingPricingSection } from '../components/landing/LandingPricingSection'
import { useGeneration } from '../context/GenerationContext'
import { useAuth } from '../context/AuthContext'
import { useBuilds } from '../context/BuildsContext'
import { trackFreeLimitHit } from '../lib/adminStorage'
import { generateExecutionSystem, GenerationError } from '../services/generateExecutionSystem'
import { IdeaInputError } from '../services/assessIdeaInput'
import { apiNetworkErrorMessage } from '../lib/api'
import { savePreview } from '../lib/storage'
import { useTranslation } from 'react-i18next'

export function LandingPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { isGenerating, startGenerating, stopGenerating } = useGeneration()
  const { isAuthenticated, user } = useAuth()
  const { saveBuild, openUpgradeModal, canCreateNewBuild } = useBuilds()
  const [error, setError] = useState<string | null>(null)

  const createBuildHref = isAuthenticated ? '/app/builds/new' : '/signup'
  const thinkHref = '/think'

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
        err instanceof GenerationError || err instanceof IdeaInputError
          ? err.message
          : apiNetworkErrorMessage()
      setError(message)
    } finally {
      stopGenerating()
    }
  }

  return (
    <LandingLayout>
      <div className="exist-landing-bg relative min-h-[calc(100vh-var(--exist-navbar-h))]">
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pb-24 sm:pt-12">
          {/* Hero */}
          <div className="mb-14 text-center sm:mb-20">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1.5 text-[11px] font-medium tracking-[0.18em] text-exist-muted uppercase">
              {t('landing.badge')}
            </p>

            <h1 className="mx-auto max-w-4xl text-[2.875rem] font-semibold leading-[1.02] tracking-[-0.03em] text-white sm:text-6xl md:text-[4.5rem]">
              {t('landing.heroTitle')}
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-lg font-medium leading-relaxed text-zinc-400 sm:mt-5 sm:text-xl">
              {t('landing.heroSubtitle')}
            </p>

            <div className="mx-auto mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={thinkHref}
                className="inline-flex items-center rounded-lg bg-exist-accent px-5 py-2.5 text-sm font-medium text-white shadow-[0_0_24px_rgba(10,132,255,0.2)] transition-colors hover:bg-exist-accent-hover"
              >
                {t('landing.ctaPrimary')}
              </Link>
              <Link
                to={createBuildHref}
                className="inline-flex items-center rounded-lg border border-white/[0.12] bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-exist-accent/35 hover:bg-exist-accent/[0.06]"
              >
                {t('landing.ctaSecondary')}
              </Link>
            </div>
          </div>

          {/* Product flow */}
          <div className="mb-16 sm:mb-20">
            <LandingProductFlow />
          </div>

          {/* Interactive generator */}
          <section className="relative mb-16 sm:mb-20">
            <div className="pointer-events-none absolute -inset-x-8 top-1/2 -z-10 h-[480px] -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(10,132,255,0.09)_0%,transparent_68%)]" />

            <div className="mb-8 text-center">
              <h2 className="text-lg font-semibold text-white sm:text-xl">{t('landing.generatorTitle')}</h2>
              <p className="mx-auto mt-2 max-w-lg text-sm text-exist-muted">{t('landing.generatorSubtitle')}</p>
            </div>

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
                      {t('landing.fullSystemIncludes')}
                    </p>
                    <OutputPills />
                    <div className="mt-5 border-t border-white/[0.05] pt-5">
                      <BrandStatement />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Build plan preview */}
          <section className="mb-16 sm:mb-20">
            <div className="mb-8 text-center">
              <h2 className="text-lg font-semibold text-white sm:text-xl">{t('landing.planSectionTitle')}</h2>
              <p className="mx-auto mt-2 max-w-lg text-sm text-exist-muted">{t('landing.planSectionSubtitle')}</p>
            </div>
            <BuildPlanPreviewCard />
          </section>

          {/* Pricing */}
          <div className="mb-16 sm:mb-20">
            <LandingPricingSection />
          </div>

          <footer className="border-t border-white/[0.06] pt-8 text-center">
            <p className="text-xs text-zinc-600">{t('landing.footer')}</p>
            <div className="mt-4 flex justify-center gap-4">
              <Link to="/think" className="text-xs text-zinc-500 hover:text-white">
                Think
              </Link>
              <Link to={createBuildHref} className="text-xs text-zinc-500 hover:text-white">
                {t('landing.ctaSecondary')}
              </Link>
              <Link to="/plans" className="text-xs text-zinc-500 hover:text-white">
                {t('nav.pricing')}
              </Link>
            </div>
          </footer>
        </div>
      </div>
    </LandingLayout>
  )
}
