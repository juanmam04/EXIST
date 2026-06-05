import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { PublicLayout } from '../components/layout/PublicLayout'
import { PricingCard } from '../components/plans/PricingCard'
import { PLANS } from '../content/plans'
import { useAuth } from '../context/AuthContext'
import { getUserPlan } from '../lib/planLimits'
import {
  isBuilderWaitlistJoined,
  isStudioWaitlistJoined,
  joinBuilderWaitlist,
  joinStudioWaitlist,
} from '../lib/planStorage'

export function PlansPage() {
  const navigate = useNavigate()
  const { isAuthenticated, profile } = useAuth()
  const currentPlan = getUserPlan(profile?.plan)

  const [builderWaitlist, setBuilderWaitlist] = useState(isBuilderWaitlistJoined)
  const [studioWaitlist, setStudioWaitlist] = useState(isStudioWaitlistJoined)

  const handleFreeCta = () => {
    if (isAuthenticated) return
    navigate('/signup')
  }

  const handleBuilderCta = () => {
    joinBuilderWaitlist()
    setBuilderWaitlist(true)
  }

  const handleStudioCta = () => {
    joinStudioWaitlist()
    setStudioWaitlist(true)
  }

  const freePlan = PLANS.find((p) => p.id === 'free')!
  const builderPlan = PLANS.find((p) => p.id === 'builder')!
  const studioPlan = PLANS.find((p) => p.id === 'studio')!

  return (
    <PublicLayout>
      <div className="exist-landing-bg relative min-h-[calc(100vh-var(--exist-navbar-h))]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_center,rgba(10,132,255,0.07)_0%,transparent_70%)]" />

        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6 sm:pb-28 sm:pt-16">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-medium tracking-[0.22em] text-exist-muted uppercase">
              Plans
            </p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl md:text-[2.75rem] md:leading-tight">
              Choose how you want to build.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-zinc-400 sm:text-lg">
              Free gives you the first shape of an idea. Builder gives you the workspace to keep it
              moving.
            </p>
          </div>

          <div className="mt-14 grid items-start gap-5 lg:grid-cols-3 lg:gap-6">
            <PricingCard
              plan={freePlan}
              ctaLabel="Start free"
              ctaVariant="secondary"
              isCurrent={isAuthenticated && currentPlan === 'free'}
              ctaDisabled={isAuthenticated && currentPlan === 'free'}
              onCta={handleFreeCta}
            />
            <PricingCard
              plan={builderPlan}
              ctaLabel="Start Builder"
              waitlistJoined={builderWaitlist}
              isCurrent={currentPlan === 'builder'}
              onCta={handleBuilderCta}
            />
            <PricingCard
              plan={studioPlan}
              ctaLabel="Join waitlist"
              ctaVariant="secondary"
              waitlistJoined={studioWaitlist}
              onCta={handleStudioCta}
            />
          </div>

          <div className="mx-auto mt-16 max-w-2xl space-y-10 text-center">
            <div>
              <h2 className="text-lg font-medium text-white">Why active Builds?</h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-500 sm:text-base">
                EXIST is not for generating endless ideas. It is for keeping one important build
                moving through sessions, decisions, scope control, launch and iteration.
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-5 py-4">
              <p className="text-sm font-medium text-zinc-300">No payments are processed yet.</p>
              <p className="mt-2 text-sm leading-relaxed text-zinc-500">
                Payments are coming soon. For now, you can join the Builder waitlist.
              </p>
              {isAuthenticated ? (
                <Link
                  to="/app/builds"
                  className="mt-4 inline-block text-sm text-exist-accent transition-colors hover:text-exist-accent-hover"
                >
                  Back to My Builds →
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="mt-4 text-sm text-exist-accent transition-colors hover:text-exist-accent-hover"
                >
                  Back to home →
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  )
}
