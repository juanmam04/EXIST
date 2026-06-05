import type { PlanDefinition } from '../../content/plans'
import { Button } from '../ui/Button'
import { PlanBadge } from './PlanBadge'
import { PlanFeatureList } from './PlanFeatureList'
import { WaitlistSuccessState } from './WaitlistSuccessState'

interface PricingCardProps {
  plan: PlanDefinition
  ctaLabel: string
  onCta: () => void
  ctaDisabled?: boolean
  ctaVariant?: 'primary' | 'secondary' | 'ghost'
  waitlistJoined?: boolean
  isCurrent?: boolean
}

export function PricingCard({
  plan,
  ctaLabel,
  onCta,
  ctaDisabled = false,
  ctaVariant = 'secondary',
  waitlistJoined = false,
  isCurrent = false,
}: PricingCardProps) {
  const highlighted = plan.highlighted

  return (
    <article
      className={`relative flex flex-col rounded-2xl border p-6 sm:p-7 ${
        highlighted
          ? 'border-exist-accent/35 bg-[#0c0c0f] shadow-[0_0_0_1px_rgba(10,132,255,0.08)_inset,0_16px_64px_rgba(10,132,255,0.08)]'
          : 'border-white/[0.08] bg-white/[0.02]'
      } ${plan.comingSoon ? 'opacity-95' : ''}`}
    >
      {highlighted && (
        <div
          className="pointer-events-none absolute -inset-px rounded-2xl bg-gradient-to-b from-exist-accent/10 to-transparent opacity-60"
          aria-hidden="true"
        />
      )}

      <div className="relative flex flex-1 flex-col">
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold text-white">{plan.name}</h2>
          {plan.badge && (
            <PlanBadge variant={plan.comingSoon ? 'muted' : 'accent'}>{plan.badge}</PlanBadge>
          )}
          {isCurrent && <PlanBadge variant="muted">Current plan</PlanBadge>}
        </div>

        <div className="mb-4 flex items-baseline gap-1">
          <span className="text-3xl font-semibold tracking-tight text-white">{plan.price}</span>
          {plan.priceNote && <span className="text-sm text-zinc-500">{plan.priceNote}</span>}
        </div>

        <p className="mb-6 text-sm leading-relaxed text-zinc-400">{plan.description}</p>

        <div className="mb-8 flex-1">
          <PlanFeatureList features={plan.features} />
        </div>

        {waitlistJoined ? (
          <WaitlistSuccessState planName={plan.name} />
        ) : (
          <Button
            variant={highlighted ? 'primary' : ctaVariant}
            className="w-full"
            disabled={ctaDisabled || isCurrent}
            onClick={onCta}
          >
            {isCurrent ? 'Current plan' : ctaLabel}
          </Button>
        )}
      </div>
    </article>
  )
}
