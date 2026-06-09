import { useState } from 'react'
import type { Build, WorkspaceTabId } from '../../types/build'
import type { AskExistMessage, AskExistResponse } from '../../types/askExist'
import { onEnterSubmit } from '../../lib/onEnterSubmit'
import { getSuggestionPrompt } from '../../lib/mockAskExist'
import { askExist } from '../../services/askExistApi'
import { trackAskExistMessage, logActivity } from '../../lib/adminStorage'
import { Button } from '../ui/Button'

const QUICK_COMMANDS: { label: string; tab?: WorkspaceTabId }[] = [
  { label: 'What should I do now?' },
  { label: 'Move to next stage' },
  { label: 'Create GitHub repo', tab: 'github' },
  { label: 'Generate next session', tab: 'sessions' },
  { label: 'Write public update', tab: 'updates' },
  { label: 'Turn feedback into tasks', tab: 'feedback' },
  { label: 'Prepare launch', tab: 'launch' },
]

interface AskExistBlockProps {
  build: Build
  onNavigateTab?: (tab: WorkspaceTabId) => void
}

function ResponsePanel({ response }: { response: AskExistResponse }) {
  return (
    <div className="mt-4 rounded-xl border border-exist-accent/15 bg-exist-accent/[0.04] p-4 sm:p-5">
      <p className="mb-3 flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-exist-accent">
        <span className="h-1.5 w-1.5 rounded-full bg-exist-accent shadow-[0_0_6px_rgba(10,132,255,0.5)]" />
        {response.contextNote}
      </p>

      <div className="space-y-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">
            Recommendation
          </p>
          <p className="mt-1 text-sm leading-relaxed text-white">{response.recommendation}</p>
        </div>
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">Why</p>
          <p className="mt-1 text-sm leading-relaxed text-zinc-400">{response.why}</p>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-black/25 px-3 py-2.5">
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">
            Next action
          </p>
          <p className="mt-1 text-sm leading-relaxed text-zinc-300">{response.nextAction}</p>
        </div>
      </div>
    </div>
  )
}

export function AskExistBlock({ build, onNavigateTab }: AskExistBlockProps) {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<AskExistMessage[]>([])

  const submit = async (question: string) => {
    const trimmed = question.trim()
    if (!trimmed || loading) return

    setLoading(true)
    try {
      const response = await askExist(build, trimmed)
      setMessages((prev) => [
        {
          id: crypto.randomUUID(),
          question: trimmed,
          response,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ])
      trackAskExistMessage()
      logActivity({
        type: 'ask_exist',
        label: 'User asked EXIST a question',
        buildName: build.name,
      })
      setInput('')
    } finally {
      setLoading(false)
    }
  }

  const handleQuickCommand = (label: string, tab?: WorkspaceTabId) => {
    if (tab && onNavigateTab) {
      onNavigateTab(tab)
      return
    }
    const prompt = label === 'What should I do now?'
      ? `What should I do now for ${build.name}? Current stage: ${build.workspace.stage}.`
      : label === 'Move to next stage'
        ? `Should I move to the next stage? Current: ${build.workspace.stage}. What's missing?`
        : getSuggestionPrompt(label)
    setInput(prompt)
    void submit(prompt)
  }

  const latest = messages[0]

  return (
    <section className="mb-8" aria-labelledby="ask-exist-title">
      <div className="ask-exist-shell overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0c0c0f] shadow-[0_0_0_1px_rgba(255,255,255,0.02)_inset,0_12px_48px_rgba(0,0,0,0.35)]">
        <div className="border-b border-white/[0.06] px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2
                id="ask-exist-title"
                className="text-base font-semibold tracking-tight text-white sm:text-lg"
              >
                Ask EXIST
              </h2>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-zinc-500">
                Talk to EXIST about this build. It understands your idea, scope, decisions, sessions
                and launch plan.
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-exist-accent/20 bg-exist-accent/8 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-exist-accent">
              Using current build context
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <label htmlFor="ask-exist-input" className="sr-only">
            Ask EXIST about this build
          </label>
          <textarea
            id="ask-exist-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about this build, describe a blocker, or tell EXIST what changed…"
            rows={3}
            disabled={loading}
            className="w-full resize-none rounded-xl border border-white/[0.08] bg-black/30 px-4 py-3 text-sm leading-relaxed text-exist-text placeholder:text-zinc-600 focus:border-exist-accent/35 focus:outline-none disabled:opacity-60"
            onKeyDown={(e) =>
              onEnterSubmit(e, () => void submit(input), { disabled: loading || !input.trim() })
            }
          />

          <div className="mt-3 flex justify-end">
            <Button size="sm" disabled={loading || !input.trim()} onClick={() => void submit(input)}>
              {loading ? (
                <>
                  <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Thinking…
                </>
              ) : (
                'Ask'
              )}
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {QUICK_COMMANDS.map(({ label, tab }) => (
              <button
                key={label}
                type="button"
                disabled={loading}
                onClick={() => handleQuickCommand(label, tab)}
                className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-400 transition-colors hover:border-exist-accent/25 hover:bg-exist-accent/5 hover:text-zinc-200 disabled:opacity-50"
              >
                {label}
              </button>
            ))}
          </div>

          {latest && <ResponsePanel response={latest.response} />}

          {messages.length > 1 && (
            <p className="mt-3 text-center text-[11px] text-zinc-600">
              {messages.length} questions this session
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
