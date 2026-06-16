import type { StudioState } from '../../types/studio'

export function formatLaunchBlockersMessage(studio: StudioState, language: 'es' | 'en'): string {
  const lines: string[] = []
  const blockers = studio.launchReadiness.filter((i) => !i.done && i.blocker).map((i) => i.blocker!)

  if (language === 'es') {
    lines.push('Esto es lo que falta para lanzar según el estado actual del preview:')
  } else {
    lines.push('Here is what is still blocking launch based on the current preview state:')
  }

  if (blockers.length) {
    for (const b of blockers) lines.push(`· ${b}`)
  }

  if (studio.gitSync.status === 'no_repo') {
    lines.push(language === 'es' ? '· GitHub no conectado (solo preview en EXIST)' : '· GitHub not connected (preview only in EXIST)')
  } else if (studio.gitSync.unsyncedVersionIds.length) {
    lines.push(
      language === 'es'
        ? `· ${studio.gitSync.unsyncedVersionIds.length} versión(es) sin sincronizar con GitHub`
        : `· ${studio.gitSync.unsyncedVersionIds.length} version(s) not synced to GitHub`,
    )
  }

  const missingEnv = studio.envVars.filter((v) => v.required && v.status === 'missing')
  if (missingEnv.length) {
    lines.push(
      language === 'es'
        ? `· Variables de entorno faltantes: ${missingEnv.map((v) => v.name).join(', ')}`
        : `· Missing environment variables: ${missingEnv.map((v) => v.name).join(', ')}`,
    )
  }

  const pendingExternal = studio.externalSetup.filter((e) => e.status !== 'done')
  if (pendingExternal.length) {
    lines.push(
      language === 'es'
        ? `· Configuración externa pendiente: ${pendingExternal.map((e) => e.name).join(', ')}`
        : `· External setup pending: ${pendingExternal.map((e) => e.name).join(', ')}`,
    )
  }

  if (!studio.gitSync.deployPreviewUrl) {
    lines.push(language === 'es' ? '· Vista previa pública no publicada' : '· Public preview not published')
  }

  if (lines.length === 1) {
    lines.push(language === 'es' ? '· Nada crítico bloqueando — seguí iterando en el MVP.' : '· Nothing critical blocking — keep iterating on the MVP.')
  }

  return lines.join('\n')
}
