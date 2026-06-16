import type { CSSProperties } from 'react'
import type { StudioBlock, StudioTheme } from '../../types/studio'

function themeStyles(theme: StudioTheme): { wrapper: CSSProperties; card: string; cta: string; hero: string } {
  const radius =
    theme.borderRadius === 'xl' ? 'rounded-2xl' : theme.borderRadius === 'lg' ? 'rounded-xl' : theme.borderRadius === 'md' ? 'rounded-lg' : 'rounded-md'

  const card =
    theme.cardStyle === 'glass'
      ? `${radius} border border-white/10 bg-white/5 backdrop-blur-md`
      : theme.cardStyle === 'shadow'
        ? `${radius} border border-white/5 bg-white/[0.04] shadow-lg shadow-black/40`
        : `${radius} border border-white/[0.08] bg-white/[0.03]`

  const ctaBase = `${radius} px-5 py-2 text-sm font-medium text-white transition-transform hover:scale-[1.02]`
  const cta =
    theme.buttonStyle === 'glow'
      ? `${ctaBase} shadow-lg`
      : theme.buttonStyle === 'outline'
        ? `${ctaBase} border-2 bg-transparent`
        : ctaBase

  const density = theme.layoutDensity === 'compact' ? 'py-8' : theme.layoutDensity === 'spacious' ? 'py-16' : 'py-12'

  const bgStyle: CSSProperties =
    theme.backgroundStyle === 'gradient'
      ? { background: `linear-gradient(160deg, ${theme.primaryColor}22, #0a0a0f 60%)` }
      : theme.backgroundStyle === 'grid'
        ? {
            backgroundImage: `linear-gradient(${theme.accentColor}08 1px, transparent 1px), linear-gradient(90deg, ${theme.accentColor}08 1px, transparent 1px)`,
            backgroundSize: '24px 24px',
            backgroundColor: '#0a0a0f',
          }
        : theme.backgroundStyle === 'glass'
          ? { background: 'rgba(10,10,15,0.95)' }
          : { background: '#0a0a0f' }

  return { wrapper: bgStyle, card, cta, hero: density }
}

function BlockView({
  block,
  theme,
  mobile,
}: {
  block: StudioBlock
  theme: StudioTheme
  mobile: boolean
}) {
  const s = themeStyles(theme)
  const base = `${s.card} p-5`
  const ctaStyle = { backgroundColor: theme.accentColor, ...(theme.buttonStyle === 'glow' ? { boxShadow: `0 0 24px ${theme.accentColor}55` } : {}) }

  switch (block.type) {
    case 'nav':
      return (
        <header className={`${base} flex ${mobile ? 'flex-col gap-2' : 'items-center justify-between'} py-3`}>
          <span className="font-semibold text-white">{block.title}</span>
          <span className="text-xs text-zinc-500">{block.subtitle}</span>
        </header>
      )
    case 'hero':
      return (
        <section className={`${base} ${s.hero} text-center`}>
          <h1 className={`font-semibold text-white ${mobile ? 'text-2xl' : 'text-3xl'}`}>{block.title}</h1>
          {block.subtitle && <p className="mt-3 text-zinc-400">{block.subtitle}</p>}
          {block.cta && (
            <button type="button" className={`mt-6 ${s.cta} ${mobile ? 'w-full' : ''}`} style={ctaStyle}>
              {block.cta}
            </button>
          )}
        </section>
      )
    case 'features':
      return (
        <section className={base}>
          <h2 className="text-lg font-medium text-white">{block.title}</h2>
          <ul className={`mt-4 grid gap-3 ${mobile ? 'grid-cols-1' : 'sm:grid-cols-3'}`}>
            {(block.items ?? []).map((item) => (
              <li key={item} className={`${s.card} px-3 py-4 text-sm text-zinc-300`}>
                {item}
              </li>
            ))}
          </ul>
        </section>
      )
    case 'pricing':
    case 'payments':
      return (
        <section className={base}>
          <h2 className="text-lg font-medium text-white">{block.title}</h2>
          <div className={`mt-4 grid gap-3 ${mobile ? 'grid-cols-1' : 'sm:grid-cols-3'}`}>
            {(block.items ?? []).map((item) => (
              <div
                key={item}
                className={`${s.card} px-4 py-5 text-sm text-zinc-300`}
                style={{ borderColor: `${theme.accentColor}33` }}
              >
                {item}
              </div>
            ))}
          </div>
          {block.cta && (
            <button type="button" className={`mt-4 ${s.cta}`} style={ctaStyle}>
              {block.cta}
            </button>
          )}
        </section>
      )
    case 'auth':
      return (
        <section className={`${base} ${mobile ? '' : 'max-w-sm mx-auto'}`}>
          <h2 className="text-lg font-medium text-white">{block.title}</h2>
          {block.subtitle && <p className="mt-1 text-xs text-zinc-500">{block.subtitle}</p>}
          <div className="mt-4 space-y-2">
            <div className="h-9 rounded-lg border border-white/10 bg-black/30" />
            <div className="h-9 rounded-lg border border-white/10 bg-black/30" />
            <button type="button" className={`w-full ${s.cta}`} style={ctaStyle}>
              Continue
            </button>
          </div>
        </section>
      )
    case 'admin':
    case 'dashboard':
      return (
        <section className={base}>
          <h2 className="text-lg font-medium text-white">{block.title}</h2>
          <div className={`mt-4 grid gap-2 ${mobile ? 'grid-cols-1' : 'sm:grid-cols-3'}`}>
            {(block.items ?? []).map((item) => (
              <div key={item} className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-4 text-sm text-emerald-100/80">
                {item}
              </div>
            ))}
          </div>
        </section>
      )
    case 'cta':
      return (
        <section className={`${base} text-center py-8`}>
          <h2 className="text-xl font-medium text-white">{block.title}</h2>
          {block.cta && (
            <button type="button" className={`mt-4 ${s.cta} ${mobile ? 'w-full' : ''}`} style={ctaStyle}>
              {block.cta}
            </button>
          )}
        </section>
      )
    case 'footer':
      return (
        <footer className={`${base} py-4 text-center text-xs text-zinc-600`}>
          {block.title} · {block.subtitle}
        </footer>
      )
    default:
      return null
  }
}

interface StudioPreviewProps {
  blocks: StudioBlock[]
  theme?: StudioTheme
  previewMode?: 'desktop' | 'mobile'
}

export function StudioPreview({ blocks, theme, previewMode = 'desktop' }: StudioPreviewProps) {
  const t = theme ?? {
    mood: 'minimal' as const,
    primaryColor: '#6366f1',
    accentColor: '#6366f1',
    backgroundStyle: 'solid' as const,
    borderRadius: 'lg' as const,
    cardStyle: 'bordered' as const,
    buttonStyle: 'solid' as const,
    typographyFeel: 'clean',
    layoutDensity: 'comfortable' as const,
  }
  const mobile = previewMode === 'mobile'
  const s = themeStyles(t)

  return (
    <div
      className={`overflow-hidden rounded-xl border border-exist-border ${mobile ? 'mx-auto max-w-[390px]' : ''}`}
      style={s.wrapper}
    >
      <div className={`space-y-4 p-4 sm:p-6 ${mobile ? 'text-sm' : ''}`}>
        {blocks.map((b) => (
          <BlockView key={b.id} block={b} theme={t} mobile={mobile} />
        ))}
      </div>
    </div>
  )
}
