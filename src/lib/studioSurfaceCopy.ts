import type { BuildPlan } from '../services/buildEngine/types'
import { friendlyPartLabel } from './studioFriendlyLabels'

/** User-facing copy — simple first, technical only behind disclosure. */

export function friendlyGitUnsynced(lang: 'es' | 'en'): string {
  return lang === 'es'
    ? 'Estos cambios todavía no están en GitHub.'
    : 'These changes are not on GitHub yet.'
}

export function friendlyVersionLine(versionNumber: number, lang: 'es' | 'en'): string {
  return lang === 'es' ? `Guardé la versión v${versionNumber}.` : `Saved version v${versionNumber}.`
}

export function humanChangeBullets(plan: BuildPlan, lang: 'es' | 'en'): string[] {
  switch (plan.intent) {
    case 'improve_current_page_professionally':
      return lang === 'es'
        ? [
            'Reescribí el hero con una propuesta más clara.',
            'Mejoré el CTA principal.',
            'Agregué secciones específicas para clientes y dueños.',
            'Ajusté espaciado, jerarquía y cards.',
            'Guardé una nueva versión.',
          ]
        : [
            'Rewrote the hero with a clearer value proposition.',
            'Improved the primary CTA.',
            'Added product-specific sections.',
            'Adjusted spacing, hierarchy, and cards.',
            'Saved a new version.',
          ]
    case 'improve_design':
      return lang === 'es'
        ? [
            'Mejoré la jerarquía del hero.',
            'Reforcé el botón principal.',
            'Ajusté espaciado y tarjetas.',
            'Actualicé el estilo general.',
          ]
        : [
            'Improved hero hierarchy.',
            'Strengthened the primary button.',
            'Adjusted spacing and cards.',
            'Updated the overall style.',
          ]
    case 'improve_screen_design': {
      const screen = plan.screen ?? 'home'
      const label =
        lang === 'es'
          ? ({ login: 'login', home: 'inicio', checkout: 'pago', admin: 'admin', dashboard: 'panel', booking: 'reservas', pricing: 'precios' }[screen] ?? screen)
          : screen
      return lang === 'es'
        ? [`Pulí el diseño de ${label}.`, 'Mejoré tipografía y espaciado.', 'Actualicé la preview.']
        : [`Polished the ${label} design.`, 'Improved typography and spacing.', 'Updated the preview.']
    }
    case 'add_auth':
      return lang === 'es'
        ? ['Agregué inicio de sesión.', 'Preparé la app para cuentas de usuario.', 'Te indico qué conexiones faltan.']
        : ['Added sign in.', 'Prepared the app for user accounts.', "I'll show what connections are still needed."]
    case 'generate_mvp':
      return lang === 'es'
        ? ['Armé la primera versión de tu producto.', 'Creé las pantallas principales.', 'Configuré el estilo base.']
        : ['Built the first version of your product.', 'Created core screens.', 'Set up the base style.']
    case 'change_background_color':
      return lang === 'es' ? ['Cambié el color de fondo.', 'Actualicé la preview.'] : ['Changed the background color.', 'Updated the preview.']
    case 'change_accent_color':
    case 'change_primary_button_color':
      return lang === 'es' ? ['Actualicé el color principal.', 'Actualicé la preview.'] : ['Updated the primary color.', 'Updated the preview.']
    default:
      return lang === 'es'
        ? ['Apliqué los cambios en tu producto.', 'Actualicé la preview.']
        : ['Applied changes to your product.', 'Updated the preview.']
  }
}

export function technicalChangeLines(changedFiles: string[], lang: 'es' | 'en'): string[] {
  return changedFiles.map((path) => {
    if (path.endsWith('styles.css')) {
      return lang === 'es' ? 'Estilos visuales actualizados' : 'Visual styles updated'
    }
    if (path.includes('appConfig')) {
      return lang === 'es' ? 'Ajustes del producto actualizados' : 'Product settings updated'
    }
    const label = friendlyPartLabel(path, lang)
    return lang === 'es' ? `${label} actualizada` : `${label} updated`
  })
}

export function technicalDetailLines(changedFiles: string[], lang: 'es' | 'en'): string[] {
  return changedFiles.map((path) => {
    const verb = lang === 'es' ? 'actualizado' : 'updated'
    return `${path} ${verb}`
  })
}

export function appliedSummary(plan: BuildPlan, productName: string, lang: 'es' | 'en'): string {
  switch (plan.intent) {
    case 'improve_design':
    case 'improve_screen_design':
    case 'improve_current_page_professionally':
      return lang === 'es'
        ? `Listo. Mejoré toda la landing para que ${productName} se sienta más profesional y menos genérica.`
        : `Done. I improved the landing so ${productName} feels more professional and less generic.`
    case 'add_auth':
      return lang === 'es' ? `Listo. Agregué login a ${productName}.` : `Done. I added sign in to ${productName}.`
    case 'generate_mvp':
      return lang === 'es'
        ? `Listo. Armé la primera versión de ${productName}.`
        : `Done. I built the first version of ${productName}.`
    default:
      return lang === 'es' ? `Listo. Los cambios en ${productName} ya están en la preview.` : `Done. Changes to ${productName} are live in the preview.`
  }
}

export function nextStepHint(plan: BuildPlan, lang: 'es' | 'en'): string {
  if (plan.intent === 'improve_design' || plan.intent === 'improve_screen_design' || plan.intent === 'improve_current_page_professionally') {
    return lang === 'es'
      ? 'Podés seguir refinando el diseño o preguntarme qué falta para lanzar.'
      : 'You can keep refining the design or ask what is blocking launch.'
  }
  if (plan.intent === 'add_auth' || plan.intent === 'add_payments' || plan.intent === 'add_mercado_pago') {
    return lang === 'es'
      ? 'Revisá “Claves y conexiones” si EXIST te pide algo para terminar de configurar.'
      : 'Check “Keys & connections” if EXIST asks for anything to finish setup.'
  }
  return lang === 'es' ? 'Seguí contándome qué querés cambiar.' : 'Keep telling me what you want to change.'
}
