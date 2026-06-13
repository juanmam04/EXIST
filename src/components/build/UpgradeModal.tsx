import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import {
  isBuilderWaitlistJoined,
  joinBuilderWaitlist,
} from '../../lib/planStorage'
import { trackUpgradeModalClick, trackUpgradeModalView } from '../../lib/adminStorage'
import { useTranslation } from 'react-i18next'

interface UpgradeModalProps {
  open: boolean
  onClose: () => void
}

export function UpgradeModal({ open, onClose }: UpgradeModalProps) {
  const { t } = useTranslation()
  const alreadyJoined = isBuilderWaitlistJoined()

  useEffect(() => {
    if (open) trackUpgradeModalView()
  }, [open])

  const handleJoinWaitlist = () => {
    joinBuilderWaitlist('upgrade_modal')
    trackUpgradeModalClick()
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={t('build.upgradeTitle')}>
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-exist-muted">
          You&apos;ve hit the Free limit. Builder unlocks the full execution workspace — sessions,
          Ask EXIST, scope control, launch mode, and more — for one active Build.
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
            <p className="font-medium text-exist-accent">Builder · $12/mo</p>
            <ul className="mt-1 space-y-0.5 text-exist-muted">
              <li>· 1 active Build</li>
              <li>· Unlimited sessions · Ask EXIST</li>
              <li>· Decision memory · Scope control</li>
              <li>· Launch mode · Feedback → tasks</li>
            </ul>
          </div>
        </div>

        {alreadyJoined ? (
          <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-center text-sm text-emerald-400">
            You&apos;re on the Builder waitlist. We&apos;ll notify you when payments open.
          </p>
        ) : (
          <Button className="w-full" size="lg" onClick={handleJoinWaitlist}>
            {t('plans.joinWaitlist')}
          </Button>
        )}

        <Link
          to="/plans"
          onClick={onClose}
          className="block text-center text-sm text-exist-accent transition-colors hover:text-exist-accent-hover"
        >
          {t('profile.viewPlans')}
        </Link>

        <p className="text-center text-[11px] text-zinc-600">{t('plans.noPaymentsBody')}</p>
      </div>
    </Modal>
  )
}
