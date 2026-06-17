import type { StudioChatThread } from '../../types/studio'
import { useTranslation } from 'react-i18next'

function formatWhen(iso: string, locale: string): string {
  try {
    return new Date(iso).toLocaleDateString(locale.startsWith('es') ? 'es' : 'en', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

interface StudioChatSidebarProps {
  threads: StudioChatThread[]
  activeChatId: string
  open: boolean
  onClose: () => void
  onNewChat: () => void
  onSelectChat: (id: string) => void
  onDeleteChat: (id: string) => void
}

export function StudioChatSidebar({
  threads,
  activeChatId,
  open,
  onClose,
  onNewChat,
  onSelectChat,
  onDeleteChat,
}: StudioChatSidebarProps) {
  const { t, i18n } = useTranslation()

  const sorted = [...threads].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )

  if (!open) return null

  return (
    <div className="fixed inset-0 z-40 flex">
      <button
        type="button"
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-label={t('studio.chatHistory.close')}
      />
      <div className="relative z-10 flex h-full w-[min(300px,88vw)] flex-col border-r border-white/[0.08] bg-[#0a0a0c] shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            {t('studio.chatHistory.title')}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xs text-zinc-500 transition-colors hover:bg-white/5 hover:text-white"
            aria-label={t('studio.chatHistory.close')}
          >
            ✕
          </button>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={() => {
              onNewChat()
              onClose()
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-exist-accent/30 bg-exist-accent/10 px-3 py-2.5 text-sm font-medium text-exist-accent transition-colors hover:bg-exist-accent/20 hover:text-white"
          >
            <span className="text-base leading-none">+</span>
            {t('studio.chatHistory.newChat')}
          </button>
        </div>

        <div className="exist-studio-chat-scroll flex-1 overflow-y-auto px-2 pb-3">
          {sorted.length === 0 ? (
            <p className="px-2 py-4 text-center text-xs text-zinc-600">{t('studio.chatHistory.empty')}</p>
          ) : (
            <ul className="space-y-1">
              {sorted.map((thread) => {
                const active = thread.id === activeChatId
                return (
                  <li key={thread.id}>
                    <div
                      className={`group flex items-start gap-1 rounded-xl border transition-all ${
                        active
                          ? 'border-exist-accent/30 bg-exist-accent/10'
                          : 'border-transparent hover:border-white/[0.06] hover:bg-white/[0.03]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectChat(thread.id)
                          onClose()
                        }}
                        className="min-w-0 flex-1 px-3 py-2.5 text-left"
                      >
                        <p className={`line-clamp-2 text-sm font-medium leading-snug ${active ? 'text-white' : 'text-zinc-300'}`}>
                          {thread.title}
                        </p>
                        <p className="mt-1 text-[11px] text-zinc-600">
                          {formatWhen(thread.updatedAt, i18n.language)}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteChat(thread.id)}
                        className="mr-2 mt-2.5 rounded-md px-1.5 py-1 text-xs text-zinc-600 opacity-0 transition-opacity hover:bg-red-500/10 hover:text-red-300 group-hover:opacity-100"
                        title={t('studio.chatHistory.delete')}
                        aria-label={t('studio.chatHistory.delete')}
                      >
                        ×
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
