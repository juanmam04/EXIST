import type { BuildContext } from '../buildStudio/types'
import type { BuildPlan, EngineIntent, FileOperation } from './types'
import {
  adminPage,
  bookingPage,
  checkoutPage,
  defaultAppConfig,
  generateMvpFiles,
  generateScaffold,
  loginPage,
  parseAppConfig,
  pricingPage,
  serializeAppConfig,
  updateAppConfigField,
} from '../projectFiles/projectTemplates'
import * as files from '../projectFiles/projectFileService'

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

export function createBuildPlan(
  buildId: string,
  intent: EngineIntent,
  command: string,
  ctx: BuildContext,
  language: 'es' | 'en',
  params?: { accentColor?: string },
): BuildPlan | null {
  const ops: FileOperation[] = []
  let title = command.slice(0, 60)
  let summary = ''
  let requiresConfirmation = false
  let canAutoApply = false
  let readOnly = false
  let riskLevel: BuildPlan['riskLevel'] = 'low'
  const affectedAreas: BuildPlan['affectedAreas'] = ['UI']

  const configContent = readOrEmpty(buildId, 'src/config/appConfig.ts')
  const config = parseAppConfig(configContent) ?? defaultAppConfig(ctx)
  const locale = config.locale

  switch (intent) {
    case 'generate_mvp': {
      const mvpFiles = generateMvpFiles(ctx)
      const scaffold = files.listFiles(buildId).length === 0 ? generateScaffold(ctx) : []
      for (const f of [...scaffold, ...mvpFiles]) {
        const before = readOrEmpty(buildId, f.path)
        ops.push(op(before ? 'update' : 'create', f.path, before ? `Updated ${f.path}` : `Created ${f.path}`, f.content, before || undefined))
      }
      title = language === 'es' ? 'Generar MVP' : 'Generate MVP'
      summary = language === 'es' ? 'Landing, páginas core y configuración del producto' : 'Landing, core pages, and product config'
      canAutoApply = true
      affectedAreas.push('Data')
      break
    }
    case 'change_primary_button_color':
    case 'change_accent_color': {
      const color = params?.accentColor ?? EXIST_BLUE
      const beforeConfig = configContent || serializeAppConfig(config)
      const afterConfig = updateAppConfigField(beforeConfig, { theme: { ...config.theme, accentColor: color } })
      ops.push(op('update', 'src/config/appConfig.ts', 'Updated accent color', afterConfig, beforeConfig))
      const beforeStyles = readOrEmpty(buildId, 'src/styles.css')
      const afterStyles = beforeStyles.replace(/--accent:\s*[^;]+;/, `--accent: ${color};`)
      if (beforeStyles) {
        ops.push(op('update', 'src/styles.css', 'Updated CSS accent variable', afterStyles, beforeStyles))
      }
      title = language === 'es' ? 'Cambiar color del botón' : 'Change button color'
      summary = `${language === 'es' ? 'Accent' : 'Accent'} → ${color}`
      canAutoApply = true
      break
    }
    case 'improve_design': {
      const beforeConfig = configContent || serializeAppConfig(config)
      const afterConfig = updateAppConfigField(beforeConfig, { theme: { ...config.theme, style: 'premium' } })
      ops.push(op('update', 'src/config/appConfig.ts', 'Premium design style', afterConfig, beforeConfig))
      title = language === 'es' ? 'Mejorar diseño' : 'Improve design'
      summary = language === 'es' ? 'Estilo premium aplicado' : 'Premium style applied'
      canAutoApply = true
      break
    }
    case 'add_auth': {
      const login = loginPage(locale)
      ops.push(op(files.fileExists(buildId, 'src/pages/Login.tsx') ? 'update' : 'create', 'src/pages/Login.tsx', 'Login page', login))
      const beforeConfig = configContent || serializeAppConfig(config)
      const nav = [...config.navItems]
      if (!nav.some((n) => n.id === 'login')) {
        nav.push({ id: 'login', label: locale === 'es' ? 'Ingresar' : 'Login', path: '/login' })
      }
      const afterConfig = updateAppConfigField(beforeConfig, { modules: { ...config.modules, auth: true }, navItems: nav })
      ops.push(op('update', 'src/config/appConfig.ts', 'Enable auth module', afterConfig, beforeConfig))
      ops.push(...patchAppRoutes(buildId, [{ path: '/login', component: 'Login', importPath: './pages/Login' }]))
      title = language === 'es' ? 'Agregar login' : 'Add login'
      summary = 'Login.tsx + auth module + Supabase env'
      requiresConfirmation = true
      riskLevel = 'medium'
      affectedAreas.push('Auth', 'Environment')
      break
    }
    case 'add_mercado_pago':
    case 'add_payments':
    case 'add_stripe': {
      const provider = intent === 'add_mercado_pago' ? 'mercadopago' : 'stripe'
      ops.push(op(files.fileExists(buildId, 'src/pages/Pricing.tsx') ? 'update' : 'create', 'src/pages/Pricing.tsx', 'Pricing page', pricingPage(locale)))
      ops.push(op(files.fileExists(buildId, 'src/pages/Checkout.tsx') ? 'update' : 'create', 'src/pages/Checkout.tsx', 'Checkout page', checkoutPage(provider, locale)))
      const beforeConfig = configContent || serializeAppConfig(config)
      const nav = [...config.navItems]
      if (!nav.some((n) => n.id === 'pricing')) {
        nav.push({ id: 'pricing', label: locale === 'es' ? 'Precios' : 'Pricing', path: '/pricing' })
      }
      const afterConfig = updateAppConfigField(beforeConfig, {
        modules: { ...config.modules, payments: true, paymentsProvider: provider as 'mercadopago' | 'stripe' },
        navItems: nav,
      })
      ops.push(op('update', 'src/config/appConfig.ts', 'Enable payments', afterConfig, beforeConfig))
      ops.push(...patchAppRoutes(buildId, [
        { path: '/pricing', component: 'Pricing', importPath: './pages/Pricing' },
        { path: '/checkout', component: 'Checkout', importPath: './pages/Checkout' },
      ]))
      title = intent === 'add_mercado_pago' ? 'Mercado Pago' : 'Payments'
      summary = 'Pricing + Checkout + payment env vars'
      requiresConfirmation = true
      riskLevel = 'high'
      affectedAreas.push('Payments', 'Environment', 'External')
      break
    }
    case 'add_admin': {
      ops.push(op(files.fileExists(buildId, 'src/pages/Admin.tsx') ? 'update' : 'create', 'src/pages/Admin.tsx', 'Admin page', adminPage()))
      const beforeConfig = configContent || serializeAppConfig(config)
      const nav = [...config.navItems]
      if (!nav.some((n) => n.id === 'admin')) {
        nav.push({ id: 'admin', label: 'Admin', path: '/admin' })
      }
      const afterConfig = updateAppConfigField(beforeConfig, { modules: { ...config.modules, admin: true }, navItems: nav })
      ops.push(op('update', 'src/config/appConfig.ts', 'Enable admin', afterConfig, beforeConfig))
      ops.push(...patchAppRoutes(buildId, [{ path: '/admin', component: 'Admin', importPath: './pages/Admin' }]))
      title = 'Admin'
      summary = 'Admin.tsx + admin module'
      requiresConfirmation = true
      riskLevel = 'medium'
      affectedAreas.push('Admin')
      break
    }
    case 'add_booking': {
      ops.push(op(files.fileExists(buildId, 'src/pages/Booking.tsx') ? 'update' : 'create', 'src/pages/Booking.tsx', 'Booking page', bookingPage(locale)))
      const beforeConfig = configContent || serializeAppConfig(config)
      const afterConfig = updateAppConfigField(beforeConfig, { modules: { ...config.modules, booking: true } })
      ops.push(op('update', 'src/config/appConfig.ts', 'Enable booking', afterConfig, beforeConfig))
      ops.push(...patchAppRoutes(buildId, [{ path: '/book', component: 'Booking', importPath: './pages/Booking' }]))
      title = language === 'es' ? 'Reservas' : 'Booking'
      summary = 'Booking page'
      requiresConfirmation = true
      break
    }
    case 'blocking_launch':
    case 'prepare_launch':
      readOnly = intent === 'blocking_launch'
      canAutoApply = intent === 'blocking_launch'
      title = language === 'es' ? 'Estado de lanzamiento' : 'Launch status'
      summary = language === 'es' ? 'Sin cambios de archivos' : 'No file changes'
      break
    case 'fix_error': {
      title = language === 'es' ? 'Corregir errores' : 'Fix errors'
      summary = language === 'es' ? 'Validación del proyecto' : 'Project validation'
      canAutoApply = true
      break
    }
    default:
      return null
  }

  if (!ops.length && !readOnly && intent !== 'fix_error') return null

  return {
    id: uid(),
    intent,
    title,
    summary,
    affectedAreas,
    fileOperations: ops,
    requiresConfirmation,
    canAutoApply,
    readOnly,
    riskLevel,
    command,
    language,
    accentColor: params?.accentColor,
  }
}

function patchAppRoutes(
  buildId: string,
  routes: { path: string; component: string; importPath: string }[],
): FileOperation[] {
  const appPath = 'src/App.tsx'
  let content = readOrEmpty(buildId, appPath)
  if (!content) return []

  const ops: FileOperation[] = []
  const before = content

  for (const route of routes) {
    if (!content.includes(`import { ${route.component} }`)) {
      content = content.replace(
        /import \{ Home \}/,
        `import { Home }\nimport { ${route.component} } from '${route.importPath}'`,
      )
    }
    const routeLine = `<Route path="${route.path}" element={<${route.component} />} />`
    if (!content.includes(routeLine)) {
      content = content.replace('{/* EXIST routes */}', `${routeLine}\n          {/* EXIST routes */}`)
    }
    const navPath = route.path
    if (!content.includes(`to="${navPath}"`) && content.includes('appConfig.navItems')) {
      /* nav handled via appConfig */
    }
  }

  if (content !== before) {
    ops.push(op('update', appPath, 'Updated routes', content, before))
  }
  return ops
}