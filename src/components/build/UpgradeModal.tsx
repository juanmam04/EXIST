import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'

interface UpgradeModalProps {
  open: boolean
  onClose: () => void
}

export function UpgradeModal({ open, onClose }: UpgradeModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Upgrade to Builder">
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-exist-muted">
          Free includes one Build snapshot and one session. Builder unlocks the full execution
          workspace.
        </p>

        <div className="space-y-3 rounded-xl border border-exist-border bg-exist-bg p-4 text-sm">
          <div>
            <p className="font-medium text-white">Free</p>
            <ul className="mt-1 space-y-0.5 text-exist-muted">
              <li>· 1 Build snapshot</li>
              <li>· 1 Build session</li>
            </ul>
          </div>
          <div className="border-t border-exist-border pt-3">
            <p className="font-medium text-exist-accent">Builder</p>
            <ul className="mt-1 space-y-0.5 text-exist-muted">
              <li>· 1 active Build</li>
              <li>· Unlimited sessions</li>
              <li>· Decision memory · Scope control</li>
              <li>· Launch mode · Feedback-to-tasks</li>
            </ul>
          </div>
        </div>

        <Button className="w-full" size="lg" onClick={onClose}>
          Got it
        </Button>
        <p className="text-center text-[11px] text-zinc-600">Payments coming soon.</p>
      </div>
    </Modal>
  )
}
