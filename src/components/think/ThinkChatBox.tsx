import { useEffect, useRef } from 'react'
import type { ThinkMessage } from '../../types/think'
import { onEnterSubmit } from '../../lib/onEnterSubmit'

function ExistMessage({ message }: { message: ThinkMessage }) {
  const r = message.response
  if (!r) {
    return (
      <div className="max-w-[85%] rounded-2xl rounded-bl-md border border-exist-border bg-exist-surface px-4 py-3 text-sm leading-relaxed text-zinc-300">
        {message.content}
      </div>
    )
  }

  return (
    <div className="max-w-[90%] space-y-3 rounded-2xl rounded-bl-md border border-exist-accent/15 bg-exist-accent/[0.06] px-4 py-4 sm:max-w-[85%]">
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-exist-accent/20 text-[10px] font-bold text-exist-accent">
          E
        </span>
        <span className="text-xs font-medium text-exist-accent">EXIST</span>
      </div>
      <p className="text-sm leading-relaxed text-white">{r.critique}</p>
      <p className="text-sm leading-relaxed text-zinc-400">{r.betterAngle}</p>
      {r.weakAssumptions.length > 0 && (
        <ul className="space-y-0.5 text-sm text-zinc-500">
          {r.weakAssumptions.map((a) => (
            <li key={a}>· {a}</li>
          ))}
        </ul>
      )}
      <p className="text-xs text-zinc-500">{r.nextQuestion}</p>
      <p className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs text-zinc-400">
        Refined: {r.refinedIdea}
      </p>
    </div>
  )
}

function ThinkingDots() {
  return (
    <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-exist-border bg-exist-surface px-4 py-3">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-exist-accent/20 text-[10px] font-bold text-exist-accent">
        E
      </span>
      <span className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 animate-pulse rounded-full bg-exist-accent"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </span>
    </div>
  )
}

interface ThinkChatBoxProps {
  messages: ThinkMessage[]
  loading: boolean
  input: string
  onInputChange: (value: string) => void
  onSend: () => void
  disabled?: boolean
  placeholder?: string
}

export function ThinkChatBox({
  messages,
  loading,
  input,
  onInputChange,
  onSend,
  disabled,
  placeholder = 'Message EXIST…',
}: ThinkChatBoxProps) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const canSend = !disabled && !loading && input.trim().length > 0

  const handleSend = () => {
    if (!canSend) return
    onSend()
    textareaRef.current?.focus()
  }

  return (
    <div className="flex min-h-[min(70vh,640px)] flex-col overflow-hidden rounded-2xl border border-exist-border bg-[#0a0a0c] shadow-[0_8px_48px_rgba(0,0,0,0.4)]">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        {messages.length === 0 && !loading && (
          <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-zinc-400">Start thinking with EXIST</p>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-zinc-600">
              Share an idea, ask for a big concept, pressure-test assumptions, or explore what to
              build next.
            </p>
          </div>
        )}

        <div className="space-y-6">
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
              <ThinkingDots />
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input — fixed at bottom like ChatGPT */}
      <div className="border-t border-exist-border bg-exist-bg/80 p-3 sm:p-4">
        <div className="relative flex items-end gap-2 rounded-xl border border-exist-border bg-exist-surface focus-within:border-exist-accent/40">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder={placeholder}
            rows={1}
            disabled={disabled || loading}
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
            onClick={handleSend}
            disabled={!canSend}
            aria-label="Send message"
            className="mb-2 mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-exist-accent text-white transition-opacity hover:bg-exist-accent-hover disabled:opacity-30"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M8 14V3M8 3L4 7M8 3l4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
        <p className="mt-2 text-center text-[11px] text-zinc-600">
          Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  )
}
