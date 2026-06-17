import type { BuildContext } from '../buildStudio/types'
import type { BuildPlan, EngineIntent, FileOperation } from './types'
import {
  defaultAppConfig,
  generateMvpFiles,
  generatePhaseTwoFiles,
  generateScaffold,
  parseAppConfig,
  serializeAppConfig,
  updateAppConfigField,
} from '../projectFiles/projectTemplates'
import * as files from '../projectFiles/projectFileService'
import {
  buildAdminOps,
  buildAuthOps,
  buildBookingOps,
  buildFeatureOps,
  buildPaymentsOps,
  FEATURE_SPECS,
  patchAppRoutes,
} from './buildPlanHelpers'

const EXIST_BLUE = '#0A84FF'

function uid(): string {
  return crypto.randomUUID()
}

function op(
  type: FileOperation['type'],
  path: string,
  description: string,
  afterContent: string,
  beforeContent?: string,
): FileOperation {
  return { type, path, description, afterContent, beforeContent }
}

function readOrEmpty(buildId: string, path: string): string {
  return files.readFile(buildId, path)?.content ?? ''
}

function finalizePlan(
  intent: EngineIntent,
  command: string,
  language: 'es' | 'en',
  ops: FileOperation[],
  partial: Partial<BuildPlan>,
): BuildPlan | null {
  if (!ops.length && !partial.readOnly) return null
  return {
    id: uid(),
    intent,
    title: partial.title ?? command.slice(0, 60),
    summary: partial.summary ?? '',
    affectedAreas: partial.affectedAreas ?? ['UI'],
    fileOperations: ops,
    requiresConfirmation: partial.requiresConfirmation ?? false,
    canAutoApply: partial.canAutoApply ?? false,
    readOnly: partial.readOnly ?? false,
    riskLevel: partial.riskLevel ?? 'low',
    command,
    language,
    accentColor: partial.accentColor,
    backgroundColor: partial.backgroundColor,
  }
}

