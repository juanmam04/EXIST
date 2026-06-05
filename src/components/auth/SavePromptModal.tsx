import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'

interface SavePromptModalProps {
  open: boolean
  onClose: () => void
  onSignIn: () => void
  onCreateAccount: () => void
}

export function SavePromptModal({
  open,
  onClose,
  onSignIn,
  onCreateAccount,
}: SavePromptModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Save this Build">
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-exist-muted">
          Your execution system is ready. Sign in to save it as a living Build workspace.
        </p>
        <div className="flex flex-col gap-2">
          <Button onClick={onCreateAccount} size="lg">
            Create account
          </Button>
          <Button variant="secondary" onClick={onSignIn} size="lg">
            Sign in
          </Button>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-full text-center text-xs text-exist-muted hover:text-zinc-400 transition-colors"
        >
          Continue without saving
        </button>
      </div>
    </Modal>
  )
}
