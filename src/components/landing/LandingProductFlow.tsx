import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'

function FlowArrow() {
  return (
    <div className="hidden items-center justify-center md:flex md:px-1 lg:px-2">
      <svg width="28" height="12" viewBox="0 0 28 12" fill="none" aria-hidden="true">
        <path d="M0 6h20M16 2l5 4-5 4" stroke="url(#flowGrad)" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        <defs>
          <linearGradient id="flowGrad" x1="0" y1="6" x2="28" y2="6">
            <stop stopColor="#52525b" />
            <stop offset="1" stopColor="#0A84FF" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  )
}

export function LandingProductFlow() {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()
  const cards = t('landing.flowCards', { returnObjects: true }) as {
    title: string
    body: string
    href: string
    cta: string
  }[]

  const resolveHref = (href: string) => {
    if (!isAuthenticated && (href.includes('/app/ideas') || href.includes('/app/builds'))) {
      return '/signup'
    }
    return href
  }

  return (
    <section className="mx-auto max-w-5xl">
      <div className="mb-10 text-center">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.2em] text-exist-accent">
          {t('landing.flowPipeline')}
        </p>
        <h2 className="text-xl font-semibold text-white sm:text-2xl">{t('landing.flowTitle')}</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-exist-muted sm:text-base">
          {t('landing.flowSubtitle')}
        </p>
      </div>

      <div className="relative rounded-2xl border border-white/[0.06] bg-gradient-to-b from-white/[0.03] to-transparent p-4 sm:p-6">
        <div className="pointer-events-none absolute inset-x-8 top-1/2 hidden h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-exist-accent/20 to-transparent md:block" />

        <div className="flex flex-col gap-4 md:flex-row md:items-stretch md:gap-0">
          {cards.map((card, i) => (
            <div key={card.title} className="flex flex-1 flex-col md:flex-row md:items-stretch">
              <Link
                to={resolveHref(card.href)}
                className="group relative flex flex-1 flex-col rounded-xl border border-white/[0.06] bg-[#0a0a0c]/80 p-5 transition-all hover:border-exist-accent/30 hover:bg-[#0c0c10] sm:p-6"
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-exist-accent">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md border border-exist-accent/25 bg-exist-accent/10 text-[11px]">
                      {i + 1}
                    </span>
                    {card.title}
                  </span>
                  {i < cards.length - 1 && (
                    <span className="text-[10px] text-zinc-600 md:hidden">→</span>
                  )}
                </div>
                <p className="flex-1 text-sm leading-relaxed text-zinc-400">{card.body}</p>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-white/80 transition-colors group-hover:text-exist-accent">
                  {card.cta}
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <path
                      d="M2.5 7h7M6.5 4.5 9 7l-2.5 2.5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </Link>
              {i < cards.length - 1 && <FlowArrow />}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