export function createBuildPlan(
  buildId: string,
  intent: EngineIntent,
  command: string,
  ctx: BuildContext,
  language: 'es' | 'en',
  params?: { accentColor?: string; backgroundColor?: string },
): BuildPlan | null {
  const configContent = readOrEmpty(buildId, 'src/config/appConfig.ts')
  const config = parseAppConfig(configContent) ?? defaultAppConfig(ctx)
  const ops: FileOperation[] = []

  switch (intent) {
    case 'generate_mvp': {
      const mvpFiles = generateMvpFiles(ctx)
      const scaffold = files.listFiles(buildId).length === 0 ? generateScaffold(ctx) : []
      for (const f of [...scaffold, ...mvpFiles]) {
        const before = readOrEmpty(buildId, f.path)
        ops.push(op(before ? 'update' : 'create', f.path, before ? `Updated ${f.path}` : `Created ${f.path}`, f.content, before || undefined))
      }
      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Generar MVP' : 'Generate MVP',
        summary: language === 'es' ? 'Landing, páginas core y configuración del producto' : 'Landing, core pages, and product config',
        canAutoApply: true,
        affectedAreas: ['UI', 'Data'],
      })
    }
    case 'generate_phase_two': {
      const phaseFiles = generatePhaseTwoFiles(ctx, config)
      for (const f of phaseFiles) {
        const before = readOrEmpty(buildId, f.path)
        ops.push(op(before ? 'update' : 'create', f.path, before ? `Updated ${f.path}` : `Created ${f.path}`, f.content, before || undefined))
      }
      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Fase 2' : 'Phase 2',
        summary: language === 'es' ? 'Admin, reseñas, búsqueda y páginas avanzadas' : 'Admin, reviews, search, and advanced pages',
        canAutoApply: true,
        affectedAreas: ['UI', 'Data', 'Admin'],
      })
    }
    case 'change_primary_button_color':
    case 'change_accent_color': {
      const color = params?.accentColor ?? EXIST_BLUE
      const beforeConfig = configContent || serializeAppConfig(config)
      const afterConfig = updateAppConfigField(beforeConfig, { theme: { ...config.theme, accentColor: color } })
      ops.push(op('update', 'src/config/appConfig.ts', 'Updated accent color', afterConfig, beforeConfig))
      const beforeStyles = readOrEmpty(buildId, 'src/styles.css')
      const afterStyles = beforeStyles.replace(/--accent:\s*[^;]+;/, `--accent: ${color};`)
      if (beforeStyles) ops.push(op('update', 'src/styles.css', 'Updated CSS accent variable', afterStyles, beforeStyles))
      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Cambiar color del botón' : 'Change button color',
        summary: `Accent → ${color}`,
        canAutoApply: true,
        accentColor: color,
      })
    }
    case 'change_background_color': {
      const color = params?.backgroundColor ?? '#0a0a0a'
      const beforeConfig = configContent || serializeAppConfig(config)
      const afterConfig = updateAppConfigField(beforeConfig, { theme: { ...config.theme, backgroundColor: color } })
      ops.push(op('update', 'src/config/appConfig.ts', 'Updated background color', afterConfig, beforeConfig))
      const beforeStyles = readOrEmpty(buildId, 'src/styles.css')
      const afterStyles = beforeStyles.replace(/--bg:\s*[^;]+;/, `--bg: ${color};`)
      if (beforeStyles) ops.push(op('update', 'src/styles.css', 'Updated CSS background variable', afterStyles, beforeStyles))
      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Cambiar color de fondo' : 'Change background color',
        summary: language === 'es' ? `Fondo → ${color}` : `Background → ${color}`,
        canAutoApply: true,
        backgroundColor: color,
      })
    }
    case 'improve_design': {
      const beforeConfig = configContent || serializeAppConfig(config)
      const afterConfig = updateAppConfigField(beforeConfig, { theme: { ...config.theme, style: 'premium' } })
      ops.push(op('update', 'src/config/appConfig.ts', 'Premium design style', afterConfig, beforeConfig))
      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Mejorar diseño' : 'Improve design',
        summary: language === 'es' ? 'Estilo premium aplicado' : 'Premium style applied',
        canAutoApply: true,
      })
    }
    case 'change_copy': {
      const beforeConfig = configContent || serializeAppConfig(config)
      const afterConfig = updateAppConfigField(beforeConfig, {
        copy: {
          ...config.copy,
          headline: language === 'es' ? `${config.appName} — listo para crecer` : `${config.appName} — ready to grow`,
        },
      })
      ops.push(op('update', 'src/config/appConfig.ts', 'Updated copy', afterConfig, beforeConfig))
      const homeBefore = readOrEmpty(buildId, 'src/pages/Home.tsx')
      if (homeBefore) {
        const homeAfter = homeBefore.replace(config.copy.headline, config.copy.headline + (language === 'es' ? ' ✦' : ' ✦'))
        ops.push(op('update', 'src/pages/Home.tsx', 'Updated homepage copy', homeAfter, homeBefore))
      }
      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Cambiar copy' : 'Change copy',
        summary: language === 'es' ? 'Textos actualizados' : 'Copy updated',
        canAutoApply: true,
      })
    }
    case 'add_auth':
      ops.push(...buildAuthOps(buildId, config, configContent))
      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Agregar login' : 'Add login',
        summary: 'Login.tsx + auth module + Supabase env',
        requiresConfirmation: true,
        riskLevel: 'medium',
        affectedAreas: ['UI', 'Auth', 'Environment'],
      })
    case 'add_mercado_pago':
      ops.push(...buildPaymentsOps(buildId, config, configContent, 'mercadopago'))
      return finalizePlan(intent, command, language, ops, {
        title: 'Mercado Pago',
        summary: 'Pricing + Checkout + payment env vars',
        requiresConfirmation: true,
        riskLevel: 'high',
        affectedAreas: ['UI', 'Payments', 'Environment', 'External'],
      })
    case 'add_payments':
    case 'add_stripe':
      ops.push(...buildPaymentsOps(buildId, config, configContent, intent === 'add_stripe' ? 'stripe' : 'stripe'))
      return finalizePlan(intent, command, language, ops, {
        title: 'Payments',
        summary: 'Pricing + Checkout + payment env vars',
        requiresConfirmation: true,
        riskLevel: 'high',
        affectedAreas: ['UI', 'Payments', 'Environment', 'External'],
      })
    case 'add_admin':
      ops.push(...buildAdminOps(buildId, config, configContent))
      return finalizePlan(intent, command, language, ops, {
        title: 'Admin',
        summary: 'Admin.tsx + admin module',
        requiresConfirmation: true,
        riskLevel: 'medium',
        affectedAreas: ['UI', 'Admin'],
      })
    case 'add_booking':
      ops.push(...buildBookingOps(buildId, config, configContent))
      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Reservas' : 'Booking',
        summary: 'Booking page',
        canAutoApply: true,
      })
    case 'fix_error': {
      const beforeConfig = configContent || serializeAppConfig(config)
      const afterConfig = updateAppConfigField(beforeConfig, { theme: { ...config.theme, style: config.theme.style === 'premium' ? 'premium' : 'default' } })
      ops.push(op('update', 'src/config/appConfig.ts', 'Validated project config', afterConfig, beforeConfig))
      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Corregir errores' : 'Fix errors',
        summary: language === 'es' ? 'Proyecto validado' : 'Project validated',
        canAutoApply: true,
      })
    }
    case 'blocking_launch':
      return finalizePlan(intent, command, language, [], {
        readOnly: true,
        title: language === 'es' ? 'Estado de lanzamiento' : 'Launch status',
        summary: language === 'es' ? 'Sin cambios de archivos' : 'No file changes',
      })
    case 'prepare_launch': {
      const spec = FEATURE_SPECS.prepare_launch!
      ops.push(...buildFeatureOps(buildId, spec, config, configContent))
      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? spec.titleEs : spec.titleEn,
        summary: language === 'es' ? spec.summaryEs : spec.summaryEn,
        canAutoApply: true,
        affectedAreas: spec.areas ?? ['Launch', 'External'],
      })
    }
    default: {
      const spec = FEATURE_SPECS[intent]
      if (!spec) return null
      ops.push(...buildFeatureOps(buildId, spec, config, configContent))
      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? spec.titleEs : spec.titleEn,
        summary: language === 'es' ? spec.summaryEs : spec.summaryEn,
        requiresConfirmation: spec.requiresConfirmation,
        canAutoApply: spec.canAutoApply ?? !spec.requiresConfirmation,
        affectedAreas: spec.areas ?? ['UI'],
        riskLevel: spec.requiresConfirmation ? 'medium' : 'low',
      })
    }
  }
}

export { patchAppRoutes }
