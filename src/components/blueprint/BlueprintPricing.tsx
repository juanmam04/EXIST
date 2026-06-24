import { getUnlockHref, getUnlockLabel, getPaymentLink } from '../../lib/blueprintConfig'
import { Button } from '../ui/Button'

const FREE_ITEMS = [
  'Product promise',
  'Target user',
  'Core pain',
  'MVP scope',
] as const

const FULL_ITEMS = [
  'Build-first plan',
  'Pricing angle',
  'Landing copy',
  'Launch tweet',
  '7-day action plan',
] as const

export function BlueprintPricing() {
  const hasPayment = Boolean(getPaymentLink())
  const unlockHref = getUnlockHref()
  const unlockLabel = getUnlockLabel()
  const isExternal = unlockHref.startsWith('http')

  return (
    <section id="pricing" className="scroll-mt-24">
      <h2 className="text-center text-2xl font-semibold text-white">Pricing</h2>
      <p className="mx-auto mt-2 max-w-lg text-center text-sm text-exist-muted">
        Start free. Pay once when you’re ready to launch.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6 sm:p-8">
          <p className="text-sm font-medium text-exist-muted">Free preview</p>
          <p className="mt-2 text-3xl font-semibold text-white">$0</p>
          <ul className="mt-6 space-y-2.5">
            {FREE_ITEMS.map((item) => (
              <li key={item} className="flex items-center gap-2 text-sm text-zinc-300">
                <span className="text-exist-accent">✓</span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative rounded-2xl border border-exist-accent/30 bg-exist-accent/[0.06] p-6 sm:p-8">
          <p className="text-sm font-medium text-exist-accent">Full blueprint</p>
          <p className="mt-2 text-3xl font-semibold text-white">
            {hasPayment ? '$9' : 'Early access'}
            {hasPayment && (
              <span className="ml-1 text-base font-normal text-exist-muted">one-time</span>
            )}
          </p>
          <ul className="mt-6 space-y-2.5">
            {FULL_ITEMS.map((item) => (
              <li key={item} className="flex items-center gap-2 text-sm text-zinc-200">
                <span className="text-exist-accent">✓</span>
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            {isExternal ? (
              <a href={unlockHref} target="_blank" rel="noopener noreferrer" className="block">
                <Button size="lg" className="w-full">
                  {unlockLabel}
                </Button>
              </a>
            ) : (
              <a href={unlockHref} className="block">
                <Button size="lg" className="w-full">
                  {unlockLabel}
                </Button>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
