import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'

interface InstallAppModalProps {
  open: boolean
  onClose: () => void
  platform: 'ios' | 'android' | 'chrome-desktop' | 'safari-desktop' | 'firefox' | 'other'
  onNativeInstall?: () => void
  hasNativePrompt?: boolean
}

export function InstallAppModal({
  open,
  onClose,
  platform,
  onNativeInstall,
  hasNativePrompt,
}: InstallAppModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Download exist">
      <div className="space-y-5 text-sm text-exist-muted">
        <p className="leading-relaxed">
          Install exist on your device — opens like a native app, no App Store needed.
        </p>

        {hasNativePrompt && onNativeInstall && (
          <Button className="w-full" onClick={onNativeInstall}>
            Install now
          </Button>
        )}

        {platform === 'ios' && (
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
        )}

        {platform === 'android' && !hasNativePrompt && (
          <ol className="list-decimal space-y-2 pl-4">
            <li>
              Tap the <strong className="text-white">menu ⋮</strong> in Chrome
            </li>
            <li>
              Choose <strong className="text-white">Install app</strong> or{' '}
              <strong className="text-white">Add to Home screen</strong>
            </li>
          </ol>
        )}

        {platform === 'chrome-desktop' && !hasNativePrompt && (
          <ol className="list-decimal space-y-2 pl-4">
            <li>
              Look for the <strong className="text-white">install icon</strong> in the
              address bar (monitor + arrow)
            </li>
            <li>
              Or menu <strong className="text-white">⋮</strong> →{' '}
              <strong className="text-white">Install exist…</strong>
            </li>
          </ol>
        )}

        {platform === 'safari-desktop' && (
          <ol className="list-decimal space-y-2 pl-4">
            <li>
              Safari menu → <strong className="text-white">Add to Dock</strong>
            </li>
            <li>Or Share → <strong className="text-white">Add to Dock</strong></li>
          </ol>
        )}

        {platform === 'firefox' && (
          <p>
            Firefox on desktop doesn&apos;t support install yet. Open exist in{' '}
            <strong className="text-white">Chrome</strong> or <strong className="text-white">Edge</strong>{' '}
            to install, or use your phone.
          </p>
        )}

        {platform === 'other' && !hasNativePrompt && (
          <p>
            Use <strong className="text-white">Chrome</strong>, <strong className="text-white">Edge</strong>,
            or <strong className="text-white">Safari</strong> on mobile. Look for &ldquo;Install
            app&rdquo; or &ldquo;Add to Home Screen&rdquo; in the browser menu.
          </p>
        )}

        <p className="text-xs text-zinc-600">
          Requires HTTPS in production. Works on exist-theta.vercel.app and your deployed URL.
        </p>
      </div>
    </Modal>
  )
}
