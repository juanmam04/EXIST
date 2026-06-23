import type { AppConfigModel } from '../../types/projectFiles'
import { premiumLoginPage } from '../projectFiles/projectTemplates'
import * as files from '../projectFiles/projectFileService'
import { patchAppRoutes } from './buildPlanHelpers'
import { serializeAppConfig, updateAppConfigField } from '../projectFiles/projectTemplates'
import {
  authContextTsx,
  databaseHelperTs,
  studioMigrationSql,
  supabaseClientTs,
} from '../projectFiles/supabaseScaffold'
import type { FileOperation } from './types'

function op(
  type: FileOperation['type'],
  path: string,
  description: string,
  afterContent: string,
  beforeContent?: string,
): FileOperation {
  return { type, path, description, afterContent, beforeContent }
}

export function buildSupabaseAuthOps(
  buildId: string,
  config: AppConfigModel,
  configContent: string,
): FileOperation[] {
  const locale = config.locale
  const ops: FileOperation[] = []

  const loginContent = premiumLoginPage(locale)

  ops.push(
    op(
      files.fileExists(buildId, 'src/pages/Login.tsx') ? 'update' : 'create',
      'src/pages/Login.tsx',
      'Login with Supabase auth',
      loginContent,
    ),
  )

  ops.push(
    op(
      files.fileExists(buildId, 'src/lib/supabaseClient.ts') ? 'update' : 'create',
      'src/lib/supabaseClient.ts',
      'Supabase client',
      supabaseClientTs(),
    ),
  )

  ops.push(
    op(
      files.fileExists(buildId, 'src/context/AuthContext.tsx') ? 'update' : 'create',
      'src/context/AuthContext.tsx',
      'Auth context',
      authContextTsx(locale),
    ),
  )

  const mainPath = 'src/main.tsx'
  const mainBefore = files.readFile(buildId, mainPath)?.content ?? ''
  if (mainBefore && !mainBefore.includes('AuthProvider')) {
    let mainAfter = mainBefore
    if (!mainAfter.includes("from './context/AuthContext'")) {
      mainAfter = `import { AuthProvider } from './context/AuthContext'\n${mainAfter}`
    }
    mainAfter = mainAfter.replace(
      /<App\s*\/>/,
      '<AuthProvider><App /></AuthProvider>',
    )
    ops.push(op('update', mainPath, 'Wrap App with AuthProvider', mainAfter, mainBefore))
  }

  const nav = [...config.navItems]
  if (!nav.some((n) => n.id === 'login')) {
    nav.push({ id: 'login', label: locale === 'es' ? 'Ingresar' : 'Login', path: '/login' })
  }

  const afterConfig = updateAppConfigField(configContent || serializeAppConfig(config), {
    modules: { ...config.modules, auth: true, database: true },
    navItems: nav,
  })
  ops.push(op('update', 'src/config/appConfig.ts', 'Enable auth + database', afterConfig, configContent))
  ops.push(...patchAppRoutes(buildId, [{ path: '/login', component: 'Login', importPath: './pages/Login' }]))

  return ops
}

export function buildDatabaseOps(
  buildId: string,
  tableName: string,
  pageTitle: string,
  locale: 'es' | 'en',
): FileOperation[] {
  const ops: FileOperation[] = []
  const safe = tableName.replace(/[^a-z0-9_]/gi, '_').toLowerCase() || 'items'
  const migrationPath = `supabase/migrations/001_${safe}.sql`

  ops.push(
    op(
      files.fileExists(buildId, migrationPath) ? 'update' : 'create',
      migrationPath,
      `SQL migration for ${safe}`,
      studioMigrationSql(safe),
    ),
  )

  ops.push(
    op(
      files.fileExists(buildId, 'src/lib/database.ts') ? 'update' : 'create',
      'src/lib/database.ts',
      'Database helpers',
      databaseHelperTs(safe),
    ),
  )

  const listPage = `import { useEffect, useState } from 'react'
import { Layout } from '../components/Layout'
import { list${safe.charAt(0).toUpperCase() + safe.slice(1)} } from '../lib/database'

export function DataPage() {
  const [rows, setRows] = useState<{ id: string; title: string }[]>([])
  useEffect(() => {
    void list${safe.charAt(0).toUpperCase() + safe.slice(1)}().then(setRows).catch(console.error)
  }, [])
  return (
    <Layout>
      <div className="page-content">
        <h1 className="page-title">${pageTitle}</h1>
        <ul className="card-premium">
          {rows.map((r) => (
            <li key={r.id}>{r.title}</li>
          ))}
        </ul>
      </div>
    </Layout>
  )
}
`

  const pagePath = 'src/pages/DataPage.tsx'
  ops.push(
    op(
      files.fileExists(buildId, pagePath) ? 'update' : 'create',
      pagePath,
      locale === 'es' ? 'Página de datos' : 'Data page',
      listPage,
    ),
  )

  ops.push(
    ...patchAppRoutes(buildId, [{ path: '/data', component: 'DataPage', importPath: './pages/DataPage' }]),
  )

  return ops
}
