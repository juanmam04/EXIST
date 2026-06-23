import type { BuildContext } from '../buildStudio/types'
import type { BuildPlan, EngineIntent, FileOperation } from './types'
import { resolveCanAutoApply } from '../buildStudio/agentApplyPolicy'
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
  appendProfessionalStyles,
  appendInteractiveBackgroundStyles,
  enhanceCopyForPremium,
  enhanceCopyForProfessionalPage,
  professionalHomePage,
  wrapPageWithInteractiveBackground,
} from '../buildStudio/designImprovements'
import {
  homePageForVariant,
  loginPageForVariant,
  nextDesignVariant,
  normalizeDesignVariant,
  parseDesignVariantFromCommand,
  stampVariantInPage,
  variantStylesCss,
  type DesignVariant,
} from '../buildStudio/designVariants'
import { resolvePreviewTargetScreen, screenToPagePath } from '../../lib/resolvePreviewTargetScreen'
import {
  buildAdminOps,
  buildAuthOps,
  buildBookingOps,
  buildFeatureOps,
  buildPaymentsOps,
  FEATURE_SPECS,
  patchAppRoutes,
} from './buildPlanHelpers'
import { buildPreviewErrorFix } from '../buildStudio/previewErrorFix'
import type { StudioPreviewError } from '../../types/studio'
import { buildDatabaseOps, buildSupabaseAuthOps } from './buildBackendOps'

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
    canAutoApply: resolveCanAutoApply(intent, partial.requiresConfirmation),
    readOnly: partial.readOnly ?? false,
    riskLevel: partial.riskLevel ?? 'low',
    command,
    language,
    accentColor: partial.accentColor,
    backgroundColor: partial.backgroundColor,
    screen: partial.screen,
  }
}

