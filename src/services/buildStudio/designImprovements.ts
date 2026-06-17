import type { AppConfigModel } from '../../types/projectFiles'
import type { BuildContext } from './types'
import { mapProductType } from './types'

export function premiumHomeSections(config: AppConfigModel, ctx: BuildContext): string[] {
  const template = mapProductType(ctx.productType)
  const locale = config.locale
  if (template === 'booking') {
    return locale === 'es'
      ? ['Reservá online 24/7', 'Elegí servicio y horario', 'Confirmación al instante', 'Panel para el negocio']
      : ['Book online 24/7', 'Pick service & time', 'Instant confirmation', 'Owner dashboard']
  }
  return locale === 'es'
    ? ['Propuesta clara', 'Cómo funciona', 'Prueba social', 'CTA final']
    : ['Clear value prop', 'How it works', 'Social proof', 'Final CTA']
}

export function premiumHomePage(config: AppConfigModel, sections: string[]): string {
  const locale = config.locale
  const steps = sections.slice(0, 4)
  return `import { appConfig } from '../config/appConfig'
import { Button } from '../components/Button'

export function Home() {
  return (
    <div className="home-premium">
      <section className="hero hero-premium">
        <p className="eyebrow">${config.market ?? config.appName}</p>
        <h1 className="hero-title">{appConfig.copy.headline}</h1>
        <p className="hero-sub">{appConfig.copy.subheadline}</p>
        <div className="hero-cta-row">
          <Button className="btn-primary btn-lg">{appConfig.copy.primaryCta}</Button>
          <span className="hero-note">${locale === 'es' ? 'Sin tarjeta · Cancelás cuando quieras' : 'No card required · Cancel anytime'}</span>
        </div>
      </section>
      <section className="section-premium">
        <h2 className="section-label">${locale === 'es' ? 'Cómo funciona' : 'How it works'}</h2>
        <div className="features features-premium">
          ${steps
            .map(
              (s, i) => `<div className="card card-premium">
            <span className="step-num">${i + 1}</span>
            <h3>${s}</h3>
            <p>${locale === 'es' ? 'Flujo pensado para convertir' : 'Conversion-focused flow'}</p>
          </div>`,
            )
            .join('\n          ')}
        </div>
      </section>
      <section className="trust-band">
        <p>${locale === 'es' ? 'Diseño listo para crecer · Mobile first' : 'Ready to scale · Mobile first'}</p>
      </section>
    </div>
  )
}
`
}

export function appendPremiumStyles(css: string): string {
  if (css.includes('.hero-premium')) return css
  return `${css}
.home-premium { max-width: 72rem; margin: 0 auto; }
.hero-premium { padding: 4rem 1.5rem 3rem; text-align: center; background: linear-gradient(180deg, rgba(10,132,255,0.08) 0%, transparent 55%); border-radius: 0 0 1.5rem 1.5rem; }
.hero-title { font-size: clamp(2rem, 5vw, 3rem); font-weight: 700; line-height: 1.1; margin: 0.75rem 0; letter-spacing: -0.02em; }
.hero-sub { font-size: 1.125rem; color: var(--muted); max-width: 36rem; margin: 0 auto 1.75rem; line-height: 1.6; }
.hero-cta-row { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; }
.btn-lg { padding: 0.9rem 1.75rem; font-size: 1rem; border-radius: 0.75rem; box-shadow: 0 8px 24px rgba(10,132,255,0.25); }
.hero-note { font-size: 0.8rem; color: var(--muted); }
.section-premium { padding: 2.5rem 1.5rem 3rem; }
.section-label { text-align: center; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.14em; color: var(--muted); margin-bottom: 1.5rem; }
.features-premium { gap: 1.25rem; }
.card-premium { position: relative; padding: 1.5rem 1.25rem; border-radius: 1rem; border: 1px solid #27272a; background: linear-gradient(145deg, rgba(255,255,255,0.04), transparent); transition: border-color 0.2s; }
.card-premium:hover { border-color: color-mix(in srgb, var(--accent) 35%, #27272a); }
.card-premium .step-num { display: inline-flex; align-items: center; justify-content: center; width: 1.75rem; height: 1.75rem; border-radius: 999px; background: color-mix(in srgb, var(--accent) 18%, transparent); color: var(--accent); font-size: 0.75rem; font-weight: 600; margin-bottom: 0.75rem; }
.card-premium h3 { margin: 0 0 0.35rem; font-size: 1rem; }
.card-premium p { margin: 0; font-size: 0.85rem; color: var(--muted); }
.trust-band { text-align: center; padding: 1.5rem; font-size: 0.8rem; color: var(--muted); border-top: 1px solid #27272a; }
.eyebrow { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.12em; color: var(--muted); }
`
}

export function enhanceCopyForPremium(config: AppConfigModel, ctx: BuildContext): AppConfigModel['copy'] {
  const locale = config.locale
  const template = mapProductType(ctx.productType)
  let headline = config.copy.headline
  let subheadline = config.copy.subheadline
  let primaryCta = config.copy.primaryCta

  if (template === 'booking' && locale === 'es') {
    if (headline.length < 20) headline = `${ctx.buildName} — reservá turnos sin llamar`
    if (subheadline.length < 30) subheadline = 'Tus clientes eligen servicio y horario online. Vos ves todo en un panel claro.'
    primaryCta = primaryCta === 'Empezar' || primaryCta === 'Get started' ? 'Reservar turno' : primaryCta
  }

  return { ...config.copy, headline, subheadline, primaryCta }
}
