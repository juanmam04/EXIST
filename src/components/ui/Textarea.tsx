import type { TextareaHTMLAttributes } from 'react'

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
}

export function Textarea({ label, className = '', id, ...props }: TextareaProps) {
  const inputId = id ?? 'idea-input'

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="mb-2 block text-sm text-exist-muted">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={`w-full resize-none rounded-xl border border-exist-border bg-exist-surface px-5 py-4 text-exist-text placeholder:text-zinc-600 transition-colors duration-200 focus:border-exist-accent/50 focus:outline-none focus:ring-1 focus:ring-exist-accent/30 ${className}`}
        {...props}
      />
    </div>
  )
}
