import type { GeneratedApp, StudioConstructionPhase, StudioPage } from '../../types/studio'
import { useTranslation } from 'react-i18next'
import { StudioConstructionProgress } from './StudioConstructionProgress'

function pageBackground(app: GeneratedApp): { className: string; style?: React.CSSProperties } {
  const isLight = app.theme.mode === 'light'
  if (app.theme.backgroundColor) {
    return { className: '', style: { backgroundColor: app.theme.backgroundColor } }
  }
  return { className: isLight ? 'bg-zinc-50' : 'bg-zinc-950' }
}

function ProfessionalLanding({
  page,
  app,
  accent,
  isLight,
  bg,
  bgStyle,
  text,
  muted,
  card,
}: {
  page: StudioPage
  app: GeneratedApp
  accent: string
  isLight: boolean
  bg: string
  bgStyle?: React.CSSProperties
  text: string
  muted: string
  card: string
}) {
  const locale = app.copy?.locale ?? 'en'
  const copy = app.copy
  const steps = page.sectionDetails ?? page.sections.map((title) => ({ title, body: '' }))
  const audience = page.audienceBlocks ?? []
  const benefits = page.benefits ?? []
  const secondaryCta = page.secondaryCta ?? (locale === 'es' ? 'Ver cómo funciona' : 'See how it works')

  return (
    <div className={`${bg} min-h-[360px]`} style={bgStyle}>
      <div
        className="relative px-6 py-12 text-center sm:py-16"
        style={{
          background: isLight
            ? `linear-gradient(180deg, color-mix(in srgb, ${accent} 10%, white) 0%, transparent 70%)`
            : `linear-gradient(180deg, color-mix(in srgb, ${accent} 14%, #0a0a0a) 0%, transparent 70%)`,
        }}
      >
        <p className={`text-[10px] font-medium uppercase tracking-[0.14em] ${muted}`}>
          {copy?.market ?? page.title}
        </p>
        <h1 className={`mx-auto mt-4 max-w-2xl text-2xl font-bold leading-tight tracking-tight sm:text-4xl ${text}`}>
          {copy?.headline ?? page.title}
        </h1>
        <p className={`mx-auto mt-4 max-w-xl text-sm leading-relaxed sm:text-base ${muted}`}>
          {copy?.subheadline ?? ''}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            className="rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-lg"
            style={{ backgroundColor: accent, boxShadow: `0 8px 28px color-mix(in srgb, ${accent} 35%, transparent)` }}
          >
            {copy?.primaryCta ?? (locale === 'es' ? 'Empezar' : 'Get started')}
          </button>
          <button
            type="button"
            className={`rounded-xl border px-6 py-3 text-sm font-medium ${card} ${text}`}
            style={{ borderColor: `color-mix(in srgb, ${accent} 40%, ${isLight ? '#e4e4e7' : '#333'})` }}
          >
            {secondaryCta}
          </button>
        </div>
      </div>

      {steps.length > 0 && (
        <div className={`border-t px-6 py-10 ${isLight ? 'border-zinc-200' : 'border-white/10'}`}>
          <h2 className={`mb-6 text-center text-[11px] font-semibold uppercase tracking-[0.14em] ${muted}`}>
            {locale === 'es' ? 'Cómo funciona' : 'How it works'}
          </h2>
          <div className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-3">
            {steps.map((step, i) => (
              <div key={step.title} className={`rounded-2xl border ${card} p-5 text-left`}>
                <span
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold"
                  style={{ backgroundColor: `color-mix(in srgb, ${accent} 18%, transparent)`, color: accent }}
                >
                  {i + 1}
                </span>
                <p className={`mt-3 text-sm font-semibold ${text}`}>{step.title}</p>
                {step.body && <p className={`mt-2 text-xs leading-relaxed ${muted}`}>{step.body}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {audience.length > 0 && (
        <div className={`border-t px-6 py-10 ${isLight ? 'border-zinc-200' : 'border-white/10'}`}>
          <div className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-2">
            {audience.map((block) => (
              <div key={block.title} className={`rounded-2xl border ${card} p-5 text-left`}>
                <p className={`text-sm font-semibold ${text}`}>{block.title}</p>
                <p className={`mt-2 text-xs leading-relaxed ${muted}`}>{block.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {benefits.length > 0 && (
        <div className={`border-t px-6 py-10 ${isLight ? 'border-zinc-200' : 'border-white/10'}`}>
          <h2 className={`mb-6 text-center text-[11px] font-semibold uppercase tracking-[0.14em] ${muted}`}>
            {locale === 'es' ? 'Beneficios' : 'Benefits'}
          </h2>
          <div className="mx-auto grid max-w-4xl gap-3 sm:grid-cols-2">
            {benefits.map((b) => (
              <div key={b} className={`rounded-xl border ${card} px-4 py-3 text-left`}>
                <p className={`text-sm font-medium ${text}`}>{b}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={`border-t px-6 py-12 text-center ${isLight ? 'border-zinc-200' : 'border-white/10'}`}>
        <h2 className={`text-lg font-semibold ${text}`}>{locale === 'es' ? 'Próximo paso' : 'Next step'}</h2>
        <p className={`mx-auto mt-2 max-w-md text-sm ${muted}`}>
          {locale === 'es'
            ? `Empezá a usar ${copy?.market ?? page.title} con una experiencia más profesional.`
            : `Start using ${copy?.market ?? page.title} with a more professional experience.`}
        </p>
        <button
          type="button"
          className="mt-6 rounded-xl px-6 py-3 text-sm font-semibold text-white"
          style={{ backgroundColor: accent }}
        >
          {copy?.primaryCta ?? (locale === 'es' ? 'Empezar' : 'Get started')}
        </button>
      </div>

      {copy?.stackNote && <p className={`pb-6 text-center text-[10px] ${muted}`}>{copy.stackNote}</p>}
    </div>
  )
}

function InteractiveBgShell({ active, children }: { active: boolean; children: React.ReactNode }) {
  if (!active) return <>{children}</>
  return (
    <div className="relative min-h-full overflow-hidden bg-[#06080f]">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse 70% 60% at 50% 30%, black 20%, transparent 75%)',
        }}
      />
      <div
        className="pointer-events-none absolute left-1/2 top-[18%] h-72 w-72 -translate-x-1/2 rounded-full opacity-60 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(10,132,255,0.35) 0%, transparent 65%)' }}
      />
      <div className="relative z-[1]">{children}</div>
    </div>
  )
}

function PremiumLogin({
  page,
  accent,
  isLight,
  bg,
  bgStyle,
  text,
  muted,
  card,
  locale,
}: {
  page: StudioPage
  accent: string
  isLight: boolean
  bg: string
  bgStyle?: React.CSSProperties
  text: string
  muted: string
  card: string
  locale: string
}) {
  const meta = page.sectionDetails?.[0]
  const titleBlock = page.sectionDetails?.[1]
  const eyebrow = meta?.title ?? (locale === 'es' ? 'Bienvenido de nuevo' : 'Welcome back')
  const subtitle = meta?.body ?? (locale === 'es' ? 'Accedé a tu panel en segundos.' : 'Access your dashboard in seconds.')
  const title = titleBlock?.title ?? (locale === 'es' ? 'Ingresá a tu cuenta' : 'Sign in to your account')
  const cta = titleBlock?.body ?? (locale === 'es' ? 'Continuar' : 'Continue')
  const emailLabel = page.sections[0] ?? 'Email'
  const passwordLabel = page.sections[1] ?? (locale === 'es' ? 'Contraseña' : 'Password')

  return (
    <div className={`${bg} flex min-h-[360px] items-center justify-center p-6`} style={bgStyle}>
      <div
        className={`w-full max-w-sm rounded-2xl border p-8 shadow-2xl ${card}`}
        style={{
          borderColor: isLight ? undefined : 'rgba(255,255,255,0.08)',
          background: isLight
            ? 'white'
            : 'linear-gradient(165deg, rgba(255,255,255,0.05), rgba(255,255,255,0.01))',
          boxShadow: isLight ? undefined : '0 24px 48px rgba(0,0,0,0.35)',
        }}
      >
        <p className={`text-[10px] font-medium uppercase tracking-[0.12em] ${muted}`}>{eyebrow}</p>
        <h2 className={`mt-3 text-xl font-semibold leading-tight ${text}`}>{title}</h2>
        <p className={`mt-2 text-sm leading-relaxed ${muted}`}>{subtitle}</p>
        <div className="mt-6 space-y-4">
          <label className="block">
            <span className={`text-xs ${muted}`}>{emailLabel}</span>
            <div
              className={`mt-1.5 h-10 rounded-lg border px-3 ${card}`}
              style={{ borderColor: isLight ? undefined : '#3f3f46', background: isLight ? undefined : '#09090b' }}
            />
          </label>
          <label className="block">
            <span className={`text-xs ${muted}`}>{passwordLabel}</span>
            <div
              className={`mt-1.5 h-10 rounded-lg border px-3 ${card}`}
              style={{ borderColor: isLight ? undefined : '#3f3f46', background: isLight ? undefined : '#09090b' }}
            />
          </label>
          <button
            type="button"
            className="w-full rounded-lg py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: accent }}
          >
            {cta}
          </button>
        </div>
      </div>
    </div>
  )
}

function PageContent({ page, app }: { page: StudioPage; app: GeneratedApp }) {
  const accent = app.theme.accentColor
  const isLight = app.theme.mode === 'light'
  const interactiveBg = Boolean(app.theme.interactiveBackground)
  const { className: bg, style: bgStyle } = pageBackground(app)
  const text = isLight ? 'text-zinc-900' : 'text-white'
  const muted = isLight ? 'text-zinc-500' : 'text-zinc-400'
  const card = isLight ? 'border-zinc-200 bg-white' : 'border-white/10 bg-white/[0.03]'
  const locale = app.copy?.locale ?? 'en'
  const copy = app.copy

  switch (page.type) {
    case 'landing':
      if (page.layout === 'professional') {
        return (
          <InteractiveBgShell active={interactiveBg}>
            <ProfessionalLanding
              page={page}
              app={app}
              accent={accent}
              isLight={isLight}
              bg={bg}
              bgStyle={bgStyle}
              text={text}
              muted={muted}
              card={card}
            />
          </InteractiveBgShell>
        )
      }
      return (
        <InteractiveBgShell active={interactiveBg}>
        <div className={`${bg} min-h-[360px]`} style={bgStyle}>
          <div className="mx-auto max-w-2xl px-6 py-10 text-center sm:py-14">
            <p className={`text-[10px] uppercase tracking-wide ${muted}`}>{copy?.market ?? page.title}</p>
            <h1 className={`mt-3 text-2xl font-semibold leading-tight sm:text-3xl ${text}`}>
              {copy?.headline ?? page.title}
            </h1>
            <p className={`mt-4 text-sm leading-relaxed ${muted}`}>
              {copy?.subheadline ?? page.sections.join(' · ')}
            </p>
            <button
              type="button"
              className="mt-8 rounded-lg px-6 py-2.5 text-sm font-medium text-white shadow-lg"
              style={{ backgroundColor: accent }}
            >
              {copy?.primaryCta ?? (locale === 'es' ? 'Empezar' : 'Get started')}
            </button>
          </div>
          {page.sections.length > 0 && (
            <div className={`border-t ${isLight ? 'border-zinc-200' : 'border-white/10'} px-6 py-8`}>
              <h2 className={`mb-4 text-center text-xs font-medium uppercase tracking-wide ${muted}`}>
                {locale === 'es' ? 'Cómo funciona' : 'How it works'}
              </h2>
              <div className="mx-auto grid max-w-3xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {page.sections.map((section) => (
                  <div key={section} className={`rounded-xl border ${card} p-4 text-left`}>
                    <p className={`text-sm font-medium ${text}`}>{section}</p>
                    <p className={`mt-1 text-xs ${muted}`}>
                      {locale === 'es' ? 'Vista previa del flujo' : 'Flow preview'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {copy?.stackNote && (
            <p className={`pb-6 text-center text-[10px] ${muted}`}>{copy.stackNote}</p>
          )}
        </div>
        </InteractiveBgShell>
      )
    case 'booking':
      return (
        <div className={`${bg} p-6`} style={bgStyle}>
          <h2 className={`text-lg font-medium ${text}`}>{page.title}</h2>
          <p className={`mt-1 text-xs ${muted}`}>
            {locale === 'es' ? 'Flujo de reserva para clientes' : 'Client booking flow'}
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {(page.sections.length ? page.sections : ['Service', 'Time', 'Confirm']).map((step, i) => (
              <div key={step} className={`rounded-xl border ${card} p-4 ${i === 1 ? 'ring-1 ring-exist-accent/30' : ''}`}>
                <p className={`text-[10px] uppercase ${muted}`}>{locale === 'es' ? `Paso ${i + 1}` : `Step ${i + 1}`}</p>
                <p className={`mt-2 text-sm font-medium ${text}`}>{step}</p>
                {i === 1 && (
                  <div className="mt-3 grid grid-cols-3 gap-1">
                    {['10:00', '11:30', '15:00'].map((t) => (
                      <span key={t} className={`rounded border px-1 py-1 text-center text-[10px] ${card} ${text}`}>{t}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <button type="button" className="mt-6 rounded-lg px-5 py-2 text-sm text-white" style={{ backgroundColor: accent }}>
            {locale === 'es' ? 'Confirmar turno' : 'Confirm booking'}
          </button>
        </div>
      )
    case 'login':
      if (page.layout === 'premium_login') {
        return (
          <PremiumLogin
            page={page}
            accent={accent}
            isLight={isLight}
            bg={bg}
            bgStyle={bgStyle}
            text={text}
            muted={muted}
            card={card}
            locale={locale}
          />
        )
      }
      return (
        <div className={`${bg} flex min-h-[320px] items-center justify-center p-6`} style={bgStyle}>
          <div className={`w-full max-w-sm rounded-xl border ${card} p-6`}>
            <h2 className={`text-lg font-medium ${text}`}>{locale === 'es' ? 'Ingresar' : 'Sign in'}</h2>
            <p className={`mt-1 text-xs ${muted}`}>
              {app.modules.auth.provider === 'google' ? 'Google + Email' : 'Email + password'}
            </p>
            <div className="mt-4 space-y-2">
              <div className={`h-9 rounded-lg border ${card}`} />
              <div className={`h-9 rounded-lg border ${card}`} />
              <button type="button" className="w-full rounded-lg py-2 text-sm font-medium text-white" style={{ backgroundColor: accent }}>
                Continue
              </button>
            </div>
          </div>
        </div>
      )
    case 'dashboard':
      return (
        <div className={`${bg} p-6 space-y-4`} style={bgStyle}>
          <h2 className={`text-lg font-medium ${text}`}>{page.title}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {(page.sections.length ? page.sections : ['Overview', 'Activity', 'Actions']).map((m) => (
              <div key={m} className={`rounded-xl border ${card} p-4`}>
                <p className={`text-xs ${muted}`}>{m}</p>
                <p className={`mt-2 text-xl font-semibold ${text}`}>—</p>
              </div>
            ))}
          </div>
        </div>
      )
    case 'admin':
      return (
        <div className={`${bg} p-6`} style={bgStyle}>
          <h2 className={`text-lg font-medium ${text}`}>Admin</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {['Users', 'Content', 'Settings', 'Moderation'].map((item) => (
              <div key={item} className={`rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-100/90`}>
                {item}
              </div>
            ))}
          </div>
        </div>
      )
    case 'pricing':
      return (
        <div className={`${bg} p-6`} style={bgStyle}>
          <h2 className={`text-lg font-medium ${text}`}>Pricing</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {['Free', 'Pro', 'Team'].map((tier) => (
              <div key={tier} className={`rounded-xl border ${card} p-5`}>
                <p className={`font-medium ${text}`}>{tier}</p>
                <button type="button" className="mt-4 w-full rounded-lg py-2 text-xs text-white" style={{ backgroundColor: accent }}>
                  Choose
                </button>
              </div>
            ))}
          </div>
        </div>
      )
    case 'listings':
    case 'products':
      return (
        <div className={`${bg} p-6`} style={bgStyle}>
          {app.modules.search.enabled && (
            <div className={`mb-4 h-9 rounded-lg border ${card} px-3 flex items-center text-xs ${muted}`}>
              Search & filters…
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className={`rounded-xl border ${card} p-4`}>
                <div className={`h-20 rounded-lg ${isLight ? 'bg-zinc-100' : 'bg-white/5'}`} />
                <p className={`mt-3 text-sm font-medium ${text}`}>Item {n}</p>
                {app.modules.reviews.enabled && (
                  <p className="mt-1 text-xs text-amber-400">★★★★☆</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )
    case 'checkout':
      return (
        <div className={`${bg} p-6 max-w-md mx-auto`} style={bgStyle}>
          <h2 className={`text-lg font-medium ${text}`}>Checkout</h2>
          <div className={`mt-4 rounded-xl border ${card} p-4 space-y-2`}>
            <p className={`text-sm ${muted}`}>Cart · 2 items</p>
            <p className={`text-sm ${text}`}>
              Payment via {app.modules.payments.provider === 'mercadopago' ? 'Mercado Pago' : 'Stripe'}
            </p>
            <button type="button" className="mt-2 w-full rounded-lg py-2 text-sm text-white" style={{ backgroundColor: accent }}>
              Pay now
            </button>
          </div>
        </div>
      )
    case 'waitlist':
      return (
        <div className={`${bg} flex min-h-[280px] items-center justify-center p-6`} style={bgStyle}>
          <div className="text-center">
            <h2 className={`text-xl font-medium ${text}`}>Join the waitlist</h2>
            <div className={`mx-auto mt-4 h-9 w-64 rounded-lg border ${card}`} />
            <button type="button" className="mt-3 rounded-lg px-5 py-2 text-sm text-white" style={{ backgroundColor: accent }}>
              Get early access
            </button>
          </div>
        </div>
      )
    default:
      if (page.type === 'custom') {
        return (
          <div className={`${bg} p-6 sm:p-10 text-center`} style={bgStyle}>
            <h1 className={`text-2xl sm:text-3xl font-semibold ${text}`}>{page.title}</h1>
            <p className={`mt-3 text-sm ${muted}`}>{page.sections.join(' · ')}</p>
          </div>
        )
      }
      return (
        <div className={`${bg} p-6 sm:p-10 text-center`} style={bgStyle}>
          <h1 className={`text-2xl sm:text-3xl font-semibold ${text}`}>
            {page.title}
          </h1>
          <p className={`mt-3 text-sm ${muted}`}>
            {page.sections.join(' · ')}
          </p>
          <button
            type="button"
            className="mt-8 rounded-lg px-6 py-2.5 text-sm font-medium text-white shadow-lg"
            style={{ backgroundColor: accent }}
          >
            Get started
          </button>
          {app.theme.style === 'premium' && (
            <p className={`mt-6 text-xs ${muted}`}>Premium design · {app.theme.mode} mode</p>
          )}
        </div>
      )
  }
}

interface StudioPreviewFrameProps {
  app: GeneratedApp
  buildName: string
  previewSlug: string
  activeRoute: string
  deviceMode: 'desktop' | 'mobile'
  constructing?: boolean
  constructionPhase?: StudioConstructionPhase
  constructionFileCount?: number
  constructionVersion?: number
  onRouteChange: (route: string) => void
  onDeviceChange: (mode: 'desktop' | 'mobile') => void
  onRefresh: () => void
}

export function StudioPreviewFrame({
  app,
  buildName,
  previewSlug: _previewSlug,
  activeRoute,
  deviceMode,
  constructing = false,
  constructionPhase,
  constructionFileCount,
  constructionVersion,
  onRouteChange,
  onDeviceChange,
  onRefresh,
}: StudioPreviewFrameProps) {
  const { t } = useTranslation()
  const page = app.pages.find((p) => p.id === activeRoute) ?? app.pages[0]

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0a0a0c]">
      {/* Browser chrome */}
      <div className="flex items-center gap-3 border-b border-white/[0.06] bg-[#111113] px-3 py-2.5">
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-600" />
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-center rounded-lg border border-white/[0.06] bg-black/40 px-3 py-1.5">
          <span className="truncate text-[11px] text-zinc-400">{t('studio.previewBar')} · {buildName}</span>
        </div>
        <div className="exist-studio-segment shrink-0">
          <button
            type="button"
            onClick={() => onDeviceChange('desktop')}
            className={`exist-studio-segment-btn ${deviceMode === 'desktop' ? 'exist-studio-segment-btn-active' : 'exist-studio-segment-btn-idle'}`}
          >
            {t('studio.device.desktop')}
          </button>
          <button
            type="button"
            onClick={() => onDeviceChange('mobile')}
            className={`exist-studio-segment-btn ${deviceMode === 'mobile' ? 'exist-studio-segment-btn-active' : 'exist-studio-segment-btn-idle'}`}
          >
            {t('studio.device.mobile')}
          </button>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] text-zinc-500 transition-colors hover:border-white/20 hover:text-white"
          title={t('studio.previewRefresh')}
        >
          ↻
        </button>
      </div>

      {app.pages.length > 1 && (
        <nav className="flex gap-1.5 overflow-x-auto border-b border-white/[0.06] bg-[#0d0d0f] px-3 py-2">
          {app.pages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onRouteChange(p.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition-all ${
                p.id === (page?.id ?? 'home')
                  ? 'bg-exist-accent/15 text-exist-accent ring-1 ring-exist-accent/25'
                  : 'text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-300'
              }`}
            >
              {p.title}
            </button>
          ))}
        </nav>
      )}

      <div
        className={`exist-studio-chat-scroll relative min-h-0 flex-1 overflow-y-auto ${
          deviceMode === 'mobile' ? 'flex justify-center bg-[#08080a] p-5' : 'bg-[#08080a]'
        }`}
      >
        {constructing && constructionPhase && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm">
            <div className="w-full max-w-sm">
              <StudioConstructionProgress
                phase={constructionPhase}
                fileCount={constructionFileCount}
                versionNumber={constructionVersion}
                compact
              />
            </div>
          </div>
        )}
        <div
          className={
            deviceMode === 'mobile'
              ? 'exist-studio-chat-scroll h-full max-h-full w-[375px] shrink-0 overflow-y-auto rounded-[2rem] border-[3px] border-zinc-800 bg-black shadow-[0_25px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/10'
              : 'w-full'
          }
        >
          {page ? (
            <PageContent page={page} app={app} />
          ) : (
            <div className="flex h-64 items-center justify-center px-6 text-center text-sm text-zinc-500">
              {t('studio.previewEmpty')}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-white/[0.06] bg-[#111113] px-4 py-2 text-center text-[10px] text-zinc-600">
        {t('studio.previewFooter', { name: buildName, count: app.pages.length })}
      </div>
    </div>
  )
}
