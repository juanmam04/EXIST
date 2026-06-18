import type { AppConfigModel } from '../../types/projectFiles'
import type { ChangeArea } from '../../types/studio'
import type { EngineIntent, FileOperation } from './types'
import {
  adminPage,
  bookingPage,
  checkoutPage,
  dashboardPage,
  listingsPage,
  loginPage,
  ordersPage,
  pricingPage,
  productsPage,
  providersPage,
  reviewsPage,
  serializeAppConfig,
  updateAppConfigField,
} from '../projectFiles/projectTemplates'
import * as files from '../projectFiles/projectFileService'

export interface FeatureSpec {
  titleEs: string
  titleEn: string
  summaryEs: string
  summaryEn: string
  component?: string
  pagePath?: string
  route?: string
  navId?: string
  navLabelEs?: string
  navLabelEn?: string
  pageContent?: (locale: 'es' | 'en') => string
  modules?: Partial<AppConfigModel['modules']>
  requiresConfirmation?: boolean
  canAutoApply?: boolean
  areas?: ChangeArea[]
  extraRoutes?: { path: string; component: string; importPath: string; content: (locale: 'es' | 'en') => string; pagePath: string }[]
}

export const FEATURE_SPECS: Partial<Record<EngineIntent, FeatureSpec>> = {
  add_dashboard: {
    titleEs: 'Dashboard',
    titleEn: 'Dashboard',
    summaryEs: 'Panel con métricas y resumen',
    summaryEn: 'Dashboard with metrics',
    component: 'Dashboard',
    pagePath: 'src/pages/Dashboard.tsx',
    route: '/dashboard',
    navId: 'dashboard',
    navLabelEs: 'Dashboard',
    navLabelEn: 'Dashboard',
    pageContent: dashboardPage,
    canAutoApply: true,
  },
  add_listings: {
    titleEs: 'Listados',
    titleEn: 'Listings',
    summaryEs: 'Página de listados',
    summaryEn: 'Listings page',
    component: 'Listings',
    pagePath: 'src/pages/Listings.tsx',
    route: '/listings',
    navId: 'listings',
    navLabelEs: 'Listados',
    navLabelEn: 'Listings',
    pageContent: listingsPage,
    modules: { search: true },
    canAutoApply: true,
  },
  add_provider_profiles: {
    titleEs: 'Proveedores',
    titleEn: 'Providers',
    summaryEs: 'Perfiles de proveedores',
    summaryEn: 'Provider profiles',
    component: 'Providers',
    pagePath: 'src/pages/Providers.tsx',
    route: '/providers',
    navId: 'providers',
    navLabelEs: 'Proveedores',
    navLabelEn: 'Providers',
    pageContent: providersPage,
    canAutoApply: true,
  },
  add_search: {
    titleEs: 'Búsqueda',
    titleEn: 'Search',
    summaryEs: 'Módulo de búsqueda habilitado',
    summaryEn: 'Search module enabled',
    modules: { search: true },
    canAutoApply: true,
    areas: ['UI', 'Data'],
  },
  add_reviews: {
    titleEs: 'Reseñas',
    titleEn: 'Reviews',
    summaryEs: 'Página de reseñas',
    summaryEn: 'Reviews page',
    component: 'Reviews',
    pagePath: 'src/pages/Reviews.tsx',
    route: '/reviews',
    navId: 'reviews',
    navLabelEs: 'Reseñas',
    navLabelEn: 'Reviews',
    pageContent: reviewsPage,
    modules: { reviews: true },
    canAutoApply: true,
  },
  add_favorites: {
    titleEs: 'Favoritos',
    titleEn: 'Favorites',
    summaryEs: 'Marcadores guardados en la app',
    summaryEn: 'Saved favorites in the app',
    modules: { reviews: true },
    canAutoApply: true,
  },
  add_product_catalog: {
    titleEs: 'Catálogo',
    titleEn: 'Catalog',
    summaryEs: 'Catálogo de productos',
    summaryEn: 'Product catalog',
    component: 'Products',
    pagePath: 'src/pages/Products.tsx',
    route: '/products',
    navId: 'products',
    navLabelEs: 'Productos',
    navLabelEn: 'Products',
    pageContent: productsPage,
    canAutoApply: true,
  },
  add_cart: {
    titleEs: 'Carrito',
    titleEn: 'Cart',
    summaryEs: 'Carrito de compras habilitado',
    summaryEn: 'Shopping cart enabled',
    modules: { cart: true },
    canAutoApply: true,
  },
  add_checkout: {
    titleEs: 'Checkout',
    titleEn: 'Checkout',
    summaryEs: 'Página de checkout',
    summaryEn: 'Checkout page',
    component: 'Checkout',
    pagePath: 'src/pages/Checkout.tsx',
    route: '/checkout',
    navId: 'checkout',
    navLabelEs: 'Checkout',
    navLabelEn: 'Checkout',
    pageContent: (locale) => checkoutPage('stripe', locale),
    modules: { payments: true, paymentsProvider: 'stripe' },
    requiresConfirmation: true,
    areas: ['Payments', 'UI'],
  },
  add_orders: {
    titleEs: 'Pedidos',
    titleEn: 'Orders',
    summaryEs: 'Página de pedidos',
    summaryEn: 'Orders page',
    component: 'Orders',
    pagePath: 'src/pages/Orders.tsx',
    route: '/orders',
    navId: 'orders',
    navLabelEs: 'Pedidos',
    navLabelEn: 'Orders',
    pageContent: ordersPage,
    canAutoApply: true,
  },
  add_inventory: {
    titleEs: 'Inventario',
    titleEn: 'Inventory',
    summaryEs: 'Control de inventario en configuración',
    summaryEn: 'Inventory tracking in config',
    modules: { cart: true },
    canAutoApply: true,
    areas: ['Data', 'UI'],
  },
  add_pricing: {
    titleEs: 'Precios',
    titleEn: 'Pricing',
    summaryEs: 'Página de precios',
    summaryEn: 'Pricing page',
    component: 'Pricing',
    pagePath: 'src/pages/Pricing.tsx',
    route: '/pricing',
    navId: 'pricing',
    navLabelEs: 'Precios',
    navLabelEn: 'Pricing',
    pageContent: pricingPage,
    modules: { payments: true },
    canAutoApply: true,
  },
  add_database: {
    titleEs: 'Base de datos',
    titleEn: 'Database',
    summaryEs: 'Módulo de base de datos + variables Supabase',
    summaryEn: 'Database module + Supabase env vars',
    modules: { database: true },
    requiresConfirmation: true,
    areas: ['Data', 'Environment'],
  },
  prepare_launch: {
    titleEs: 'Preparar lanzamiento',
    titleEn: 'Prepare launch',
    summaryEs: 'Checklist de lanzamiento actualizado',
    summaryEn: 'Launch checklist updated',
    modules: { deploy: true, analytics: true },
    canAutoApply: true,
    areas: ['Launch', 'External'],
  },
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

export function patchAppRoutes(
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
      if (content.includes('{/* EXIST routes */}')) {
        content = content.replace('{/* EXIST routes */}', `${routeLine}\n            {/* EXIST routes */}`)
      } else {
        content = content.replace(/(\s*)<\/Routes>/, `$1            ${routeLine}\n$1          </Routes>`)
      }
    }
  }

  if (content !== before) {
    ops.push(op('update', appPath, 'Updated routes', content, before))
  }
  return ops
}

