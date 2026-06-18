import type { AppConfigModel } from '../../types/projectFiles'
import type { BuildContext } from './types'
import { mapProductType } from './types'
import { appendMobileCss } from '../projectFiles/mobileShell'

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
  return enhanceCopyForProfessionalPage(config, ctx)
}

export interface ProfessionalLandingPreview {
  howItWorks: { title: string; body: string }[]
  forClients: { title: string; body: string }
  forOwners: { title: string; body: string }
  benefits: string[]
  secondaryCta: string
}

export interface PremiumLoginPreview {
  eyebrow: string
  title: string
  subtitle: string
  emailLabel: string
  passwordLabel: string
  cta: string
}

export function premiumLoginPreviewMeta(locale: 'es' | 'en'): PremiumLoginPreview {
  return locale === 'es'
    ? {
        eyebrow: 'Bienvenido de nuevo',
        title: 'Ingresá a tu cuenta',
        subtitle: 'Accedé a tu panel en segundos.',
        emailLabel: 'Email',
        passwordLabel: 'Contraseña',
        cta: 'Continuar',
      }
    : {
        eyebrow: 'Welcome back',
        title: 'Sign in to your account',
        subtitle: 'Access your dashboard in seconds.',
        emailLabel: 'Email',
        passwordLabel: 'Password',
        cta: 'Continue',
      }
}

export function professionalLandingPreviewMeta(
  config: AppConfigModel,
  ctx: BuildContext,
): ProfessionalLandingPreview {
  const locale = config.locale
  const template = mapProductType(ctx.productType)
  const secondaryCta =
    template === 'booking' && locale === 'es'
      ? 'Ver panel para peluquerías'
      : locale === 'es'
        ? 'Ver cómo funciona'
        : 'See how it works'

  const howItWorks =
    template === 'booking' && locale === 'es'
      ? [
          { title: 'Elegí servicio', body: 'Corte, color o tratamiento — sin mensajes de ida y vuelta.' },
          { title: 'Elegí horario disponible', body: 'Horarios reales según la agenda del salón.' },
          { title: 'Confirmá tu turno', body: 'Recibís confirmación al instante.' },
        ]
      : locale === 'es'
        ? [
            { title: 'Descubrí el valor', body: 'Entendé en segundos qué resuelve el producto.' },
            { title: 'Probá el flujo', body: 'Un recorrido simple, sin fricción.' },
            { title: 'Empezá hoy', body: 'CTA claro para convertir.' },
          ]
        : [
            { title: 'Pick a service', body: 'Clear options without back-and-forth messages.' },
            { title: 'Choose an open slot', body: 'Real availability from the schedule.' },
            { title: 'Confirm booking', body: 'Instant confirmation for your client.' },
          ]

  const forClients =
    template === 'booking' && locale === 'es'
      ? {
          title: 'Para clientes',
          body: 'Reservá cuando quieras, desde el celular, sin esperar respuesta por WhatsApp.',
        }
      : locale === 'es'
        ? { title: 'Para tus usuarios', body: 'Una experiencia clara desde el primer scroll.' }
        : { title: 'For your users', body: 'A clear experience from the first scroll.' }

  const forOwners =
    template === 'booking' && locale === 'es'
      ? {
          title: 'Para dueños de peluquería',
          body: 'Gestioná tu agenda, reducí mensajes y llamadas, y seguí el día desde un panel.',
        }
      : locale === 'es'
        ? { title: 'Para tu equipo', body: 'Operación más ordenada y menos caótica.' }
        : { title: 'For your team', body: 'More organized operations with less chaos.' }

  const benefits =
    template === 'booking' && locale === 'es'
      ? ['Gestioná tu agenda', 'Reducí mensajes y llamadas', 'Mostrá disponibilidad real', 'Confirmaciones automáticas']
      : locale === 'es'
        ? ['Jerarquía visual más clara', 'Copy específico del producto', 'CTA más fuerte', 'Secciones con propósito']
        : ['Clearer visual hierarchy', 'Product-specific copy', 'Stronger CTA', 'Purposeful sections']

  return { howItWorks, forClients, forOwners, benefits, secondaryCta }
}

