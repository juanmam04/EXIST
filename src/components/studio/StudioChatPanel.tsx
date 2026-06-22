import { useRef, useEffect, useMemo, useState, useCallback } from 'react'
import type { StudioChatImage, StudioConstructionState, StudioMessage, StudioMessageResult, StudioProposal } from '../../types/studio'
import { useTranslation } from 'react-i18next'
import { StudioConstructionProgress } from './StudioConstructionProgress'
import { AgentPlanCard } from './AgentPlanCard'
import { AgentWorkingSteps } from './AgentWorkingSteps'
import { onEnterSubmit } from '../../lib/onEnterSubmit'
import {
  fileToStudioChatImage,
  MAX_STUDIO_CHAT_IMAGES,
  readClipboardImage,
} from '../../lib/studioChatImages'

type QuickCommandItem = { label: string; command: string }
type QuickCommandGroups = Record<string, QuickCommandItem[]>

function ExistAvatar() {
  return (
    <div
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-exist-accent to-blue-600 text-[10px] font-bold text-white shadow-[0_0_12px_rgba(10,132,255,0.35)]"
      aria-hidden
    >
      E
    </div>
  )
}

function SuggestionButtons({
  suggestions,
  onPick,
  disabled,
}: {
  suggestions: { id: string; label: string; command: string }[]
  onPick: (cmd: string) => void
  disabled?: boolean
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {suggestions.map((s) => (
        <button
          key={s.id}
          type="button"
          disabled={disabled}
          onClick={() => onPick(s.command)}
          className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] text-zinc-300 transition-colors hover:border-exist-accent/40 hover:bg-exist-accent/10 hover:text-white disabled:opacity-40"
        >
          {s.label}
        </button>
      ))}
    </div>
  )
}

function UserBubble({ content, attachments }: { content: string; attachments?: StudioChatImage[] }) {
  return (
    <div className="flex justify-end pl-8">
      <div className="max-w-[92%] rounded-2xl rounded-br-sm border border-exist-accent/20 bg-gradient-to-br from-exist-accent/20 to-exist-accent/5 px-4 py-3 text-sm leading-relaxed text-white shadow-[0_4px_20px_rgba(10,132,255,0.12)]">
        {attachments && attachments.length > 0 && (
          <div className={`flex flex-wrap gap-2 ${content ? 'mb-2' : ''}`}>
            {attachments.map((img) => (
              <img
                key={`${img.name}-${img.dataUrl.slice(0, 24)}`}
                src={img.dataUrl}
                alt={img.name}
                className="max-h-40 max-w-full rounded-lg border border-white/10 object-cover"
              />
            ))}
          </div>
        )}
        {content ? <p className="whitespace-pre-wrap">{content}</p> : null}
      </div>
    </div>
  )
}

function TransactionResultBlock({ transaction }: { transaction: NonNullable<StudioMessageResult['transaction']> }) {
  const { t } = useTranslation()
  if (transaction.status === 'applied') {
    return (
      <div className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3 py-2.5 text-[11px] text-emerald-100">
        <p className="font-medium text-emerald-300">{t('studio.transaction.applied')}</p>
        <ul className="mt-1.5 space-y-0.5 text-emerald-100/80">
          {transaction.previewChanged && <li>· {t('studio.transaction.previewChanged')}</li>}
          {transaction.versionCreated && <li>· {t('studio.transaction.versionCreated')}</li>}
          {transaction.filesChanged > 0 && (
            <li>· {t('studio.transaction.filesChanged', { count: transaction.filesChanged })}</li>
          )}
          {transaction.gitStatus && <li>· {transaction.gitStatus}</li>}
        </ul>
      </div>
    )
  }
  if (transaction.status === 'no_op') {
    return (
      <div className="mt-3 rounded-xl border border-amber-500/25 bg-amber-500/5 px-3 py-2.5 text-[11px] text-amber-100">
        <p className="font-medium text-amber-300">{t('studio.transaction.noOp')}</p>
        <ul className="mt-1.5 space-y-0.5 text-amber-100/80">
          <li>· {t('studio.transaction.noFiles')}</li>
          <li>· {t('studio.transaction.noPreview')}</li>
          <li>· {t('studio.transaction.noVersion')}</li>
        </ul>
      </div>
    )
  }
  return (
    <div className="mt-3 rounded-xl border border-red-500/25 bg-red-500/5 px-3 py-2.5 text-[11px] text-red-100">
      <p className="font-medium text-red-300">{t('studio.transaction.failed')}</p>
      {transaction.reasonIfNoEffect && <p className="mt-1 text-red-100/80">{transaction.reasonIfNoEffect}</p>}
    </div>
  )
}

