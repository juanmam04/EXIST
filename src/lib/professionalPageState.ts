import type { GeneratedApp } from '../types/studio'
import type { EngineIntent } from '../services/buildEngine/types'
import { screenToPagePath } from './resolvePreviewTargetScreen'
import { inspectAppConfig } from '../services/preview/previewRuntime'
import * as projectFiles from '../services/projectFiles/projectFileService'
import { normalizeDesignVariant, pageHasVariant } from '../services/buildStudio/designVariants'

export function isScreenAlreadyProfessional(
  buildId: string,
  screen: string,
  appState?: GeneratedApp,
): boolean {
  const path = screenToPagePath(screen)
  const content = projectFiles.readFile(buildId, path)?.content ?? ''
  const config = inspectAppConfig(buildId)
  const variant = normalizeDesignVariant(config?.theme.style ?? appState?.theme.style)
  const premiumTheme = variant !== 'default' || config?.theme.style === 'premium' || appState?.theme.style === 'premium'

  if (path.includes('Login.tsx')) {
    return pageHasVariant(content, variant) || content.includes('login-shell') || content.includes('login-form premium')
  }
  if (path.includes('Home.tsx')) {
    const professionalPreview = appState?.pages.find((p) => p.id === 'home')?.layout === 'professional'
    return (
      premiumTheme &&
      (pageHasVariant(content, variant) ||
        content.includes('home-professional') ||
        content.includes('home-premium') ||
        content.includes('hero-premium') ||
        professionalPreview)
    )
  }

  return premiumTheme && (pageHasVariant(content, variant) || content.includes('premium'))
}

export interface NextDesignUpgrade {
  intent: EngineIntent
  screen: string
  note: { es: string; en: string }
}

/** When the user asks to improve design again, apply the next visible upgrade instead of a no-op. */
export function resolveNextDesignUpgrade(
  buildId: string,
  screen: string,
  appState: GeneratedApp,
): NextDesignUpgrade | null {
  if (!isScreenAlreadyProfessional(buildId, screen, appState)) return null

  const path = screenToPagePath(screen)
  const content = projectFiles.readFile(buildId, path)?.content ?? ''

  if (screen === 'home') {
    const hasInteractive =
      Boolean(appState.theme.interactiveBackground) || content.includes('interactive-bg-shell')
    if (!hasInteractive) {
      return {
        intent: 'add_interactive_background',
        screen: 'home',
        note: {
          es: 'El inicio ya es premium — ahora agrego un fondo interactivo para un cambio visible.',
          en: 'Home is already premium — adding an interactive background for a visible change.',
        },
      }
    }

    const hasLogin = appState.pages.some((p) => p.id === 'login' || p.type === 'login')
    const loginContent = projectFiles.readFile(buildId, 'src/pages/Login.tsx')?.content ?? ''
    if (hasLogin && !loginContent.includes('login-shell') && !loginContent.includes('login-minimal') && !loginContent.includes('login-bold') && !loginContent.includes('login-glass')) {
      return {
        intent: 'improve_screen_design',
        screen: 'login',
        note: {
          es: 'El inicio ya está pulido — ahora mejoro el diseño del login.',
          en: 'Home is already polished — improving the login screen next.',
        },
      }
    }

    return {
      intent: 'change_design_variant',
      screen: 'home',
      note: {
        es: 'Ya aplicaste este estilo — pruebo un diseño distinto.',
        en: 'This style is already applied — trying a different design.',
      },
    }
  }

  return {
    intent: 'change_design_variant',
    screen,
    note: {
      es: 'Ya aplicaste este estilo — pruebo un diseño distinto.',
      en: 'This style is already applied — trying a different design.',
    },
  }
}

export function alreadyProfessionalDesignMessage(lang: 'es' | 'en', _screen: string): string {
  if (lang === 'es') {
    return `Ya pulí el inicio (premium + fondo interactivo). No hay otra mejora genérica sin repetir lo mismo.

Probá algo concreto:
• "Diseño premium en login"
• "Cambiá el botón principal a azul"
• "Reescribí el headline del hero"
• "Probá otro diseño"`
  }

  return `Home is already polished (premium + interactive background). There's no generic "improve design" left without duplicating work.

Try something specific:
• "Premium design on login"
• "Change the primary button to blue"
• "Rewrite the hero headline"
• "Try another design"`
}

export function alreadyProfessionalSuggestions(lang: 'es' | 'en') {
  return lang === 'es'
    ? [
        { id: 'login', label: 'Diseño premium en login', command: 'Diseño premium en login' },
        { id: 'color', label: 'Cambiar color del botón', command: 'cambiá el botón principal a azul' },
        { id: 'copy', label: 'Mejorar copy del hero', command: 'mejorá el copy del hero' },
      ]
    : [
        { id: 'login', label: 'Premium login design', command: 'improve premium design of the login screen' },
        { id: 'color', label: 'Change button color', command: 'change the primary button to blue' },
        { id: 'copy', label: 'Improve hero copy', command: 'improve the hero copy' },
      ]
}
