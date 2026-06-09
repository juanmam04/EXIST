import { useEffect, useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { usePwaInstall, type InstallPlatform } from '../../hooks/usePwaInstall'

interface InstallAppModalProps {
  open: boolean
  onClose: () => void
}

function AlreadyInstalledPanel({ platform }: { platform: InstallPlatform }) {
  return (
    <div className="space-y-4">
      <p className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5 text-sm leading-relaxed text-emerald-200">
        <strong className="text-emerald-100">exist ya está instalada</strong> en este dispositivo. Por
        eso Chrome no muestra &ldquo;Instalar&rdquo; otra vez.
      </p>

      {platform === 'chrome-desktop' || platform === 'android' ? (
        <ol className="list-decimal space-y-2 pl-4">
          <li>
            Tocá <strong className="text-white">Open in app</strong> /{' '}
            <strong className="text-white">Abrir en la app</strong> en la barra de direcciones de
            Chrome
          </li>
          <li>
            O abrila desde el Dock, Launchpad o la carpeta de aplicaciones de Chrome
          </li>
        </ol>
      ) : (
        <p>
          Abrila desde tu pantalla de inicio o el Dock donde la guardaste al instalarla.
        </p>
      )}

      <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          ¿Querés reinstalarla?
        </p>
        <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed">
          {platform === 'chrome-desktop' || platform === 'android' ? (
            <>
              <li>
                Escribí <strong className="text-white">chrome://apps</strong> en la barra de
                direcciones
              </li>
              <li>
                Clic derecho en <strong className="text-white">exist</strong> →{' '}
                <strong className="text-white">Uninstall</strong>
              </li>
              <li>Volvé acá y refrescá con Cmd+Shift+R</li>
            </>
          ) : platform === 'ios' ? (
            <>
              <li>Mantené presionado el ícono en la pantalla de inicio</li>
              <li>Elegí Eliminar app</li>
              <li>Volvé a Safari y agregala de nuevo</li>
            </>
          ) : (
            <li>Desinstalá la app desde el sistema y volvé a instalarla desde el navegador</li>
          )}
        </ol>
      </div>
    </div>
  )
}

function PlatformSteps({ platform }: { platform: InstallPlatform }) {
  if (platform === 'ios') {
    return (
      <ol className="list-decimal space-y-2 pl-4">
        <li>
          Abrí esta página en <strong className="text-white">Safari</strong>
        </li>
        <li>
          Tocá <strong className="text-white">Compartir</strong> (cuadrado con flecha)
        </li>
        <li>
          Elegí <strong className="text-white">Agregar a pantalla de inicio</strong>
        </li>
        <li>
          Tocá <strong className="text-white">Agregar</strong>
        </li>
      </ol>
    )
  }

  if (platform === 'android') {
    return (
      <ol className="list-decimal space-y-2 pl-4">
        <li>
          Tocá el <strong className="text-white">menú ⋮</strong> en Chrome
        </li>
        <li>
          Elegí <strong className="text-white">Instalar app</strong> o{' '}
          <strong className="text-white">Agregar a pantalla de inicio</strong>
        </li>
      </ol>
    )
  }

  if (platform === 'chrome-desktop') {
    return (
      <ol className="list-decimal space-y-2 pl-4">
        <li>
          Buscá el ícono de <strong className="text-white">instalar</strong> en la barra de
          direcciones (monitor + flecha)
        </li>
        <li>
          Si ves <strong className="text-white">Open in app</strong>, la app ya está instalada — usá
          ese botón para abrirla
        </li>
        <li>
          O menú <strong className="text-white">⋮</strong> →{' '}
          <strong className="text-white">Instalar exist…</strong>
        </li>
        <li>
          Si no aparece, refrescá con <strong className="text-white">Cmd+Shift+R</strong>
        </li>
      </ol>
    )
  }

  if (platform === 'safari-desktop') {
    return (
      <ol className="list-decimal space-y-2 pl-4">
        <li>
          Menú Safari → <strong className="text-white">Agregar al Dock</strong>
        </li>
        <li>
          O Compartir → <strong className="text-white">Agregar al Dock</strong>
        </li>
      </ol>
    )
  }

  if (platform === 'firefox') {
    return (
      <p>
        Firefox en desktop no soporta instalar apps todavía. Abrí exist en{' '}
        <strong className="text-white">Chrome</strong> o <strong className="text-white">Edge</strong>,
        o usá tu celular.
      </p>
    )
  }

  return (
    <p>
      Usá <strong className="text-white">Chrome</strong>, <strong className="text-white">Edge</strong> o{' '}
      <strong className="text-white">Safari</strong> en el celular. Buscá &ldquo;Instalar app&rdquo; o
      &ldquo;Agregar a pantalla de inicio&rdquo; en el menú del navegador.
    </p>
  )
}

export function InstallAppModal({ open, onClose }: InstallAppModalProps) {
  const { install, platform, hasNativePrompt, alreadyInstalled, refreshInstallState } = usePwaInstall()
  const [installing, setInstalling] = useState(false)
  const [installFailed, setInstallFailed] = useState(false)

  useEffect(() => {
    if (open) {
      setInstallFailed(false)
      void refreshInstallState()
    }
  }, [open, refreshInstallState])

  const handleNativeInstall = async () => {
    setInstalling(true)
    setInstallFailed(false)
    try {
      const ok = await install()
      if (ok) {
        onClose()
      } else {
        setInstallFailed(true)
      }
    } finally {
      setInstalling(false)
    }
  }

  const handleRefresh = () => {
    void refreshInstallState()
    window.location.reload()
  }

  const showAlreadyInstalled = alreadyInstalled && !hasNativePrompt

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={showAlreadyInstalled ? 'exist ya está instalada' : 'Descargar exist'}
    >
      <div className="space-y-5 text-sm text-exist-muted">
        {showAlreadyInstalled ? (
          <AlreadyInstalledPanel platform={platform} />
        ) : (
          <>
            <p className="leading-relaxed">
              Instalá exist en tu dispositivo — se abre como una app nativa, sin App Store.
            </p>

            {hasNativePrompt ? (
              <div className="space-y-3">
                <Button
                  className="w-full"
                  disabled={installing}
                  onClick={() => void handleNativeInstall()}
                >
                  {installing ? 'Instalando…' : 'Instalar ahora'}
                </Button>
                {installFailed && (
                  <p className="text-xs text-amber-400">
                    El instalador del navegador no respondió. Usá los pasos manuales de abajo o
                    refrescá la página.
                  </p>
                )}
              </div>
            ) : (
              <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2.5 text-xs leading-relaxed text-amber-200/90">
                Chrome no ofreció instalación automática en este momento. Seguí los pasos de abajo.
              </p>
            )}

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
                {hasNativePrompt ? 'O instalá manualmente' : 'Cómo instalar'}
              </p>
              <PlatformSteps platform={platform} />
            </div>
          </>
        )}

        <Button variant="secondary" className="w-full" onClick={handleRefresh}>
          Refrescar página
        </Button>
      </div>
    </Modal>
  )
}
