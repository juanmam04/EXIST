import { useState } from 'react'
import { usePwaInstall } from '../../hooks/usePwaInstall'
import { Button } from '../ui/Button'
import { InstallAppModal } from './InstallAppModal'

interface InstallAppButtonProps {
  size?: 'sm' | 'md'
  variant?: 'primary' | 'secondary' | 'ghost'
  className?: string
  label?: string
}

export function InstallAppButton({
  size = 'sm',
  variant = 'secondary',
  className = '',
  label = 'Download',
}: InstallAppButtonProps) {
  const { install, runningStandalone, platform, hasNativePrompt } = usePwaInstall()
  const [modalOpen, setModalOpen] = useState(false)
  const [installing, setInstalling] = useState(false)

  if (runningStandalone) return null

  const handleClick = async () => {
    if (hasNativePrompt) {
      setInstalling(true)
      try {
        const ok = await install()
        if (!ok) setModalOpen(true)
      } finally {
        setInstalling(false)
      }
      return
    }
    setModalOpen(true)
  }

  const handleNativeFromModal = async () => {
    if (!hasNativePrompt) return
    setInstalling(true)
    try {
      const ok = await install()
      if (ok) setModalOpen(false)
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
        title="Download exist as an app"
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
        {installing ? 'Installing…' : label}
      </Button>

      <InstallAppModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        platform={platform}
        hasNativePrompt={hasNativePrompt}
        onNativeInstall={hasNativePrompt ? () => void handleNativeFromModal() : undefined}
        installing={installing}
      />
    </>
  )
}
