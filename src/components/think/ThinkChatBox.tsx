import { useEffect, useRef } from 'react'
import type { ThinkMessage } from '../../types/think'
import { onEnterSubmit } from '../../lib/onEnterSubmit'

function ExistMessage({ message }: { message: ThinkMessage }) {
  return (
    <div className="max-w-[85%] rounded-2xl rounded-bl-md border border-exist-border bg-exist-surface px-4 py-3 text-sm leading-relaxed text-zinc-100">
      <p className="whitespace-pre-wrap">{message.content}</p>
    </div>
  )
}

function ThinkingDots({ onCancel }: { onCancel?: () => void }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-exist-border bg-exist-surface px-4 py-3">
        <span className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-500"
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </span>
      </div>
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="self-start text-xs text-zinc-500 transition-colors hover:text-white"
        >
          Cancelar
        </button>
      )}
    </div>
  )
}

interface ThinkChatBoxProps {
  messages: ThinkMessage[]
  loading: boolean
  assessing?: boolean
  validationError?: string | null
  input: string
  onInputChange: (value: string) => void
  onSend: () => void
  onCancel?: () => void
  disabled?: boolean
  placeholder?: string
}

export function ThinkChatBox({
  messages,
  loading,
  validationError,
  input,
  onInputChange,
  onSend,
  onCancel,
  disabled,
  placeholder = 'Escribí lo que estés pensando…',
}: ThinkChatBoxProps) {
  const isBusy = loading
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const canSend = !disabled && !isBusy && input.trim().length > 0

  const handleSend = () => {
    if (!canSend) return
    onSend()
    textareaRef.current?.focus()
  }

  return (
    <div className="flex min-h-[min(70vh,640px)] flex-col overflow-hidden rounded-2xl border border-exist-border bg-[#0a0a0c] shadow-[0_8px_48px_rgba(0,0,0,0.4)]">
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        {messages.length === 0 && !isBusy && (
          <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-zinc-400">Tu co-founder de ideas</p>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-zinc-600">
              Empezá con lo que tengas — un saludo, una frustración, algo que viste. EXIST te va
              haciendo las preguntas para llegar a una idea concreta.
            </p>
          </div>
        )}

        <div className="space-y-5">
          {messages.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-br-md bg-exist-accent/15 px-4 py-3 text-sm leading-relaxed text-white">
                  {m.content}
                </div>
              </div>
            ) : (
              <div key={m.id} className="flex justify-start">
                <ExistMessage message={m} />
              </div>
            ),
          )}
          {loading && (
            <div className="flex justify-start">
              <ThinkingDots onCancel={onCancel} />
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="border-t border-exist-border bg-exist-bg/80 p-3 sm:p-4">
        <div className="relative flex items-end gap-2 rounded-xl border border-exist-border bg-exist-surface focus-within:border-exist-accent/40">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder={placeholder}
            rows={1}
            disabled={disabled || isBusy}
            className="max-h-32 min-h-[44px] flex-1 resize-none bg-transparent px-4 py-3 text-sm leading-relaxed text-white placeholder:text-zinc-600 focus:outline-none disabled:opacity-50"
            onKeyDown={(e) => onEnterSubmit(e, handleSend, { disabled: !canSend })}
            onInput={(e) => {
              const el = e.currentTarget
              el.style.height = 'auto'
              el.style.height = `${Math.min(el.scrollHeight, 128)}px`
            }}
          />
          <button
            type="button"
            onClick={isBusy ? onCancel : handleSend}
            disabled={isBusy ? !onCancel : !canSend}
            aria-label={isBusy ? 'Cancelar' : 'Enviar'}
            className={`mb-2 mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-opacity disabled:opacity-30 ${
              isBusy
                ? 'border border-zinc-600 bg-zinc-800 text-zinc-300 hover:border-zinc-500 hover:text-white'
                : 'bg-exist-accent text-white hover:bg-exist-accent-hover'
            }`}
          >
            {isBusy ? (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <rect x="1" y="1" width="10" height="10" rx="1" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M8 14V3M8 3L4 7M8 3l4 4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        </div>
        {validationError && (
          <p className="mt-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-center text-xs text-red-400">
            {validationError}
          </p>
        )}
        <p className="mt-2 text-center text-[11px] text-zinc-600">
          {isBusy ? 'Detener para cancelar' : 'Enter para enviar · Shift+Enter nueva línea'}
        </p>
      </div>
    </div>
  )
}
