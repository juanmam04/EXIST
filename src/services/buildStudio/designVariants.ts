import type { AppConfigModel } from '../../types/projectFiles'
import type { BuildContext } from './types'
import { mapProductType } from './types'
import { premiumHomePage, premiumHomeSections } from './designImprovements'
import { premiumLoginPage, premiumLoginStyles } from '../projectFiles/projectTemplates'
import { appendMobileCss } from '../projectFiles/mobileShell'

export type DesignVariant = 'default' | 'minimal' | 'premium' | 'bold' | 'glass'

export const DESIGN_VARIANT_ORDER: DesignVariant[] = ['default', 'minimal', 'premium', 'bold', 'glass']

export function normalizeDesignVariant(style: string | undefined): DesignVariant {
  if (style && DESIGN_VARIANT_ORDER.includes(style as DesignVariant)) {
    return style as DesignVariant
  }
  return 'default'
}

export function nextDesignVariant(current: string | undefined): DesignVariant {
  const variant = normalizeDesignVariant(current)
  const idx = DESIGN_VARIANT_ORDER.indexOf(variant)
  return DESIGN_VARIANT_ORDER[(idx + 1) % DESIGN_VARIANT_ORDER.length]
}

export function parseDesignVariantFromCommand(command: string): DesignVariant | 'next' | null {
  const c = command.toLowerCase()
  if (/\b(otro|nuevo|diferente|another|different|new)\b.*\b(dise[nñ]o|look|style)\b/.test(c)) return 'next'
  if (/\b(cambiar|change|try)\b.*\b(dise[nñ]o|look|style)\b/.test(c)) return 'next'
  if (/\bminimal\b|\bminimalista\b/.test(c)) return 'minimal'
  if (/\bpremium\b|\bprofesional\b/.test(c)) return 'premium'
  if (/\bbold\b|\batrevido\b|\bimpactante\b/.test(c)) return 'bold'
  if (/\bglass\b|\bglassmorphism\b|\bcristal\b/.test(c)) return 'glass'
  return null
}

