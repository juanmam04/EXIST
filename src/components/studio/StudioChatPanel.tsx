import { useRef, useEffect, useMemo } from 'react'
import type { StudioConstructionState, StudioMessage, StudioProposal } from '../../types/studio'
import { Button } from '../ui/Button'
import { useTranslation } from 'react-i18next'
import { StudioConstructionProgress } from './StudioConstructionProgress'

type QuickCommandItem = { label: string; command: string }
type QuickCommandGroups = Record<string, QuickCommandItem[]>

const AREA_LABELS = {
  UI: 'UI',
  Data: 'Data',
  Auth: 'Auth',
  Payments: 'Payments',
  Admin: 'Admin',
  Environment: 'Environment',
  Launch: 'Launch',
  External: 'External',
} as const

function SuggestionButtons({
  suggestions,
  onPick,
}: {
  suggestions: { id: string; label: string; command: string }[]
  onPick: (cmd: string) => void
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {suggestions.map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => onPick(s.command)}
          className="rounded-full border border-exist-border px-2.5 py-1 text-[10px] text-zinc-300 hover:border-exist-accent/40 hover:text-white"
        >
          {s.label}
        </button>
      ))}
    </div>
  )
}

function ProposalCard({
  proposal,
  onApply,
  onCancel,
}: {
  proposal: StudioProposal
  onApply: () => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="mt-3 space-y-3 rounded-xl border border-exist-accent/20 bg-exist-accent/[0.04] p-4">
      <div>
        <p className="text-[10px] uppercase tracking-wider text-exist-accent">{t('studio.quickActions.understanding')}</p>
        <p className="mt-1 text-sm text-zinc-200">{proposal.understanding}</p>
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-wider text-zinc-500">{t('studio.quickActions.proposedChanges')}</p>
        <ul className="mt-1 space-y-0.5">
          {proposal.proposedChanges.map((c) => (
            <li key={c} className="text-sm text-zinc-300">· {c}</li>
          ))}
        </ul>
      </div>
      {Object.keys(proposal.impact).length > 0 && (
        <div>
          <p className="text-[10px] uppercase tracking-wider text-zinc-500">{t('studio.quickActions.impact')}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(Object.entries(proposal.impact) as [keyof typeof AREA_LABELS, string[]][]).map(([area, items]) => (
              <span
                key={area}
                className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-zinc-400"
                title={items.join(', ')}
              >
                {AREA_LABELS[area] ?? area}
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        <Button size="sm" onClick={onApply}>
          {t('studio.quickActions.apply')}
        </Button>
        <Button size="sm" variant="secondary" onClick={onCancel}>
          {t('studio.quickActions.cancel')}
        </Button>
      </div>
    </div>
  )
}

interface StudioChatPanelProps {
  messages: StudioMessage[]
  input: string
  onInputChange: (v: string) => void
  onSend: () => void
  thinking: boolean
  busy?: boolean
  construction?: StudioConstructionState | null
  pendingProposal?: StudioProposal
  onApply: () => void
  onCancel: () => void
  onQuickCommand: (cmd: string) => void
}

export function StudioChatPanel({
  messages,
  input,
  onInputChange,
  onSend,
  thinking,
  busy = false,
  construction,
  pendingProposal,
  onApply,
  onCancel,
  onQuickCommand,
}: StudioChatPanelProps) {
  const { t } = useTranslation()
  const bottomRef = useRef<HTMLDivElement>(null)
  const quickCommandGroups = useMemo(
    () => t('studio.quickCommandGroups', { returnObjects: true }) as QuickCommandGroups,
    [t],
  )

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, thinking, construction?.phase])

  const inputDisabled = busy || thinking

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-exist-border px-4 py-4">
        <h2 className="text-sm font-medium text-white">{t('studio.buildWithExist')}</h2>
        <p className="mt-0.5 text-xs text-exist-muted">
          {t('studio.chatSubtitle')}
        </p>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="rounded-xl border border-dashed border-exist-border px-4 py-8 text-center">
            <p className="text-sm text-zinc-400">{t('studio.emptyChat')}</p>
            <p className="mt-1 text-xs text-zinc-600">{t('studio.emptyChatHint')}</p>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : ''}>
            <div
              className={`max-w-[95%] rounded-xl px-4 py-3 text-sm ${
                m.role === 'user'
                  ? 'bg-exist-accent/15 text-white'
                  : 'border border-exist-border bg-exist-surface/50 text-zinc-200'
              }`}
            >
              <p className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                {m.role === 'user' ? t('studio.you') : 'EXIST'}
              </p>
              <p className="leading-relaxed">{m.content}</p>
              {m.suggestions && m.suggestions.length > 0 && (
                <SuggestionButtons suggestions={m.suggestions} onPick={onQuickCommand} />
              )}
              {m.proposal && m.id === messages[messages.length - 1]?.id && pendingProposal && (
                <ProposalCard proposal={m.proposal} onApply={onApply} onCancel={onCancel} />
              )}
            </div>
          </div>
        ))}
        {construction?.active && (
          <StudioConstructionProgress
            phase={construction.phase}
            fileCount={construction.fileCount}
            versionNumber={construction.versionNumber}
          />
        )}
        {thinking && !construction?.active && (
          <div className="text-xs text-zinc-500 animate-pulse">{t('studio.thinking')}</div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-exist-border px-4 py-3 space-y-3">
        <div className="max-h-24 overflow-y-auto">
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(quickCommandGroups).map(([group, cmds]) =>
              cmds.slice(0, group === 'core' ? 5 : 3).map((item) => (
                <button
                  key={`${group}-${item.command}`}
                  type="button"
                  disabled={inputDisabled}
                  onClick={() => onQuickCommand(item.command)}
                  className="rounded-full border border-exist-border px-2.5 py-0.5 text-[10px] text-zinc-400 hover:border-zinc-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {item.label}
                </button>
              )),
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                onSend()
              }
            }}
            placeholder={t('studio.askAnything')}
            disabled={inputDisabled}
            className="flex-1 rounded-lg border border-exist-border bg-exist-bg px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/40 focus:outline-none disabled:opacity-50"
          />
          <Button size="sm" onClick={onSend} disabled={!input.trim() || inputDisabled}>
            {t('think.send')}
          </Button>
        </div>
      </div>
    </div>
  )
}
