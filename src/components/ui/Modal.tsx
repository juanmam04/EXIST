import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Wordmark } from '../brand/Wordmark'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  brand?: boolean
}

export function Modal({ open, onClose, title, children, brand = false }: ModalProps) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="relative w-full max-w-md rounded-xl border border-exist-border bg-exist-surface p-6 shadow-2xl"
      >
        {brand && (
          <div className="-mt-1 mb-4 flex justify-center">
            <Wordmark size="sm" />
          </div>
        )}
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2
            id="modal-title"
            className={`text-lg font-semibold text-white ${brand ? 'text-center' : ''}`}
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="-mr-1 -mt-1 shrink-0 rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/5 hover:text-white"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
