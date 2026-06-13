import type { GeneratedApp, StudioPage } from '../../types/studio'
import { useTranslation } from 'react-i18next'

function PageContent({ page, app }: { page: StudioPage; app: GeneratedApp }) {
  const accent = app.theme.accentColor
  const isLight = app.theme.mode === 'light'
  const bg = isLight ? 'bg-zinc-50' : 'bg-zinc-950'
  const text = isLight ? 'text-zinc-900' : 'text-white'
  const muted = isLight ? 'text-zinc-500' : 'text-zinc-400'
  const card = isLight ? 'border-zinc-200 bg-white' : 'border-white/10 bg-white/[0.03]'

  switch (page.type) {
    case 'login':
      return (
        <div className={`${bg} flex min-h-[320px] items-center justify-center p-6`}>
          <div className={`w-full max-w-sm rounded-xl border ${card} p-6`}>
            <h2 className={`text-lg font-medium ${text}`}>Sign in</h2>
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
        <div className={`${bg} p-6 space-y-4`}>
          <h2 className={`text-lg font-medium ${text}`}>Dashboard</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {['Active users', 'Revenue', 'Tasks'].map((m) => (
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
        <div className={`${bg} p-6`}>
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
        <div className={`${bg} p-6`}>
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
        <div className={`${bg} p-6`}>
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
        <div className={`${bg} p-6 max-w-md mx-auto`}>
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
        <div className={`${bg} flex min-h-[280px] items-center justify-center p-6`}>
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
      return (
        <div className={`${bg} p-6 sm:p-10 text-center`}>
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
  onRouteChange: (route: string) => void
  onDeviceChange: (mode: 'desktop' | 'mobile') => void
  onRefresh: () => void
}

export function StudioPreviewFrame({
  app,
  buildName,
  previewSlug,
  activeRoute,
  deviceMode,
  onRouteChange,
  onDeviceChange,
  onRefresh,
}: StudioPreviewFrameProps) {
  const { t } = useTranslation()
  const page = app.pages.find((p) => p.id === activeRoute) ?? app.pages[0]
  const url = `localhost:exist/${previewSlug}${activeRoute !== 'home' ? `/${activeRoute}` : ''}`

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-exist-border px-3 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-exist-border bg-black/40 px-3 py-1.5">
          <span className="text-[10px] text-zinc-600">🔒</span>
          <span className="truncate font-mono text-[11px] text-zinc-400">{url}</span>
        </div>
        <div className="flex shrink-0 gap-1">
          <button type="button" onClick={onRefresh} className="rounded border border-exist-border px-2 py-1 text-[10px] text-zinc-400 hover:text-white" title={t('common.search')}>
            ↻
          </button>
          <button
            type="button"
            onClick={() => onDeviceChange('desktop')}
            className={`rounded border px-2 py-1 text-[10px] ${deviceMode === 'desktop' ? 'border-exist-accent/40 text-exist-accent' : 'border-exist-border text-zinc-500'}`}
          >
            Desktop
          </button>
          <button
            type="button"
            onClick={() => onDeviceChange('mobile')}
            className={`rounded border px-2 py-1 text-[10px] ${deviceMode === 'mobile' ? 'border-exist-accent/40 text-exist-accent' : 'border-exist-border text-zinc-500'}`}
          >
            Mobile
          </button>
        </div>
      </div>

      {app.pages.length > 1 && (
        <nav className="flex gap-1 overflow-x-auto border-b border-exist-border px-3 py-2">
          {app.pages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onRouteChange(p.id)}
              className={`shrink-0 rounded-full px-3 py-0.5 text-[10px] ${
                p.id === (page?.id ?? 'home')
                  ? 'bg-exist-accent/15 text-exist-accent'
                  : 'text-zinc-500 hover:text-white'
              }`}
            >
              {p.title}
            </button>
          ))}
        </nav>
      )}

      <div className={`flex-1 overflow-auto ${deviceMode === 'mobile' ? 'flex justify-center bg-zinc-900/50 p-4' : ''}`}>
        <div
          className={`overflow-hidden ${
            deviceMode === 'mobile' ? 'w-[375px] rounded-[1.25rem] border border-zinc-700 shadow-2xl' : 'h-full'
          }`}
        >
          {page ? (
            <PageContent page={page} app={app} />
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-zinc-500">
              No pages yet — try &quot;Generate MVP&quot;
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-exist-border px-3 py-1.5 text-[10px] text-zinc-600">
        Preview · {buildName} · {app.pages.length} page{app.pages.length !== 1 ? 's' : ''}
      </div>
    </div>
  )
}