function ExistAppliedResult({
  result,
  fallbackContent,
}: {
  result?: StudioMessageResult
  fallbackContent: string
}) {
  const { t } = useTranslation()
  const [showAdvanced, setShowAdvanced] = useState(false)

  if (!result) {
    return <p className="whitespace-pre-wrap">{fallbackContent}</p>
  }

  return (
    <div className="space-y-3">
      <p className="text-zinc-100">{result.summary}</p>
      {result.changeBullets.length > 0 && (
        <ul className="space-y-1">
          {result.changeBullets.map((bullet) => (
            <li key={bullet} className="flex gap-2 text-sm text-zinc-300">
              <span className="text-exist-accent">·</span>
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      )}
      {(result.versionLine || result.statusLine) && (
        <div className="space-y-0.5 text-[11px] text-zinc-500">
          {result.versionLine && <p>{result.versionLine}</p>}
          {result.statusLine && <p>{result.statusLine}</p>}
        </div>
      )}
      {result.nextHint && <p className="text-[11px] leading-relaxed text-zinc-500">{result.nextHint}</p>}
      {result.transaction && <TransactionResultBlock transaction={result.transaction} />}
      {result.advancedDetails && result.advancedDetails.length > 0 && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="text-[11px] text-zinc-500 underline-offset-2 transition-colors hover:text-zinc-300 hover:underline"
          >
            {showAdvanced ? t('studio.chat.hideTechnical') : t('studio.chat.showTechnical')}
          </button>
          {showAdvanced && (
            <ul className="mt-2 space-y-1 rounded-lg border border-white/[0.06] bg-black/20 p-3 font-mono text-[10px] leading-relaxed text-zinc-500">
              {result.advancedDetails.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

function ExistBubble({
  message,
  showProposal,
  pendingProposal,
  construction,
  onApply,
  onModify,
  onCancel,
  onQuickCommand,
  onRollback,
  inputDisabled,
}: {
  message: StudioMessage
  showProposal: boolean
  pendingProposal?: StudioProposal
  construction?: StudioConstructionState | null
  onApply: () => void
  onModify: () => void
  onCancel: () => void
  onQuickCommand: (cmd: string) => void
  onRollback: (messageId: string) => void
  inputDisabled: boolean
}) {
  const { t } = useTranslation()
  const isRunning = message.status === 'running'
  const isCancelled = message.status === 'cancelled'
  const isRolledBack = message.status === 'rolled_back'
  const messageType = message.messageType
  const canRollback =
    Boolean(message.versionId && message.rollbackVersionId) &&
    message.status === 'completed' &&
    message.outcome === 'applied'

  const showPlanCard =
    showProposal &&
    message.proposal &&
    pendingProposal &&
    (messageType === 'assistant_plan' || message.outcome === 'proposed')

  const nextActions = message.nextActions ?? message.result?.transaction?.nextActions

  return (
    <div className="flex gap-2.5 pr-2">
      <ExistAvatar />
      <div className="min-w-0 max-w-[calc(100%-2.5rem)] flex-1">
        <div
          className={`rounded-2xl rounded-tl-sm border px-4 py-3 text-sm leading-relaxed ${
            isCancelled
              ? 'border-zinc-700/80 bg-zinc-900/40 text-zinc-500'
              : messageType === 'assistant_error'
                ? 'border-amber-500/20 bg-amber-500/5 text-zinc-200'
                : 'border-white/[0.08] bg-white/[0.03] text-zinc-200'
          }`}
        >
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-zinc-400">EXIST</span>
            {messageType === 'assistant_understanding' && (
              <span className="rounded-full bg-exist-accent/15 px-2 py-0.5 text-[9px] font-medium text-exist-accent">
                {t('studio.agent.understandingLabel')}
              </span>
            )}
            {message.versionId && message.status === 'completed' && message.outcome === 'applied' && (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-medium text-emerald-400">
                {t('studio.chat.applied')}
              </span>
            )}
            {message.outcome === 'failed_to_apply' && message.result?.transaction?.status === 'no_op' && (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[9px] font-medium text-amber-400">
                {t('studio.transaction.noOp')}
              </span>
            )}
            {message.messageType === 'assistant_error' && (
              <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[9px] font-medium text-red-400">
                {message.outcome === 'failed_to_apply'
                  ? t('studio.transaction.failed')
                  : t('studio.chat.error')}
              </span>
            )}
            {isRolledBack && (
              <span className="rounded-full bg-zinc-700/50 px-2 py-0.5 text-[9px] text-zinc-500">
                {t('studio.chat.rolledBack')}
              </span>
            )}
            {isCancelled && (
              <span className="rounded-full bg-zinc-700/50 px-2 py-0.5 text-[9px] text-zinc-500">
                {t('studio.chat.stopped')}
              </span>
            )}
          </div>

          {messageType === 'assistant_working' && message.workingSteps?.length ? (
            <>
              {message.content && <p className="mb-1 text-zinc-300">{message.content}</p>}
              <AgentWorkingSteps steps={message.workingSteps} />
            </>
          ) : isRunning &&
            construction?.active &&
            messageType !== 'assistant_plan' &&
            (construction.phase === 'write' ||
              construction.phase === 'preview' ||
              construction.phase === 'version') ? (
            <StudioConstructionProgress
              phase={construction.phase}
              fileCount={construction.fileCount}
              versionNumber={construction.versionNumber}
            />
          ) : isRunning && messageType === 'assistant_understanding' ? (
            <div className="flex items-center gap-2.5 text-sm text-zinc-300">
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-exist-accent/30 border-t-exist-accent" />
              <span>{message.content}</span>
            </div>
          ) : messageType === 'assistant_understanding' ? (
            <p className="whitespace-pre-wrap text-zinc-100">{message.content}</p>
          ) : (
            <ExistAppliedResult result={message.result} fallbackContent={message.content} />
          )}

          {message.suggestions && message.suggestions.length > 0 && (
            <SuggestionButtons
              suggestions={message.suggestions}
              onPick={onQuickCommand}
              disabled={inputDisabled}
            />
          )}

          {showPlanCard && message.proposal && (
            <AgentPlanCard
              proposal={message.proposal}
              onApply={onApply}
              onModify={onModify}
              onCancel={onCancel}
              disabled={inputDisabled}
            />
          )}

          {messageType === 'assistant_result' && nextActions && nextActions.length > 0 && (
            <div className="mt-3 border-t border-white/[0.06] pt-3">
              <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                {t('studio.agent.nextTitle')}
              </p>
              <SuggestionButtons
                suggestions={nextActions}
                onPick={onQuickCommand}
                disabled={inputDisabled}
              />
            </div>
          )}
        </div>

        {canRollback && (
          <button
            type="button"
            onClick={() => onRollback(message.id)}
            className="mt-2 rounded-full px-2 py-0.5 text-[11px] text-zinc-500 transition-colors hover:bg-amber-500/10 hover:text-amber-300"
          >
            {t('studio.chat.rollback')}
          </button>
        )}
      </div>
    </div>
  )
}

interface StudioChatPanelProps {
  messages: StudioMessage[]
  input: string
  onInputChange: (v: string) => void
  onSend: (attachments?: StudioChatImage[]) => void
  onStop: () => void
  onOpenHistory?: () => void
  onNewChat?: () => void
  headerActions?: React.ReactNode
  thinking: boolean
  busy?: boolean
  construction?: StudioConstructionState | null
  pendingProposal?: StudioProposal
  onApply: () => void
  onModify: () => void
  onCancel: () => void
  onQuickCommand: (cmd: string) => void
  onRollback: (messageId: string) => void
}

export function StudioChatPanel({
  messages,
  input,
  onInputChange,
  onSend,
  onStop,
  onOpenHistory,
  onNewChat,
  headerActions,
  thinking,
  busy = false,
  construction,
  pendingProposal,
  onApply,
  onModify,
  onCancel,
  onQuickCommand,
  onRollback,
}: StudioChatPanelProps) {
  const { t } = useTranslation()
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pendingImages, setPendingImages] = useState<StudioChatImage[]>([])
  const [attachError, setAttachError] = useState<string | null>(null)
  const quickCommandGroups = useMemo(
    () => t('studio.quickCommandGroups', { returnObjects: true }) as QuickCommandGroups,
    [t],
  )
  const starterCommands = useMemo(
    () => (quickCommandGroups.core ?? []).slice(0, 4),
    [quickCommandGroups],
  )

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, thinking, construction?.phase, messages[messages.length - 1]?.content])

  const inputDisabled = busy || thinking
  const canSend = !inputDisabled && (input.trim().length > 0 || pendingImages.length > 0)

  const addImages = useCallback(
    async (files: FileList | File[]) => {
      setAttachError(null)
      const list = [...files]
      if (!list.length) return

      const remaining = MAX_STUDIO_CHAT_IMAGES - pendingImages.length
      if (remaining <= 0) {
        setAttachError(t('studio.chat.attachMax', { count: MAX_STUDIO_CHAT_IMAGES }))
        return
      }

      const next: StudioChatImage[] = []
      for (const file of list.slice(0, remaining)) {
        try {
          next.push(await fileToStudioChatImage(file))
        } catch (err) {
          const code = err instanceof Error ? err.message : ''
          if (code === 'too_large') setAttachError(t('studio.chat.attachTooLarge'))
          else if (code === 'unsupported') setAttachError(t('studio.chat.attachUnsupported'))
          else setAttachError(t('studio.chat.attachFailed'))
        }
      }

      if (next.length) {
        setPendingImages((prev) => [...prev, ...next].slice(0, MAX_STUDIO_CHAT_IMAGES))
      }
    },
    [pendingImages.length, t],
  )

  const removePendingImage = (id: string | undefined, dataUrl: string) => {
    setPendingImages((prev) => prev.filter((img) => (img.id ?? img.dataUrl) !== (id ?? dataUrl)))
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items
    if (!items) return
    const imageItems = [...items].filter((item) => item.type.startsWith('image/'))
    if (!imageItems.length) return
    e.preventDefault()
    void (async () => {
      for (const item of imageItems) {
        const img = await readClipboardImage(item)
        if (img) {
          if (pendingImages.length >= MAX_STUDIO_CHAT_IMAGES) {
            setAttachError(t('studio.chat.attachMax', { count: MAX_STUDIO_CHAT_IMAGES }))
            break
          }
          setPendingImages((prev) => [...prev, img].slice(0, MAX_STUDIO_CHAT_IMAGES))
        }
      }
    })()
  }

  const resizeTextarea = () => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`
  }

  useEffect(() => {
    resizeTextarea()
  }, [input])

  const handleSend = () => {
    if (!canSend) return
    const attachments = pendingImages.length ? pendingImages : undefined
    setPendingImages([])
    setAttachError(null)
    onSend(attachments)
    textareaRef.current?.focus()
  }

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-white/[0.06] bg-gradient-to-r from-exist-accent/[0.06] to-transparent px-4 py-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-tight text-white">{t('studio.buildWithExist')}</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-zinc-500">{t('studio.chatSubtitle')}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {headerActions}
            {onOpenHistory && (
              <button
                type="button"
                onClick={onOpenHistory}
                className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-zinc-400 transition-colors hover:border-exist-accent/30 hover:text-white"
              >
                {t('studio.chatHistory.open')}
              </button>
            )}
            {onNewChat && (
              <button
                type="button"
                onClick={onNewChat}
                className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-zinc-400 transition-colors hover:border-exist-accent/30 hover:text-white"
                title={t('studio.chatHistory.newChat')}
              >
                +
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="exist-studio-chat-scroll flex-1 space-y-5 overflow-y-auto px-4 py-5">
        {messages.length === 0 && !busy && (
          <div className="flex flex-col items-center px-2 py-6 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-exist-accent/20 to-transparent ring-1 ring-exist-accent/20">
              <span className="text-lg">✦</span>
            </div>
            <p className="text-base font-medium text-zinc-200">{t('studio.emptyChat')}</p>
            <p className="mt-2 max-w-[260px] text-xs leading-relaxed text-zinc-500">{t('studio.emptyChatHint')}</p>
            <div className="mt-6 flex w-full flex-col gap-2">
              {starterCommands.map((item) => (
                <button
                  key={item.command}
                  type="button"
                  onClick={() => onQuickCommand(item.command)}
                  className="w-full rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 text-left text-sm text-zinc-300 transition-all hover:border-exist-accent/30 hover:bg-exist-accent/5 hover:text-white"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, idx) => {
          if (m.role === 'user') {
            return <UserBubble key={m.id} content={m.content} attachments={m.attachments} />
          }
          const isLast = idx === messages.length - 1
          const showProposal =
            m.outcome === 'proposed' &&
            Boolean(m.proposal) &&
            Boolean(pendingProposal) &&
            (isLast || m.messageType === 'assistant_plan')
          return (
            <ExistBubble
              key={m.id}
              message={m}
              showProposal={showProposal}
              pendingProposal={pendingProposal}
              construction={m.status === 'running' ? construction : null}
              onApply={onApply}
              onModify={onModify}
              onCancel={onCancel}
              onQuickCommand={onQuickCommand}
              onRollback={onRollback}
              inputDisabled={inputDisabled}
            />
          )
        })}

        <div ref={bottomRef} />
      </div>

      <div className="border-t border-white/[0.06] bg-[#0a0a0c]/50 px-3 py-3">
        {messages.length > 0 && (
          <div className="exist-studio-chat-scroll mb-2.5 overflow-x-auto">
            <div className="flex gap-1.5 pb-1">
              {(quickCommandGroups.core ?? []).slice(0, 5).map((item) => (
                <button
                  key={item.command}
                  type="button"
                  disabled={inputDisabled}
                  onClick={() => onQuickCommand(item.command)}
                  className="shrink-0 rounded-full border border-white/[0.06] bg-white/[0.02] px-2.5 py-1 text-[10px] text-zinc-500 transition-colors hover:border-exist-accent/25 hover:text-zinc-300 disabled:opacity-40"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {pendingImages.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {pendingImages.map((img) => (
              <div key={img.id ?? img.dataUrl} className="relative">
                <img
                  src={img.dataUrl}
                  alt={img.name}
                  className="h-16 w-16 rounded-lg border border-white/10 object-cover"
                />
                <button
                  type="button"
                  disabled={inputDisabled}
                  onClick={() => removePendingImage(img.id, img.dataUrl)}
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-zinc-800 text-[10px] text-zinc-300 ring-1 ring-white/20 hover:bg-red-500/80 hover:text-white disabled:opacity-40"
                  aria-label={t('studio.chat.removeImage')}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {attachError && <p className="mb-2 text-center text-[10px] text-red-400">{attachError}</p>}

        <div
          className={`flex items-end gap-2 rounded-2xl border bg-[#111113] p-1.5 shadow-inner transition-colors ${
            inputDisabled ? 'border-white/[0.06]' : 'border-white/[0.1] focus-within:border-exist-accent/40 focus-within:ring-1 focus-within:ring-exist-accent/20'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) void addImages(e.target.files)
              e.target.value = ''
            }}
          />
          <button
            type="button"
            disabled={inputDisabled || pendingImages.length >= MAX_STUDIO_CHAT_IMAGES}
            onClick={() => fileInputRef.current?.click()}
            aria-label={t('studio.chat.attachImage')}
            title={t('studio.chat.attachImage')}
            className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-white/[0.04] hover:text-zinc-300 disabled:opacity-30"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 16l4.5-5.5a2 2 0 0 1 3 0L16 14m-2 2 4.5-5.5a2 2 0 0 1 3 0L22 14M3 20h18a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
            </svg>
          </button>
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder={busy ? t('studio.chat.working') : t('studio.askAnything')}
            rows={1}
            disabled={inputDisabled}
            className="max-h-[120px] min-h-[44px] flex-1 resize-none bg-transparent px-1 py-2.5 text-sm leading-relaxed text-white placeholder:text-zinc-600 focus:outline-none disabled:opacity-50"
            onKeyDown={(e) => onEnterSubmit(e, handleSend, { disabled: !canSend })}
            onPaste={handlePaste}
            onInput={resizeTextarea}
          />
          <button
            type="button"
            onClick={busy ? onStop : handleSend}
            disabled={busy ? false : !canSend}
            aria-label={busy ? t('studio.chat.stop') : t('think.send')}
            className={`mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all disabled:opacity-30 ${
              busy
                ? 'bg-red-500/15 text-red-300 ring-1 ring-red-500/30 hover:bg-red-500/25'
                : 'bg-exist-accent text-white shadow-[0_4px_14px_rgba(10,132,255,0.35)] hover:bg-exist-accent-hover'
            }`}
          >
            {busy ? (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <rect x="1" y="1" width="10" height="10" rx="1.5" />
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
        <p className="mt-2 text-center text-[10px] text-zinc-600">
          {busy ? t('studio.chat.stopHint') : t('studio.chat.enterHint')}
        </p>
      </div>
    </div>
  )
}