export function buildFeatureOps(
  buildId: string,
  spec: FeatureSpec,
  config: AppConfigModel,
  configContent: string,
): FileOperation[] {
  const ops: FileOperation[] = []
  const locale = config.locale
  let beforeConfig = configContent || serializeAppConfig(config)

  if (spec.pagePath && spec.pageContent && spec.component && spec.route && spec.navId) {
    const page = spec.pageContent(locale)
    ops.push(
      op(
        files.fileExists(buildId, spec.pagePath) ? 'update' : 'create',
        spec.pagePath,
        spec.titleEs,
        page,
        readOrEmpty(buildId, spec.pagePath) || undefined,
      ),
    )
    const nav = [...config.navItems]
    if (!nav.some((n) => n.id === spec.navId)) {
      nav.push({
        id: spec.navId,
        label: locale === 'es' ? (spec.navLabelEs ?? spec.titleEs) : (spec.navLabelEn ?? spec.titleEn),
        path: spec.route,
      })
    }
    const afterConfig = updateAppConfigField(beforeConfig, {
      modules: spec.modules ? { ...config.modules, ...spec.modules } : config.modules,
      navItems: nav,
    })
    ops.push(op('update', 'src/config/appConfig.ts', 'Updated app config', afterConfig, beforeConfig))
    beforeConfig = afterConfig
    ops.push(
      ...patchAppRoutes(buildId, [
        { path: spec.route, component: spec.component, importPath: `./pages/${spec.component}` },
      ]),
    )
  } else if (spec.modules) {
    const afterConfig = updateAppConfigField(beforeConfig, { modules: { ...config.modules, ...spec.modules } })
    ops.push(op('update', 'src/config/appConfig.ts', 'Updated modules', afterConfig, beforeConfig))
  }

  if (spec.extraRoutes) {
    for (const r of spec.extraRoutes) {
      ops.push(
        op(
          files.fileExists(buildId, r.pagePath) ? 'update' : 'create',
          r.pagePath,
          r.component,
          r.content(locale),
        ),
      )
      ops.push(...patchAppRoutes(buildId, [{ path: r.path, component: r.component, importPath: r.importPath }]))
    }
  }

  return ops
}

