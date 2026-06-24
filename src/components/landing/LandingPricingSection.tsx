import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getProCtaHref, getProCtaLabel, getPaymentLink } from '../../lib/paymentConfig'
import { Button } from '../ui/Button'

export function LandingPricingSection() {
  const { t } = useTranslation()
  const freeFeatures = t('landing.pricing.freeFeatures', { returnObjects: true }) as string[]
  const proFeatures = t('landing.pricing.proFeatures', { returnObjects: true }) as string[]
  const proHref = getProCtaHref()
  const proLabel = getProCtaLabel()
  const hasPayment = Boolean(getPaymentLink())
  const isExternal = proHref.startsWith('http')

  return (
    <section id="pricing" className="scroll-mt-24 mx-auto max-w-4xl">
      <div className="mb-10 text-center">
        <h2 className="text-xl font-semibold text-white sm:text-2xl">{t('landing.pricing.title')}</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm text-exist-muted sm:text-base">
          {t('landing.pricing.subtitle')}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6 sm:p-8">
          <p className="text-sm font-medium text-exist-muted">{t('landing.pricing.freeLabel')}</p>
          <p className="mt-2 text-3xl font-semibold text-white">$0</p>
          <ul className="mt-6 space-y-2.5">
            {freeFeatures.map((item) => (
              <li key={item} className="flex items-center gap-2 text-sm text-zinc-300">
                <span className="text-exist-accent">✓</span>
                {item}
              </li>
            ))}
          </ul>
          <Link to="/think" className="mt-8 block">
            <Button variant="secondary" size="lg" className="w-full">
              {t('landing.pricing.freeCta')}
            </Button>
          </Link>
        </div>

        <div className="rounded-2xl border border-exist-accent/30 bg-exist-accent/[0.06] p-6 sm:p-8">
          <p className="text-sm font-medium text-exist-accent">{t('landing.pricing.proLabel')}</p>
          <p className="mt-2 text-3xl font-semibold text-white">
            {hasPayment ? 'Pro' : t('landing.pricing.proEarly')}
          </p>
          <ul className="mt-6 space-y-2.5">
            {proFeatures.map((item) => (
              <li key={item} className="flex items-center gap-2 text-sm text-zinc-200">
                <span className="text-exist-accent">✓</span>
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            {isExternal ? (
              <a href={proHref} target="_blank" rel="noopener noreferrer" className="block">
                <Button size="lg" className="w-full">
                  {proLabel}
                </Button>
              </a>
            ) : (
              <a href={proHref} className="block">
                <Button size="lg" className="w-full">
                  {proLabel}
                </Button>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