export function createBuildPlan(
  buildId: string,
  intent: EngineIntent,
  command: string,
  ctx: BuildContext,
  language: 'es' | 'en',
  params?: {
    accentColor?: string
    backgroundColor?: string
    screen?: string
    previewRoute?: string
    pageIds?: string[]
    previewError?: StudioPreviewError | null
  },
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
    case 'improve_screen_design': {
      const screen = params?.screen ?? 'home'
      const locale = config.locale
      const variant: DesignVariant = normalizeDesignVariant(config.theme.style ?? 'premium')

      const beforeConfig = configContent || serializeAppConfig(config)
      const afterConfig = updateAppConfigField(beforeConfig, { theme: { ...config.theme, style: variant } })
      ops.push(op('update', 'src/config/appConfig.ts', 'Design variant for screen', afterConfig, beforeConfig))

      const pagePath =
        screen === 'login'
          ? 'src/pages/Login.tsx'
          : screen === 'checkout'
            ? 'src/pages/Checkout.tsx'
            : screen === 'admin'
              ? 'src/pages/Admin.tsx'
              : screen === 'dashboard'
                ? 'src/pages/Dashboard.tsx'
                : screen === 'booking'
                  ? 'src/pages/Booking.tsx'
                  : screen === 'pricing'
                    ? 'src/pages/Pricing.tsx'
                    : 'src/pages/Home.tsx'

      if (screen === 'login' && !readOrEmpty(buildId, pagePath)) {
        ops.push(...buildAuthOps(buildId, config, configContent))
      }

      const beforePage = readOrEmpty(buildId, pagePath)
      const rawPage =
        screen === 'login'
          ? loginPageForVariant(variant, locale)
          : screen === 'home'
            ? homePageForVariant(variant, { ...config, theme: { ...config.theme, style: variant } }, ctx)
            : beforePage
              ? beforePage
              : homePageForVariant(variant, { ...config, theme: { ...config.theme, style: variant } }, ctx)

      const afterPage = stampVariantInPage(rawPage, variant)
      ops.push(op(beforePage ? 'update' : 'create', pagePath, `${variant} ${screen} screen`, afterPage, beforePage || undefined))

      const beforeStyles = readOrEmpty(buildId, 'src/styles.css')
      const afterStyles = variantStylesCss(variant, beforeStyles, config.theme.accentColor)
      if (afterStyles !== beforeStyles) {
        ops.push(op('update', 'src/styles.css', `${variant} screen styles`, afterStyles, beforeStyles))
      }

      const screenLabel = language === 'es'
        ? ({ login: 'login', home: 'inicio', checkout: 'checkout', admin: 'admin', dashboard: 'panel', booking: 'reservas', pricing: 'precios' }[screen] ?? screen)
        : screen

      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? `Diseño de ${screenLabel}` : `${screenLabel} design`,
        summary: language === 'es' ? `Diseño ${variant} en ${screenLabel}` : `${variant} design on ${screenLabel}`,
        canAutoApply: true,
        screen,
      })
    }
    case 'change_design_variant': {
      const screen = resolvePreviewTargetScreen(params?.previewRoute, params?.pageIds, params?.screen)
      const parsed = parseDesignVariantFromCommand(command)
      const variant: DesignVariant =
        parsed === 'next' || parsed === null ? nextDesignVariant(config.theme.style) : parsed

      const beforeConfig = configContent || serializeAppConfig(config)
      const afterConfig = updateAppConfigField(beforeConfig, { theme: { ...config.theme, style: variant } })
      ops.push(op('update', 'src/config/appConfig.ts', `Design variant → ${variant}`, afterConfig, beforeConfig))

      const pageConfig = { ...config, theme: { ...config.theme, style: variant } }
      const targets = new Set<string>(['src/pages/Home.tsx'])
      if (files.fileExists(buildId, 'src/pages/Login.tsx') || screen === 'login') {
        targets.add('src/pages/Login.tsx')
      }
      if (screen !== 'home' && screen !== 'login') {
        targets.add(screenToPagePath(screen))
      }

      for (const pagePath of targets) {
        const beforePage = readOrEmpty(buildId, pagePath)
        if (!beforePage && !pagePath.includes('Home') && !pagePath.includes('Login')) continue

        const rawPage = pagePath.includes('Login')
          ? loginPageForVariant(variant, config.locale)
          : pagePath.includes('Home')
            ? homePageForVariant(variant, pageConfig, ctx)
            : beforePage

        const afterPage = stampVariantInPage(rawPage, variant)
        ops.push(
          op(
            beforePage ? 'update' : 'create',
            pagePath,
            `${variant} layout`,
            afterPage,
            beforePage || undefined,
          ),
        )
      }

      const beforeStyles = readOrEmpty(buildId, 'src/styles.css')
      const afterStyles = variantStylesCss(variant, beforeStyles, config.theme.accentColor)
      if (afterStyles !== beforeStyles) {
        ops.push(op('update', 'src/styles.css', `${variant} theme styles`, afterStyles, beforeStyles))
      }

      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Nuevo estilo visual' : 'New visual style',
        summary:
          language === 'es'
            ? `Apliqué el estilo ${variant} — un diseño distinto al anterior.`
            : `Applied ${variant} style — a visibly different design.`,
        canAutoApply: true,
        screen,
        affectedAreas: ['UI'],
      })
    }
    case 'improve_current_page_professionally': {
      const screen = resolvePreviewTargetScreen(params?.previewRoute, params?.pageIds, params?.screen)
      const pagePath = screenToPagePath(screen)
      const premiumConfig = { ...config, theme: { ...config.theme, style: 'premium' as const } }
      const enhancedCopy = enhanceCopyForProfessionalPage(premiumConfig, ctx)

      const beforeConfig = configContent || serializeAppConfig(config)
      const afterConfig = updateAppConfigField(beforeConfig, {
        theme: { ...config.theme, style: 'premium' },
        copy: enhancedCopy,
      })
      ops.push(
        op(
          'update',
          'src/config/appConfig.ts',
          language === 'es' ? 'Reescribí headline y CTA' : 'Rewrote primary headline',
          afterConfig,
          beforeConfig,
        ),
      )

      const beforePage = readOrEmpty(buildId, pagePath)
      const pageConfig = { ...premiumConfig, copy: enhancedCopy }
      const afterPage =
        screen === 'home' || pagePath.endsWith('Home.tsx')
          ? professionalHomePage(pageConfig, ctx)
          : beforePage
            ? beforePage.includes('premium')
              ? beforePage
              : beforePage.replace('<Layout', '<Layout className="premium"')
            : professionalHomePage(pageConfig, ctx)

      ops.push(
        op(
          beforePage ? 'update' : 'create',
          pagePath,
          language === 'es' ? 'Mejoré hero y secciones del producto' : 'Improved landing hero',
          afterPage,
          beforePage || undefined,
        ),
      )

      const beforeStyles = readOrEmpty(buildId, 'src/styles.css')
      const afterStyles = appendProfessionalStyles(beforeStyles)
      if (afterStyles !== beforeStyles) {
        ops.push(
          op(
            'update',
            'src/styles.css',
            language === 'es' ? 'Mejoré espaciado, cards y jerarquía' : 'Improved spacing and layout',
            afterStyles,
            beforeStyles,
          ),
        )
      }

      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Mejorar página actual' : 'Improve current page',
        summary:
          language === 'es'
            ? 'Entendido. Voy a mejorar la página actual para que se vea más profesional: hero, copy, CTA, cards, espaciado y jerarquía visual.'
            : "Got it. I'll improve the current page to look more professional: hero, copy, CTA, cards, spacing, and visual hierarchy.",
        canAutoApply: true,
        screen,
        affectedAreas: ['UI'],
      })
    }
    case 'add_interactive_background': {
      const screen = resolvePreviewTargetScreen(params?.previewRoute, params?.pageIds, params?.screen)
      const pagePath = screenToPagePath(screen)
      const darkBg = '#06080f'

      const beforeConfig = configContent || serializeAppConfig(config)
      const afterConfig = updateAppConfigField(beforeConfig, {
        theme: {
          ...config.theme,
          style: 'premium',
          mode: 'dark',
          backgroundColor: darkBg,
          interactiveBackground: true,
        },
      })
      ops.push(
        op(
          'update',
          'src/config/appConfig.ts',
          language === 'es' ? 'Activé fondo interactivo premium' : 'Enabled premium interactive background',
          afterConfig,
          beforeConfig,
        ),
      )

      const beforePage = readOrEmpty(buildId, pagePath)
      const afterPage = wrapPageWithInteractiveBackground(beforePage, screen, config)
      ops.push(
        op(
          beforePage ? 'update' : 'create',
          pagePath,
          language === 'es' ? 'Apliqué fondo interactivo en la página' : 'Applied interactive background on page',
          afterPage,
          beforePage || undefined,
        ),
      )

      const beforeStyles = readOrEmpty(buildId, 'src/styles.css')
      const afterStyles = appendInteractiveBackgroundStyles(beforeStyles)
      if (afterStyles !== beforeStyles) {
        ops.push(
          op(
            'update',
            'src/styles.css',
            language === 'es' ? 'Estilos de grid, glow y spotlight' : 'Grid, glow, and spotlight styles',
            afterStyles,
            beforeStyles,
          ),
        )
      }

      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Fondo interactivo' : 'Interactive background',
        summary:
          language === 'es'
            ? 'Listo. Voy a agregar un fondo interactivo premium con grid sutil, glow azul y mejor contraste.'
            : "I'll add a premium interactive background with subtle grid, blue glow, and better contrast.",
        canAutoApply: true,
        screen,
        affectedAreas: ['UI'],
      })
    }
    case 'improve_design': {
      const beforeConfig = configContent || serializeAppConfig(config)
      const enhancedCopy = enhanceCopyForPremium(config, ctx)
      const afterConfig = updateAppConfigField(beforeConfig, {
        theme: { ...config.theme, style: 'premium' },
        copy: enhancedCopy,
      })
      ops.push(op('update', 'src/config/appConfig.ts', 'Premium design + copy', afterConfig, beforeConfig))

      const homePath = 'src/pages/Home.tsx'
      const beforeHome = readOrEmpty(buildId, homePath)
      const pageConfig = { ...config, copy: enhancedCopy, theme: { ...config.theme, style: 'premium' as const } }
      const afterHome = professionalHomePage(pageConfig, ctx)
      ops.push(op(beforeHome ? 'update' : 'create', homePath, 'Premium landing layout', afterHome, beforeHome || undefined))

      const dashPath = 'src/pages/Dashboard.tsx'
      const beforeDash = readOrEmpty(buildId, dashPath)
      if (beforeDash && !beforeDash.includes('card-premium')) {
        const afterDash = beforeDash.replace('className="card"', 'className="card card-premium"')
        ops.push(op('update', dashPath, 'Premium dashboard cards', afterDash, beforeDash))
      }

      const beforeStyles = readOrEmpty(buildId, 'src/styles.css')
      const afterStyles = appendProfessionalStyles(beforeStyles)
      if (afterStyles !== beforeStyles) {
        ops.push(op('update', 'src/styles.css', 'Premium visual styles', afterStyles, beforeStyles))
      }

      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Mejorar diseño' : 'Improve design',
        summary: language === 'es' ? 'Diseño premium aplicado' : 'Premium design applied',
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
        summary: 'Login + Supabase auth + env vars',
        requiresConfirmation: true,
        riskLevel: 'medium',
        affectedAreas: ['UI', 'Auth', 'Environment', 'Data'],
      })
    case 'add_database': {
      const tableMatch = command.match(/tabla\s+(\w+)|table\s+(\w+)/i)
      const tableName = tableMatch?.[1] ?? tableMatch?.[2] ?? 'items'
      ops.push(...buildSupabaseAuthOps(buildId, config, configContent))
      ops.push(...buildDatabaseOps(buildId, tableName, config.appName, language))
      return finalizePlan(intent, command, language, ops, {
        title: language === 'es' ? 'Base de datos' : 'Database',
        summary:
          language === 'es'
            ? 'Supabase + migración SQL + página de datos'
            : 'Supabase + SQL migration + data page',
        requiresConfirmation: true,
        riskLevel: 'medium',
        affectedAreas: ['UI', 'Auth', 'Data', 'Environment'],
      })
    }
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
      const fix = buildPreviewErrorFix(buildId, params?.previewError ?? null, language)
      if (fix.fixed && fix.ops.length > 0) {
        ops.push(...fix.ops)
        return finalizePlan(intent, command, language, ops, {
          title: language === 'es' ? 'Corregir error de preview' : 'Fix preview error',
          summary: fix.summary,
          canAutoApply: true,
          affectedAreas: ['UI'],
        })
      }
      return finalizePlan(intent, command, language, [], {
        readOnly: true,
        title: language === 'es' ? 'Corregir errores' : 'Fix errors',
        summary: fix.summary,
        canAutoApply: false,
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

export function professionalImprovementChanges(
  plan: BuildPlan,
  changedFiles: string[],
): { label: string; area: 'UI'; filePath?: string }[] {
  const lang = plan.language
  const pagePath = changedFiles.find((p) => p.includes('/pages/')) ?? 'src/pages/Home.tsx'
  const labels =
    lang === 'es'
      ? [
          'Mejoré el hero de la landing',
          'Reescribí el headline principal',
          'Actualicé la jerarquía del CTA',
          'Agregué secciones específicas del producto',
          'Mejoré el estilo de las cards',
          'Mejoré espaciado y layout',
          'Eliminé copy genérico de placeholder',
        ]
      : [
          'Improved landing hero',
          'Rewrote primary headline',
          'Updated CTA hierarchy',
          'Added product-specific sections',
          'Improved card styling',
          'Improved spacing and layout',
          'Removed generic placeholder copy',
        ]

  return labels.map((label, i) => ({
    label,
    area: 'UI' as const,
    filePath: i === 0 || i === 3 || i === 4 ? pagePath : i === 1 ? 'src/config/appConfig.ts' : i === 5 ? 'src/styles.css' : pagePath,
  }))
}
