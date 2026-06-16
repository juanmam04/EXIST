import { useState } from 'react'
import { usePwaInstall } from '../../hooks/usePwaInstall'
import { Button } from '../ui/Button'
import { InstallAppModal } from './InstallAppModal'

interface InstallAppButtonProps {
  size?: 'sm' | 'md'
  variant?: 'primary' | 'secondary' | 'ghost'
  className?: string
  label?: string
  iconOnly?: boolean
}

export function InstallAppButton({
  size = 'sm',
  variant = 'secondary',
  className = '',
  label = 'Download',
  iconOnly = false,
}: InstallAppButtonProps) {
  const { runningStandalone, alreadyInstalled } = usePwaInstall()
  const [modalOpen, setModalOpen] = useState(false)

  if (runningStandalone) return null

  const buttonLabel = alreadyInstalled ? 'Open app' : label

  return (
    <>
      <Button
        type="button"
        size={size}
        variant={variant}
        className={className}
        onClick={() => setModalOpen(true)}
        title={alreadyInstalled ? 'Abrir exist instalada' : 'Download exist as an app'}
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d="M8 2v8M5 7l3 3 3-3M3 12h10"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {!iconOnly && buttonLabel}
      </Button>

      <InstallAppModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  )
}