function homeSections(config: AppConfigModel, ctx: BuildContext): string[] {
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

function minimalHomePage(config: AppConfigModel, sections: string[]): string {
  const locale = config.locale
  return `import { appConfig } from '../config/appConfig'
import { Button } from '../components/Button'

export function Home() {
  return (
    <div className="home-minimal">
      <section className="hero hero-minimal">
        <h1>{appConfig.copy.headline}</h1>
        <p>{appConfig.copy.subheadline}</p>
        <Button>{appConfig.copy.primaryCta}</Button>
      </section>
      <section className="features features-minimal">
        ${sections
          .slice(0, 3)
          .map((s) => `<div className="card card-minimal"><h3>${s}</h3></div>`)
          .join('\n        ')}
      </section>
      <p className="minimal-foot">${locale === 'es' ? 'Diseño minimal · Enfoque en lo esencial' : 'Minimal design · Focus on essentials'}</p>
    </div>
  )
}
`
}

function boldHomePage(config: AppConfigModel, sections: string[]): string {
  const locale = config.locale
  return `import { appConfig } from '../config/appConfig'
import { Button } from '../components/Button'

export function Home() {
  return (
    <div className="home-bold">
      <section className="hero hero-bold">
        <span className="bold-tag">{appConfig.market ?? appConfig.appName}</span>
        <h1>{appConfig.copy.headline}</h1>
        <p>{appConfig.copy.subheadline}</p>
        <Button className="btn-bold">{appConfig.copy.primaryCta}</Button>
      </section>
      <section className="bold-grid">
        ${sections
          .slice(0, 4)
          .map(
            (s, i) => `<div className="bold-card" style={{ animationDelay: '${i * 0.08}s' }}>
          <strong>0${i + 1}</strong>
          <h3>${s}</h3>
        </div>`,
          )
          .join('\n        ')}
      </section>
      <p className="bold-foot">${locale === 'es' ? 'Tipografía fuerte · Alto contraste' : 'Bold type · High contrast'}</p>
    </div>
  )
}
`
}

function glassHomePage(config: AppConfigModel, sections: string[]): string {
  const locale = config.locale
  return `import { appConfig } from '../config/appConfig'
import { Button } from '../components/Button'

export function Home() {
  return (
    <div className="home-glass">
      <div className="glass-bg" aria-hidden />
      <section className="hero hero-glass">
        <div className="glass-panel">
          <h1>{appConfig.copy.headline}</h1>
          <p>{appConfig.copy.subheadline}</p>
          <Button>{appConfig.copy.primaryCta}</Button>
        </div>
      </section>
      <section className="features features-glass">
        ${sections
          .slice(0, 3)
          .map((s) => `<div className="card card-glass"><h3>${s}</h3></div>`)
          .join('\n        ')}
      </section>
      <p className="glass-foot">${locale === 'es' ? 'Cristal · Profundidad y luz' : 'Glass · Depth and light'}</p>
    </div>
  )
}
`
}

function minimalLoginPage(locale: 'es' | 'en'): string {
  return `import { Button } from '../components/Button'

export function Login() {
  return (
    <div className="login-minimal">
      <form className="login-form login-minimal-form">
        <h1>${locale === 'es' ? 'Ingresar' : 'Sign in'}</h1>
        <input type="email" placeholder="Email" />
        <input type="password" placeholder="${locale === 'es' ? 'Contraseña' : 'Password'}" />
        <Button type="submit">${locale === 'es' ? 'Continuar' : 'Continue'}</Button>
      </form>
    </div>
  )
}
`
}

function boldLoginPage(locale: 'es' | 'en'): string {
  return `import { Button } from '../components/Button'

export function Login() {
  return (
    <div className="login-bold">
      <div className="login-bold-left">
        <h1>${locale === 'es' ? 'Tu producto, en marcha' : 'Your product, live'}</h1>
        <p>${locale === 'es' ? 'Accedé al panel con tu cuenta.' : 'Access your dashboard with your account.'}</p>
      </div>
      <form className="login-bold-form">
        <h2>${locale === 'es' ? 'Ingresar' : 'Sign in'}</h2>
        <input type="email" placeholder="Email" />
        <input type="password" placeholder="${locale === 'es' ? 'Contraseña' : 'Password'}" />
        <Button type="submit" className="btn-bold">${locale === 'es' ? 'Entrar' : 'Enter'}</Button>
      </form>
    </div>
  )
}
`
}

function glassLoginPage(locale: 'es' | 'en'): string {
  return `import { Button } from '../components/Button'

export function Login() {
  return (
    <div className="login-glass-wrap">
      <div className="glass-bg" aria-hidden />
      <form className="login-glass-card">
        <h1>${locale === 'es' ? 'Bienvenido' : 'Welcome'}</h1>
        <p>${locale === 'es' ? 'Ingresá a tu cuenta' : 'Sign in to your account'}</p>
        <input type="email" placeholder="Email" />
        <input type="password" placeholder="${locale === 'es' ? 'Contraseña' : 'Password'}" />
        <Button type="submit">${locale === 'es' ? 'Continuar' : 'Continue'}</Button>
      </form>
    </div>
  )
}
`
}

export function homePageForVariant(variant: DesignVariant, config: AppConfigModel, ctx: BuildContext): string {
  const sections = variant === 'premium' ? premiumHomeSections(config, ctx) : homeSections(config, ctx)
  switch (variant) {
    case 'minimal':
      return minimalHomePage(config, sections)
    case 'premium':
      return premiumHomePage(config, sections)
    case 'bold':
      return boldHomePage(config, sections)
    case 'glass':
      return glassHomePage(config, sections)
    default:
      return `import { appConfig } from '../config/appConfig'
import { Button } from '../components/Button'

export function Home() {
  return (
    <div>
      <section className="hero">
        <h1>{appConfig.copy.headline}</h1>
        <p>{appConfig.copy.subheadline}</p>
        <Button>{appConfig.copy.primaryCta}</Button>
      </section>
    </div>
  )
}
`
  }
}

export function loginPageForVariant(variant: DesignVariant, locale: 'es' | 'en'): string {
  switch (variant) {
    case 'minimal':
      return minimalLoginPage(locale)
    case 'premium':
      return premiumLoginPage(locale)
    case 'bold':
      return boldLoginPage(locale)
    case 'glass':
      return glassLoginPage(locale)
    default:
      return `import { Layout } from '../components/Layout'
import { Button } from '../components/Button'

export function Login() {
  return (
    <Layout title="${locale === 'es' ? 'Ingresar' : 'Login'}">
      <form className="login-form">
        <input type="email" placeholder="Email" />
        <input type="password" placeholder="${locale === 'es' ? 'Contraseña' : 'Password'}" />
        <Button type="submit">${locale === 'es' ? 'Continuar' : 'Continue'}</Button>
      </form>
    </Layout>
  )
}
`
  }
}

export function variantStylesCss(variant: DesignVariant, baseCss: string, accent: string): string {
  let css = baseCss
  if (!css.includes('--accent')) {
    css += `\n:root { --accent: ${accent}; }\n`
  }

  if (variant === 'minimal' && !css.includes('.home-minimal')) {
    css += `
.home-minimal { max-width: 52rem; margin: 0 auto; }
.hero-minimal { padding: 4rem 1.5rem 2rem; text-align: center; }
.hero-minimal h1 { font-size: 2.25rem; font-weight: 500; letter-spacing: -0.03em; }
.features-minimal { display: grid; gap: 1rem; padding: 2rem 1.5rem; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
.card-minimal { border: 1px solid #2a2a2e; border-radius: 0.5rem; padding: 1.25rem; background: transparent; }
.minimal-foot { text-align: center; color: var(--muted); font-size: 0.8rem; padding-bottom: 2rem; }
.login-minimal { min-height: 60vh; display: grid; place-items: center; padding: 2rem; }
.login-minimal-form { width: min(100%, 22rem); display: flex; flex-direction: column; gap: 0.75rem; }
.login-minimal-form h1 { margin: 0 0 0.5rem; font-size: 1.5rem; font-weight: 500; }
`
  }

  if (variant === 'bold' && !css.includes('.home-bold')) {
    css += `
.home-bold { max-width: 76rem; margin: 0 auto; }
.hero-bold { padding: 5rem 1.5rem 3rem; text-align: center; background: linear-gradient(135deg, rgba(255,60,120,0.12), rgba(10,132,255,0.15)); }
.bold-tag { display: inline-block; font-size: 0.7rem; letter-spacing: 0.2em; text-transform: uppercase; color: var(--accent); margin-bottom: 1rem; }
.hero-bold h1 { font-size: clamp(2.5rem, 7vw, 4.5rem); font-weight: 800; line-height: 0.95; margin: 0 0 1rem; }
.hero-bold p { font-size: 1.2rem; max-width: 36rem; margin: 0 auto 2rem; color: var(--muted); }
.btn-bold { font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; padding: 1rem 2rem; }
.bold-grid { display: grid; gap: 1rem; padding: 2rem 1.5rem 3rem; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
.bold-card { border: 2px solid var(--accent); border-radius: 0.25rem; padding: 1.5rem; animation: boldIn 0.5s ease both; }
.bold-card strong { color: var(--accent); font-size: 1.5rem; }
@keyframes boldIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
.login-bold { display: grid; grid-template-columns: 1fr 1fr; min-height: 70vh; }
.login-bold-left { padding: 3rem; display: flex; flex-direction: column; justify-content: center; background: #111; }
.login-bold-form { padding: 3rem; display: flex; flex-direction: column; gap: 1rem; justify-content: center; }
@media (max-width: 768px) { .login-bold { grid-template-columns: 1fr; } }
`
  }

  if (variant === 'glass' && !css.includes('.home-glass')) {
    css += `
.glass-bg { position: fixed; inset: 0; z-index: -1; background: radial-gradient(circle at 20% 20%, rgba(10,132,255,0.25), transparent 45%), radial-gradient(circle at 80% 0%, rgba(168,85,247,0.2), transparent 40%), #06080f; }
.home-glass { position: relative; }
.hero-glass { padding: 4rem 1.5rem; display: grid; place-items: center; }
.glass-panel { backdrop-filter: blur(16px); background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); border-radius: 1.25rem; padding: 2.5rem; max-width: 40rem; text-align: center; box-shadow: 0 24px 80px rgba(0,0,0,0.35); }
.features-glass { display: grid; gap: 1rem; padding: 0 1.5rem 3rem; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
.card-glass { backdrop-filter: blur(12px); background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 1rem; padding: 1.25rem; }
.login-glass-wrap { min-height: 70vh; display: grid; place-items: center; position: relative; padding: 2rem; }
.login-glass-card { width: min(100%, 24rem); backdrop-filter: blur(18px); background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.14); border-radius: 1.25rem; padding: 2rem; display: flex; flex-direction: column; gap: 0.75rem; box-shadow: 0 20px 60px rgba(0,0,0,0.4); }
`
  }

  if (variant === 'premium') {
    css = premiumLoginStyles().includes('.login-shell') && css.includes('.login-shell') ? css : css + premiumLoginStyles()
    if (!css.includes('.hero-premium')) {
      css += `
.home-premium { max-width: 72rem; margin: 0 auto; }
.hero-premium { padding: 4rem 1.5rem 3rem; text-align: center; }
`
    }
  }

  return appendMobileCss(css)
}

export function variantMarker(variant: DesignVariant): string {
  return `data-exist-variant="${variant}"`
}

export function pageHasVariant(content: string, variant: DesignVariant): boolean {
  if (content.includes(`data-exist-variant="${variant}"`)) return true
  switch (variant) {
    case 'minimal':
      return content.includes('home-minimal') || content.includes('login-minimal')
    case 'premium':
      return content.includes('hero-premium') || content.includes('login-shell')
    case 'bold':
      return content.includes('home-bold') || content.includes('login-bold')
    case 'glass':
      return content.includes('home-glass') || content.includes('login-glass')
    default:
      return !content.includes('home-premium') && !content.includes('home-minimal') && !content.includes('home-bold') && !content.includes('home-glass')
  }
}

export function stampVariantInPage(content: string, variant: DesignVariant): string {
  if (content.includes('data-exist-variant=')) {
    return content.replace(/data-exist-variant="[^"]+"/, variantMarker(variant))
  }
  return content.replace(
    /export function (Home|Login)/,
    `/* ${variantMarker(variant)} */\nexport function $1`,
  )
}
