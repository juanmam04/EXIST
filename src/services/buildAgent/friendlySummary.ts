import type { AffectedArea, FileDiff } from '../../types/buildAgent'
import type { StudioTheme } from '../../types/studio'

export function friendlySummaryForThemeChange(
  patch: Partial<StudioTheme>,
  versionLabel: string,
  gitSynced: boolean,
): string {
  if (patch.accentColor && /3b82f6|2563eb|blue/i.test(patch.accentColor)) {
    return `Cambié el botón principal a azul. Versión ${versionLabel} creada.${gitSynced ? '' : ' Todavía no está en GitHub.'}`
  }
  if (patch.mood === 'premium' || patch.backgroundStyle === 'grid') {
    return `Apliqué un estilo más premium al preview. Versión ${versionLabel} creada.${gitSynced ? '' : ' Pendiente de commit en GitHub.'}`
  }
  return `Actualicé el estilo visual de tu app. Versión ${versionLabel} creada.${gitSynced ? '' : ' No commiteado a GitHub todavía.'}`
}

export function friendlySummaryForModules(
  modules: string[],
  versionLabel: string,
  gitSynced: boolean,
): string {
  if (modules.includes('mercado-pago')) {
    return `Agregué pagos con Mercado Pago: checkout en el preview, variables de entorno y checklist de setup. Versión ${versionLabel}.${gitSynced ? '' : ' GitHub desactualizado.'}`
  }
  if (modules.includes('auth')) {
    return `Agregué login y registro al preview. Versión ${versionLabel} creada.${gitSynced ? '' : ' Falta commitear a GitHub.'}`
  }
  if (modules.includes('admin')) {
    return `Agregué panel de admin al preview. Versión ${versionLabel} creada.`
  }
  return `Agregué nuevos módulos: ${modules.join(', ')}. Versión ${versionLabel}.`
}

export function friendlySummaryFromChanges(
  humanChanges: string[],
  versionLabel: string,
  gitSynced: boolean,
  affectedAreas: AffectedArea[],
): string {
  const main = humanChanges[0] ?? 'Actualicé tu app'
  const areas = affectedAreas.length ? ` (${affectedAreas.slice(0, 3).join(', ')})` : ''
  const git = gitSynced ? '' : ' No commiteado a GitHub todavía.'
  return `${main}${areas}. Versión ${versionLabel} creada.${git}`
}

export function nextStepsAfterApply(
  hasUnsyncedGit: boolean,
  blockers: number,
  modules: string[],
): string[] {
  const steps: string[] = []
  if (hasUnsyncedGit) steps.push('Revisá los cambios y commiteá a GitHub cuando estés listo.')
  if (blockers > 0) steps.push('Completá el setup externo pendiente antes de lanzar.')
  if (modules.includes('mercado-pago')) steps.push('Configurá las claves de Mercado Pago en Variables de entorno.')
  if (modules.includes('auth')) steps.push('Conectá tu proyecto Supabase para que el login funcione en producción.')
  if (steps.length === 0) steps.push('Probá el preview y pedime el próximo cambio.')
  return steps
}

export function humanFileLabel(path: string): string {
  if (path.includes('theme.json')) return 'estilos y colores'
  if (path.includes('home.json')) return 'página principal'
  if (path.includes('LoginPage')) return 'pantalla de login'
  if (path.includes('mercadoPago')) return 'pagos Mercado Pago'
  return path.replace('src/', '')
}

export function summarizeFileDiffs(diffs: FileDiff[]): string[] {
  return diffs.map((d) => {
    const label = humanFileLabel(d.path)
    const added = d.lines.filter((l) => l.type === 'add').length
    const removed = d.lines.filter((l) => l.type === 'remove').length
    if (!d.before) return `Creé ${label}`
    if (added === 0 && removed === 0) return `Actualicé ${label}`
    return `Edité ${label} (+${added}/-${removed} líneas)`
  })
}