export function buildAuthOps(buildId: string, config: AppConfigModel, configContent: string): FileOperation[] {
  const locale = config.locale
  const ops: FileOperation[] = []
  ops.push(
    op(
      files.fileExists(buildId, 'src/pages/Login.tsx') ? 'update' : 'create',
      'src/pages/Login.tsx',
      'Login page',
      loginPage(locale),
    ),
  )
  const nav = [...config.navItems]
  if (!nav.some((n) => n.id === 'login')) {
    nav.push({ id: 'login', label: locale === 'es' ? 'Ingresar' : 'Login', path: '/login' })
  }
  const afterConfig = updateAppConfigField(configContent || serializeAppConfig(config), {
    modules: { ...config.modules, auth: true },
    navItems: nav,
  })
  ops.push(op('update', 'src/config/appConfig.ts', 'Enable auth', afterConfig, configContent))
  ops.push(...patchAppRoutes(buildId, [{ path: '/login', component: 'Login', importPath: './pages/Login' }]))
  return ops
}

export function buildAdminOps(buildId: string, config: AppConfigModel, configContent: string): FileOperation[] {
  const ops: FileOperation[] = []
  ops.push(
    op(
      files.fileExists(buildId, 'src/pages/Admin.tsx') ? 'update' : 'create',
      'src/pages/Admin.tsx',
      'Admin page',
      adminPage(),
    ),
  )
  const nav = [...config.navItems]
  if (!nav.some((n) => n.id === 'admin')) {
    nav.push({ id: 'admin', label: 'Admin', path: '/admin' })
  }
  const afterConfig = updateAppConfigField(configContent || serializeAppConfig(config), {
    modules: { ...config.modules, admin: true },
    navItems: nav,
  })
  ops.push(op('update', 'src/config/appConfig.ts', 'Enable admin', afterConfig, configContent))
  ops.push(...patchAppRoutes(buildId, [{ path: '/admin', component: 'Admin', importPath: './pages/Admin' }]))
  return ops
}

export function buildBookingOps(buildId: string, config: AppConfigModel, configContent: string): FileOperation[] {
  const locale = config.locale
  const ops: FileOperation[] = []
  ops.push(
    op(
      files.fileExists(buildId, 'src/pages/Booking.tsx') ? 'update' : 'create',
      'src/pages/Booking.tsx',
      'Booking page',
      bookingPage(locale),
    ),
  )
  const afterConfig = updateAppConfigField(configContent || serializeAppConfig(config), {
    modules: { ...config.modules, booking: true },
  })
  ops.push(op('update', 'src/config/appConfig.ts', 'Enable booking', afterConfig, configContent))
  ops.push(...patchAppRoutes(buildId, [{ path: '/book', component: 'Booking', importPath: './pages/Booking' }]))
  return ops
}

export function buildPaymentsOps(
  buildId: string,
  config: AppConfigModel,
  configContent: string,
  provider: 'mercadopago' | 'stripe',
): FileOperation[] {
  const locale = config.locale
  const ops: FileOperation[] = []
  ops.push(
    op(
      files.fileExists(buildId, 'src/pages/Pricing.tsx') ? 'update' : 'create',
      'src/pages/Pricing.tsx',
      'Pricing page',
      pricingPage(locale),
    ),
  )
  ops.push(
    op(
      files.fileExists(buildId, 'src/pages/Checkout.tsx') ? 'update' : 'create',
      'src/pages/Checkout.tsx',
      'Checkout page',
      checkoutPage(provider, locale),
    ),
  )
  const nav = [...config.navItems]
  if (!nav.some((n) => n.id === 'pricing')) {
    nav.push({ id: 'pricing', label: locale === 'es' ? 'Precios' : 'Pricing', path: '/pricing' })
  }
  const afterConfig = updateAppConfigField(configContent || serializeAppConfig(config), {
    modules: { ...config.modules, payments: true, paymentsProvider: provider },
    navItems: nav,
  })
  ops.push(op('update', 'src/config/appConfig.ts', 'Enable payments', afterConfig, configContent))
  ops.push(
    ...patchAppRoutes(buildId, [
      { path: '/pricing', component: 'Pricing', importPath: './pages/Pricing' },
      { path: '/checkout', component: 'Checkout', importPath: './pages/Checkout' },
    ]),
  )
  return ops
}