export function enhanceCopyForProfessionalPage(
  config: AppConfigModel,
  ctx: BuildContext,
): AppConfigModel['copy'] {
  const locale = config.locale
  const template = mapProductType(ctx.productType)
  let headline = config.copy.headline
  let subheadline = config.copy.subheadline
  let primaryCta = config.copy.primaryCta

  if (template === 'booking' && locale === 'es') {
    headline = 'Reservá turnos sin llamadas ni mensajes eternos'
    subheadline = `${ctx.buildName} ayuda a peluquerías a mostrar disponibilidad, recibir reservas y ordenar la agenda diaria desde un solo lugar.`
    primaryCta = 'Reservar un turno'
  } else if (template === 'booking') {
    headline = 'Book appointments without endless calls and messages'
    subheadline = `${ctx.buildName} helps salons show availability, take bookings, and run the daily schedule from one place.`
    primaryCta = 'Book an appointment'
  } else if (locale === 'es') {
    if (headline.length < 24 || /hero|value props|cta/i.test(headline)) {
      headline = `${ctx.buildName} — ${ctx.originalIdea?.slice(0, 60) || 'tu producto, más claro y profesional'}`
    }
    if (subheadline.length < 40) {
      subheadline = `Una experiencia más clara para tus usuarios, con mejor jerarquía visual y copy específico.`
    }
    if (primaryCta === 'Empezar' || primaryCta === 'Get started') primaryCta = 'Empezar ahora'
  }

  return { ...config.copy, headline, subheadline, primaryCta }
}

export function professionalHomePage(config: AppConfigModel, ctx: BuildContext): string {
  const locale = config.locale
  const { howItWorks, forClients, forOwners, benefits, secondaryCta } = professionalLandingPreviewMeta(config, ctx)

  return `import { appConfig } from '../config/appConfig'
import { Button } from '../components/Button'

export function Home() {
  return (
    <div className="home-premium home-professional">
      <section className="hero hero-premium">
        <p className="eyebrow">${config.appName}${config.market ? ` · ${config.market}` : ''}</p>
        <h1 className="hero-title">{appConfig.copy.headline}</h1>
        <p className="hero-sub">{appConfig.copy.subheadline}</p>
        <div className="hero-cta-row">
          <Button className="btn-primary btn-lg">{appConfig.copy.primaryCta}</Button>
          <Button className="btn-secondary btn-lg">${secondaryCta}</Button>
        </div>
      </section>
      <section className="section-premium">
        <h2 className="section-label">${locale === 'es' ? 'Cómo funciona' : 'How it works'}</h2>
        <div className="features features-premium">
          ${howItWorks
            .map(
              (s, i) => `<div className="card card-premium">
            <span className="step-num">${i + 1}</span>
            <h3>${s.title}</h3>
            <p>${s.body}</p>
          </div>`,
            )
            .join('\n          ')}
        </div>
      </section>
      <section className="section-premium section-split">
        <div className="card card-premium">
          <h3>${forClients.title}</h3>
          <p>${forClients.body}</p>
        </div>
        <div className="card card-premium">
          <h3>${forOwners.title}</h3>
          <p>${forOwners.body}</p>
        </div>
      </section>
      <section className="section-premium">
        <h2 className="section-label">${locale === 'es' ? 'Beneficios' : 'Benefits'}</h2>
        <div className="features features-premium">
          ${benefits
            .map(
              (b) => `<div className="card card-premium card-benefit">
            <h3>${b}</h3>
          </div>`,
            )
            .join('\n          ')}
        </div>
      </section>
      <section className="section-premium section-cta-final">
        <h2>${locale === 'es' ? 'Próximo paso' : 'Next step'}</h2>
        <p>${locale === 'es' ? 'Empezá a usar ' + config.appName + ' con una experiencia más profesional.' : 'Start using ' + config.appName + ' with a more professional experience.'}</p>
        <Button className="btn-primary btn-lg">{appConfig.copy.primaryCta}</Button>
      </section>
    </div>
  )
}
`
}

