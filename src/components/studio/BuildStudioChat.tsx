import { useEffect, useRef } from 'react'
import type { BuildAgentMessage } from '../../types/buildAgent'
import { Button } from '../ui/Button'
import { onEnterSubmit } from '../../lib/onEnterSubmit'

function AgentPlanActions({
  message,
  onApply,
  onCancel,
}: {
  message: BuildAgentMessage
  onApply: (m: BuildAgentMessage) => void
  onCancel: (m: BuildAgentMessage) => void
}) {
  if (!message.plan) return null
  const { status } = message.plan
  if (status !== 'pending') {
    return (
      <p className="mt-2 text-xs text-zinc-500">
        {status === 'applied' ? 'Cambios aplicados' : 'Cancelado'}
      </p>
    )
  }
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Button size="sm" onClick={() => onApply(message)}>
        Aplicar cambios
      </Button>
      <button
        type="button"
        onClick={() => onCancel(message)}
        className="rounded-lg border border-exist-border px-3 py-1.5 text-xs text-zinc-400 hover:text-white"
      >
        Cancelar
      </button>
    </div>
  )
}

function MessageBubble({
  message,
  onApply,
  onCancel,
}: {
  message: BuildAgentMessage
  onApply: (m: BuildAgentMessage) => void
  onCancel: (m: BuildAgentMessage) => void
}) {
  const isUser = message.role === 'user'
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? 'rounded-br-md bg-exist-accent/20 text-white'
            : 'rounded-bl-md border border-exist-border bg-exist-surface text-zinc-100'
        }`}
      >
        {message.images?.length ? (
          <div className="mb-2 flex flex-wrap gap-2">
            {message.images.map((img) => (
              <img
                key={img.id}
                src={img.dataUrl}
                alt={img.name}
                className="h-20 w-20 rounded-lg border border-white/10 object-cover"
              />
            ))}
          </div>
        ) : null}
        <p className="whitespace-pre-wrap">{message.content}</p>
        {!isUser && <AgentPlanActions message={message} onApply={onApply} onCancel={onCancel} />}
      </div>
    </div>
  )
}

interface BuildStudioChatProps {
  messages: BuildAgentMessage[]
  input: string
  onInputChange: (v: string) => void
  attachedImages: Array<{ id: string; name: string; dataUrl: string }>
  onAddImages: (files: FileList | File[]) => void
  onRemoveImage: (id: string) => void
  onSend: () => void
  onApply: (m: BuildAgentMessage) => void
  onCancel: (m: BuildAgentMessage) => void
  loading?: boolean
}

export function BuildStudioChat({
  messages,
  input,
  onInputChange,
  attachedImages,
  onAddImages,
  onRemoveImage,
  onSend,
  onApply,
  onCancel,
  loading,
}: BuildStudioChatProps) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items
    if (!items) return
    const imageFiles: File[] = []
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile()
        if (f) imageFiles.push(f)
      }
    }
    if (imageFiles.length) {
      e.preventDefault()
      onAddImages(imageFiles)
    }
  }

  return (
    <div className="flex h-[min(70vh,640px)] flex-col rounded-xl border border-exist-border bg-exist-surface/20">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <p className="text-center text-sm text-zinc-500">
            Decile a EXIST qué construir, cambiar o arreglar. Podés subir screenshots, bocetos o referencias de diseño.
          </p>
        )}
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} onApply={onApply} onCancel={onCancel} />
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-md border border-exist-border bg-exist-surface px-4 py-3">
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
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-exist-border p-3" onPaste={handlePaste}>
        {attachedImages.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {attachedImages.map((img) => (
              <div key={img.id} className="relative">
                <img src={img.dataUrl} alt={img.name} className="h-14 w-14 rounded-lg border border-white/10 object-cover" />
                <button
                  type="button"
                  onClick={() => onRemoveImage(img.id)}
                  className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] text-white"
                  aria-label="Quitar imagen"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) onAddImages(e.target.files)
              e.target.value = ''
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-exist-border text-zinc-400 hover:text-white"
            title="Adjuntar imagen"
          >
            📎
          </button>
          <textarea
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={(e) => onEnterSubmit(e, onSend, { disabled: loading })}
            rows={2}
            placeholder="Decile a EXIST qué construir, cambiar, arreglar… o subí un screenshot"
            className="min-h-[44px] flex-1 resize-none rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white"
          />
          <Button size="sm" onClick={onSend} disabled={loading || (!input.trim() && attachedImages.length === 0)}>
            Enviar
          </Button>
        </div>
      </div>
    </div>
  )
}
