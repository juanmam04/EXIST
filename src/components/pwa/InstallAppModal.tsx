import { useEffect, useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { usePwaInstall, type InstallPlatform } from '../../hooks/usePwaInstall'

interface InstallAppModalProps {
  open: boolean
  onClose: () => void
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
          O menú <strong className="text-white">⋮</strong> →{' '}
          <strong className="text-white">Instalar exist…</strong> /{' '}
          <strong className="text-white">Guardar y compartir</strong> →{' '}
          <strong className="text-white">Instalar</strong>
        </li>
        <li>
          Si no aparece, refrescá la página con{' '}
          <strong className="text-white">Cmd+Shift+R</strong> (recarga forzada)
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
  const { install, platform, hasNativePrompt, refreshInstallState } = usePwaInstall()
  const [installing, setInstalling] = useState(false)
  const [installFailed, setInstallFailed] = useState(false)

  useEffect(() => {
    if (open) setInstallFailed(false)
  }, [open])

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
    refreshInstallState()
    window.location.reload()
  }

  return (
    <Modal open={open} onClose={onClose} title="Descargar exist">
      <div className="space-y-5 text-sm text-exist-muted">
        <p className="leading-relaxed">
          Instalá exist en tu dispositivo — se abre como una app nativa, sin App Store.
        </p>

        {hasNativePrompt ? (
          <div className="space-y-3">
            <Button className="w-full" disabled={installing} onClick={() => void handleNativeInstall()}>
              {installing ? 'Instalando…' : 'Instalar ahora'}
            </Button>
            {installFailed && (
              <p className="text-xs text-amber-400">
                El instalador del navegador no respondió. Usá los pasos manuales de abajo o refrescá la
                página.
              </p>
            )}
          </div>
        ) : (
          <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2.5 text-xs leading-relaxed text-amber-200/90">
            El navegador no ofreció instalación automática. Seguí los pasos manuales — sobre todo si
            desinstalaste la app hace poco.
          </p>
        )}

        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
            {hasNativePrompt ? 'O instalá manualmente' : 'Cómo instalar'}
          </p>
          <PlatformSteps platform={platform} />
        </div>

        <Button variant="secondary" className="w-full" onClick={handleRefresh}>
          Refrescar página
        </Button>

        <p className="text-xs text-zinc-600">
          En producción necesitás HTTPS. En local funciona en Chrome con el service worker activo.
        </p>
      </div>
    </Modal>
  )
}
