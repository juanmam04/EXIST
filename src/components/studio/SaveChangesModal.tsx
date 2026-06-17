import { useTranslation } from 'react-i18next'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import type { SaveToGitHubOption } from '../../types/github'

interface SaveChangesModalProps {
  open: boolean
  versionNumber?: number
  isMock: boolean
  onClose: () => void
  onChoose: (option: SaveToGitHubOption) => void
  busy?: boolean
}

export function SaveChangesModal({
  open,
  versionNumber,
  isMock,
  onClose,
  onChoose,
  busy,
}: SaveChangesModalProps) {
  const { t } = useTranslation()

  return (
    <Modal open={open} onClose={onClose} title={t('studio.github.saveChangesTitle')}>
      <p className="text-sm text-zinc-300">{t('studio.github.saveChangesCopy')}</p>
      {versionNumber != null && (
        <p className="mt-2 text-xs text-zinc-500">{t('studio.github.saveChangesVersion', { version: versionNumber })}</p>
      )}
      {isMock && (
        <p className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-200">
          {t('studio.github.mockModeBanner')}
        </p>
      )}
      <div className="mt-4 flex flex-col gap-2">
        <Button disabled={busy} onClick={() => onChoose('pull_request')}>
          {t('studio.github.optionCreatePr')}
        </Button>
        <Button variant="secondary" disabled={busy} onClick={() => onChoose('commit_main')}>
          {t('studio.github.optionCommitMain')}
        </Button>
        <p className="px-1 text-[10px] text-zinc-600">{t('studio.github.commitMainWarning')}</p>
        <Button variant="ghost" disabled={busy} onClick={() => onChoose('exist_only')}>
          {t('studio.github.optionExistOnly')}
        </Button>
        <p className="px-1 text-[10px] text-zinc-600">{t('studio.github.existOnlyCopy')}</p>
      </div>
    </Modal>
  )
}
