import type { AppConfigModel } from '../../types/projectFiles'
import { parseAppConfig } from '../projectFiles/projectTemplates'
import * as projectFiles from '../projectFiles/projectFileService'

const PAGE_ROUTE_MAP: Record<string, string> = {
  Home: '/',
  Booking: '/book',
  Dashboard: '/dashboard',
  Login: '/login',
  Admin: '/admin',
  Checkout: '/checkout',
  Pricing: '/pricing',
  Reviews: '/reviews',
  Listings: '/listings',
  Products: '/products',
  Orders: '/orders',
  Cart: '/cart',
}

function detectPageComponents(buildId: string): { name: string; importPath: string; route: string }[] {
  const pages = projectFiles
    .listFiles(buildId)
    .filter((f) => f.path.startsWith('src/pages/') && f.path.endsWith('.tsx'))

  const components: { name: string; importPath: string; route: string }[] = []

  for (const file of pages) {
    const match = file.path.match(/src\/pages\/(\w+)\.tsx$/)
    if (!match) continue
    const name = match[1]
    const route = PAGE_ROUTE_MAP[name]
    if (!route) continue
    components.push({
      name,
      importPath: `./pages/${name}`,
      route,
    })
  }

  return components.sort((a, b) => a.route.localeCompare(b.route))
}

export function generateAppTsxContent(_config: AppConfigModel, buildId: string): string {
  const pages = detectPageComponents(buildId)
  const imports = pages.map((p) => `import { ${p.name} } from '${p.importPath}'`).join('\n')
  const routes = pages
    .map((p) => `          <Route path="${p.route}" element={<${p.name} />} />`)
    .join('\n')

  return `import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { appConfig } from './config/appConfig'
${imports}

export default function App() {
  return (
    <BrowserRouter>
      <header className="nav">
        <span className="brand">{appConfig.appName}</span>
        <nav>
          {appConfig.navItems.map((item) => (
            <NavLink key={item.id} to={item.path}>{item.label}</NavLink>
          ))}
        </nav>
      </header>
      <main>
        <Routes>
${routes}
        </Routes>
      </main>
    </BrowserRouter>
  )
}
`
}

export function regenerateAppTsx(buildId: string): string | null {
  const configContent = projectFiles.readFile(buildId, 'src/config/appConfig.ts')?.content
  const config = configContent ? parseAppConfig(configContent) : null
  if (!config) return null

  const pages = detectPageComponents(buildId)
  if (!pages.some((p) => p.name === 'Home')) return null

  return generateAppTsxContent(config, buildId)
}

export function previewRouteToPath(route: string): string {
  switch (route) {
    case 'home':
      return '/'
    case 'login':
      return '/login'
    case 'dashboard':
      return '/dashboard'
    case 'booking':
    case 'book':
      return '/book'
    case 'admin':
      return '/admin'
    case 'checkout':
      return '/checkout'
    case 'pricing':
      return '/pricing'
    case 'reviews':
      return '/reviews'
    case 'listings':
      return '/listings'
    case 'products':
      return '/products'
    case 'orders':
      return '/orders'
    case 'cart':
      return '/cart'
    default:
      return '/'
  }
}
