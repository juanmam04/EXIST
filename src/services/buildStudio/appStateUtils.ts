import type { GeneratedApp, StudioPage } from '../../types/studio'

export function cloneApp(app: GeneratedApp): GeneratedApp {
  return {
    ...app,
    theme: { ...app.theme },
    copy: { ...app.copy },
    pages: app.pages.map((p) => ({ ...p, sections: [...p.sections] })),
    modules: {
      auth: { ...app.modules.auth },
      payments: { ...app.modules.payments },
      admin: { ...app.modules.admin },
      reviews: { ...app.modules.reviews },
      search: { ...app.modules.search },
      cart: { ...app.modules.cart },
      inventory: { ...app.modules.inventory },
      database: { ...app.modules.database },
      deploy: { ...app.modules.deploy },
      github: { ...app.modules.github },
      analytics: { ...app.modules.analytics },
      email: { ...app.modules.email },
    },
    dataModel: [...app.dataModel],
    errors: [...app.errors],
  }
}

export function appStateEquals(a: GeneratedApp, b: GeneratedApp): boolean {
  return JSON.stringify(stableApp(a)) === JSON.stringify(stableApp(b))
}

function stableApp(app: GeneratedApp): unknown {
  return {
    productType: app.productType,
    theme: app.theme,
    copy: app.copy,
    pages: [...app.pages].sort((x, y) => x.id.localeCompare(y.id)),
    modules: app.modules,
    dataModel: [...app.dataModel].sort(),
    errors: [...app.errors].sort(),
  }
}

export function hasPage(app: GeneratedApp, id: string): boolean {
  return app.pages.some((p) => p.id === id)
}

export function addPage(app: GeneratedApp, page: StudioPage): GeneratedApp {
  if (hasPage(app, page.id)) return app
  return { ...app, pages: [...app.pages, page] }
}

export function updateHomePage(
  app: GeneratedApp,
  patch: Partial<Pick<StudioPage, 'title' | 'sections'>>,
): GeneratedApp {
  return {
    ...app,
    pages: app.pages.map((p) => (p.id === 'home' ? { ...p, ...patch, sections: patch.sections ?? p.sections } : p)),
  }
}

export function enableModule<K extends keyof GeneratedApp['modules']>(
  app: GeneratedApp,
  key: K,
  patch: Partial<GeneratedApp['modules'][K]>,
): GeneratedApp {
  return {
    ...app,
    modules: {
      ...app.modules,
      [key]: { ...app.modules[key], enabled: true, ...patch },
    },
  }
}

export function pushDataModel(app: GeneratedApp, table: string): GeneratedApp {
  if (app.dataModel.includes(table)) return app
  return { ...app, dataModel: [...app.dataModel, table] }
}
