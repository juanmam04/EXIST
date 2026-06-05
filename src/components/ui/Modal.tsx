import type { ReactNode } from 'react'
import { Wordmark } from '../brand/Wordmark'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  brand?: boolean
}

export function Modal({ open, onClose, title, children, brand = false }: ModalProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-xl border border-exist-border bg-exist-surface p-6 shadow-2xl">
        {brand && (
          <div className="-mt-1 mb-4 flex justify-center">
            <Wordmark size="sm" />
          </div>
        )}
        <h2 className={`mb-6 text-lg font-semibold text-white ${brand ? 'text-center' : ''}`}>
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}