export function appendProfessionalStyles(css: string): string {
  let next = appendPremiumStyles(css)
  if (next.includes('.home-professional')) return appendMobileCss(next)
  return appendMobileCss(`${next}
.home-professional .hero-cta-row { flex-direction: row; flex-wrap: wrap; justify-content: center; }
.btn-secondary { background: transparent; border: 1px solid color-mix(in srgb, var(--accent) 45%, #333); color: var(--text); }
.section-split { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
.card-benefit h3 { font-size: 0.95rem; margin: 0; }
.section-cta-final { text-align: center; padding-bottom: 4rem; }
.section-cta-final h2 { margin: 0 0 0.5rem; font-size: 1.5rem; }
.section-cta-final p { color: var(--muted); margin: 0 0 1.25rem; }
`)
}

export function wrapPageWithInteractiveBackground(
  existingContent: string,
  screen: string,
  config: AppConfigModel,
): string {
  if (existingContent.includes('interactive-bg-shell')) {
    return existingContent.includes('interactive-bg-shell')
      ? existingContent
      : existingContent
  }

  if (existingContent.trim()) {
    const withShell = existingContent.replace(
      /return\s*\(\s*\n?\s*<(\w+)([^>]*)>/,
      'return (\n    <div className="interactive-bg-shell">\n      <$1$2>',
    )
    if (withShell !== existingContent) {
      return withShell.replace(/\)\s*\n\}\s*$/, '    </div>\n  )\n}\n')
    }
    return existingContent.replace(
      'className="home-premium home-professional"',
      'className="home-premium home-professional interactive-bg-shell"',
    ).replace(
      'className="home-premium"',
      'className="home-premium interactive-bg-shell"',
    )
  }

  if (screen === 'home' || !existingContent.trim()) {
    return `import { appConfig } from '../config/appConfig'
import { Button } from '../components/Button'

export function Home() {
  return (
    <div className="interactive-bg-shell home-premium">
      <section className="hero hero-premium">
        <p className="eyebrow">${config.appName}</p>
        <h1 className="hero-title">{appConfig.copy.headline}</h1>
        <p className="hero-sub">{appConfig.copy.subheadline}</p>
        <Button className="btn-primary btn-lg">{appConfig.copy.primaryCta}</Button>
      </section>
    </div>
  )
}
`
  }

  return existingContent
}

export function appendInteractiveBackgroundStyles(css: string): string {
  if (css.includes('.interactive-bg-shell')) return css
  return `${css}
.interactive-bg-shell {
  position: relative;
  min-height: 100%;
  background: radial-gradient(ellipse 80% 50% at 50% -20%, rgba(10, 132, 255, 0.18), transparent 60%),
    linear-gradient(180deg, #06080f 0%, #0a0c14 100%);
  overflow: hidden;
}
.interactive-bg-shell::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: radial-gradient(ellipse 70% 60% at 50% 30%, black 20%, transparent 75%);
  pointer-events: none;
}
.interactive-bg-shell::after {
  content: '';
  position: absolute;
  width: 420px;
  height: 420px;
  left: 50%;
  top: 20%;
  transform: translate(-50%, -50%);
  background: radial-gradient(circle, rgba(10, 132, 255, 0.22) 0%, transparent 65%);
  filter: blur(40px);
  pointer-events: none;
  animation: exist-glow-pulse 6s ease-in-out infinite;
}
.interactive-bg-shell > * { position: relative; z-index: 1; }
@keyframes exist-glow-pulse {
  0%, 100% { opacity: 0.65; transform: translate(-50%, -50%) scale(1); }
  50% { opacity: 1; transform: translate(-50%, -50%) scale(1.08); }
}
`
}
