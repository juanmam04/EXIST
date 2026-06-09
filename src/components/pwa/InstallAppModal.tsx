import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import type { InstallPlatform } from '../../hooks/usePwaInstall'

interface InstallAppModalProps {
  open: boolean
  onClose: () => void
  platform: InstallPlatform
  onNativeInstall?: () => void
  hasNativePrompt?: boolean
  installing?: boolean
}

function PlatformSteps({ platform }: { platform: InstallPlatform }) {
  if (platform === 'ios') {
    return (
      <ol className="list-decimal space-y-2 pl-4">
        <li>
          Open this page in <strong className="text-white">Safari</strong>
        </li>
        <li>
          Tap <strong className="text-white">Share</strong> (cuadrado con flecha)
        </li>
        <li>
          Choose <strong className="text-white">Add to Home Screen</strong>
        </li>
        <li>
          Tap <strong className="text-white">Add</strong>
        </li>
      </ol>
    )
  }

  if (platform === 'android') {
    return (
      <ol className="list-decimal space-y-2 pl-4">
        <li>
          Tap the <strong className="text-white">menu ⋮</strong> in Chrome
        </li>
        <li>
          Choose <strong className="text-white">Install app</strong> or{' '}
          <strong className="text-white">Add to Home screen</strong>
        </li>
      </ol>
    )
  }

  if (platform === 'chrome-desktop') {
    return (
      <ol className="list-decimal space-y-2 pl-4">
        <li>
          Look for the <strong className="text-white">install icon</strong> in the address bar
          (monitor + arrow)
        </li>
        <li>
          Or menu <strong className="text-white">⋮</strong> →{' '}
          <strong className="text-white">Install exist…</strong> /{' '}
          <strong className="text-white">Save and share</strong> →{' '}
          <strong className="text-white">Install</strong>
        </li>
        <li>
          If you don&apos;t see it, refresh the page (<strong className="text-white">Cmd+R</strong>
          ) and try again
        </li>
      </ol>
    )
  }

  if (platform === 'safari-desktop') {
    return (
      <ol className="list-decimal space-y-2 pl-4">
        <li>
          Safari menu → <strong className="text-white">Add to Dock</strong>
        </li>
        <li>
          Or Share → <strong className="text-white">Add to Dock</strong>
        </li>
      </ol>
    )
  }

  if (platform === 'firefox') {
    return (
      <p>
        Firefox on desktop doesn&apos;t support install yet. Open exist in{' '}
        <strong className="text-white">Chrome</strong> or <strong className="text-white">Edge</strong>{' '}
        to install, or use your phone.
      </p>
    )
  }

  return (
    <p>
      Use <strong className="text-white">Chrome</strong>, <strong className="text-white">Edge</strong>,
      or <strong className="text-white">Safari</strong> on mobile. Look for &ldquo;Install app&rdquo; or
      &ldquo;Add to Home Screen&rdquo; in the browser menu.
    </p>
  )
}

export function InstallAppModal({
  open,
  onClose,
  platform,
  onNativeInstall,
  hasNativePrompt,
  installing,
}: InstallAppModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Download exist">
      <div className="space-y-5 text-sm text-exist-muted">
        <p className="leading-relaxed">
          Install exist on your device — opens like a native app, no App Store needed.
        </p>

        <p className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-xs leading-relaxed text-zinc-500">
          If you uninstalled the app, <strong className="text-zinc-300">refresh this page</strong>{' '}
          (Cmd+R / Ctrl+R) so the browser can offer install again.
        </p>

        {hasNativePrompt && onNativeInstall && (
          <Button className="w-full" disabled={installing} onClick={onNativeInstall}>
            {installing ? 'Installing…' : 'Install now'}
          </Button>
        )}

        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
            {hasNativePrompt ? 'Or install manually' : 'How to install'}
          </p>
          <PlatformSteps platform={platform} />
        </div>

        <p className="text-xs text-zinc-600">
          Requires HTTPS in production. Local dev works in Chrome with the service worker enabled.
        </p>
      </div>
    </Modal>
  )
}
