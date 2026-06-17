import type { StudioChatThread } from '../../types/studio'
import { chatThreadPreview } from '../../lib/studioChatThreads'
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
  const lang = i18n.language.startsWith('es') ? 'es' : 'en'

  const sorted = [...threads].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )

  const panel = (
    <div className="flex h-full w-[min(280px,88vw)] shrink-0 flex-col border-r border-white/[0.06] bg-[#0a0a0c]/95">
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          {t('studio.chatHistory.title')}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-2 py-1 text-xs text-zinc-500 hover:bg-white/5 hover:text-white lg:hidden"
          aria-label={t('studio.chatHistory.close')}
        >
          ✕
        </button>
      </div>

      <div className="p-3">
        <button
          type="button"
          onClick={onNewChat}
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
                      <p className={`truncate text-sm font-medium ${active ? 'text-white' : 'text-zinc-300'}`}>
                        {thread.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                        {chatThreadPreview(thread, lang)}
                      </p>
                      <p className="mt-1 text-[10px] text-zinc-600">
                        {formatWhen(thread.updatedAt, i18n.language)}
                        {thread.messages.length > 0 && (
                          <span className="ml-1.5">
                            · {t('studio.chatHistory.messageCount', { count: thread.messages.length })}
                          </span>
                        )}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteChat(thread.id)}
                      className="mr-1.5 mt-2 rounded-md px-1.5 py-1 text-[10px] text-zinc-600 opacity-0 transition-opacity hover:bg-red-500/10 hover:text-red-300 group-hover:opacity-100"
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
  )

  return (
    <>
      {/* Desktop: always visible */}
      <div className="hidden h-full shrink-0 lg:flex">{panel}</div>

      {/* Mobile: overlay */}
      {open && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
            aria-label={t('studio.chatHistory.close')}
          />
          <div className="relative z-10 h-full shadow-2xl">{panel}</div>
        </div>
      )}
    </>
  )
}
