import { useState } from 'react'
import { usePwaInstall } from '../../hooks/usePwaInstall'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'

interface InstallAppButtonProps {
  size?: 'sm' | 'md'
  variant?: 'primary' | 'secondary' | 'ghost'
  className?: string
}

export function InstallAppButton({
  size = 'sm',
  variant = 'ghost',
  className = '',
}: InstallAppButtonProps) {
  const { install, canInstall, installed, ios, hasNativePrompt } = usePwaInstall()
  const [iosModalOpen, setIosModalOpen] = useState(false)
  const [installing, setInstalling] = useState(false)

  if (installed) return null

  if (!canInstall) return null

  const handleClick = async () => {
    if (ios && !hasNativePrompt) {
      setIosModalOpen(true)
      return
    }
    setInstalling(true)
    try {
      await install()
    } finally {
      setInstalling(false)
    }
  }

  return (
    <>
      <Button
        type="button"
        size={size}
        variant={variant}
        className={className}
        disabled={installing}
        onClick={() => void handleClick()}
        title="Install exist as an app"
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
        {installing ? 'Installing…' : 'Install app'}
      </Button>

      <Modal open={iosModalOpen} onClose={() => setIosModalOpen(false)} title="Install exist">
        <div className="space-y-4 text-sm text-exist-muted">
          <p>On iPhone or iPad:</p>
          <ol className="list-decimal space-y-2 pl-4">
            <li>
              Tap <strong className="text-white">Share</strong> in Safari
            </li>
            <li>
              Choose <strong className="text-white">Add to Home Screen</strong>
            </li>
            <li>
              Tap <strong className="text-white">Add</strong>
            </li>
          </ol>
          <p className="text-xs text-zinc-600">
            exist will open like a native app from your home screen.
          </p>
        </div>
      </Modal>
    </>
  )
}
