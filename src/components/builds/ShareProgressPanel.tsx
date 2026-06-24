import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Build } from '../../types/build'
import type { ProgressTone } from '../../lib/progress-writer/constants'
import {
  DEFAULT_VOICE,
  PROGRESS_OUTPUT_META,
  PROGRESS_TONE_LABELS,
  PROGRESS_TONES,
} from '../../lib/progress-writer/constants'
import type { ProgressOutputs, ProgressUpdateRecord } from '../../lib/progress-writer/types'
import { Button } from '../ui/Button'
import { useAuth } from '../../context/AuthContext'
import {
  deleteProgressUpdateApi,
  fetchProgressUpdates,
  generateProgressUpdate,
} from '../../services/progressApi'

interface ShareProgressPanelProps {
  build: Build
}

function safeOutputs(raw: unknown): ProgressOutputs | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const keys = PROGRESS_OUTPUT_META.map((m) => m.key)
  const outputs = {} as ProgressOutputs
  for (const key of keys) {
    const value = o[key]
    if (typeof value !== 'string') return null
    outputs[key] = value
  }
  return outputs
}

function formatAllOutputs(outputs: ProgressOutputs): string {
  return PROGRESS_OUTPUT_META.map((meta) => `${meta.title}\n${outputs[meta.key]}`).join('\n\n---\n\n')
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

function OutputCard({
  title,
  description,
  content,
  copyKey,
  copiedKey,
  onCopy,
}: {
  title: string
  description: string
  content: string
  copyKey: string
  copiedKey: string | null
  onCopy: (text: string, key: string) => void
}) {
  return (
    <article className="rounded-xl border border-exist-border bg-exist-surface/30 p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-medium text-white">{title}</h4>
          <p className="mt-0.5 text-xs text-zinc-500">{description}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void onCopy(content, copyKey)}>
          {copiedKey === copyKey ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <pre className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">{content}</pre>
    </article>
  )
}

function OutputsGrid({
  outputs,
  idPrefix,
  copiedKey,
  onCopy,
}: {
  outputs: ProgressOutputs
  idPrefix: string
  copiedKey: string | null
  onCopy: (text: string, key: string) => void
}) {
  return (
    <div className="space-y-3">
      {PROGRESS_OUTPUT_META.map((meta) => (
        <OutputCard
          key={meta.key}
          title={meta.title}
          description={meta.description}
          content={outputs[meta.key]}
          copyKey={`${idPrefix}-${meta.key}`}
          copiedKey={copiedKey}
          onCopy={onCopy}
        />
      ))}
    </div>
  )
}

function HistoryItem({
  item,
  copiedKey,
  onCopy,
  onDelete,
  deleting,
}: {
  item: ProgressUpdateRecord
  copiedKey: string | null
  onCopy: (text: string, key: string) => void
  onDelete: (id: string) => void
  deleting: boolean
}) {
  const [open, setOpen] = useState(false)
  const outputs = safeOutputs(item.outputs)
  const toneLabel =
    PROGRESS_TONE_LABELS[item.tone as ProgressTone] ?? item.tone.replace(/_/g, ' ')

  return (
    <article className="rounded-xl border border-exist-border bg-exist-bg/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-zinc-500">{formatDate(item.created_at)}</p>
          <p className="mt-1 line-clamp-2 text-sm text-zinc-300">{item.raw_input}</p>
          <p className="mt-1 text-[11px] uppercase tracking-wide text-zinc-600">{toneLabel}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          {outputs && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void onCopy(formatAllOutputs(outputs), `history-all-${item.id}`)}
            >
              {copiedKey === `history-all-${item.id}` ? 'Copied' : 'Copy all'}
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setOpen((v) => !v)}>
            {open ? 'Hide' : 'Show'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-zinc-600 hover:text-red-400"
            disabled={deleting}
            onClick={() => onDelete(item.id)}
          >
            Delete
          </Button>
        </div>
      </div>
      {open && outputs && (
        <div className="mt-4 border-t border-exist-border pt-4">
          <OutputsGrid
            outputs={outputs}
            idPrefix={`history-${item.id}`}
            copiedKey={copiedKey}
            onCopy={onCopy}
          />
        </div>
      )}
      {open && !outputs && (
        <p className="mt-4 text-sm text-zinc-500">Could not load outputs for this update.</p>
      )}
    </article>
  )
}

export function ShareProgressPanel({ build }: ShareProgressPanelProps) {
  const { user } = useAuth()
  const userId = user?.id

  const [rawInput, setRawInput] = useState('')
  const [tone, setTone] = useState<ProgressTone>('raw_founder')
  const [voice, setVoice] = useState(DEFAULT_VOICE)
  const [loading, setLoading] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [current, setCurrent] = useState<ProgressUpdateRecord | null>(null)
  const [history, setHistory] = useState<ProgressUpdateRecord[]>([])
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [variation, setVariation] = useState(0)

  const currentOutputs = useMemo(
    () => (current ? safeOutputs(current.outputs) : null),
    [current],
  )

  const loadHistory = useCallback(async () => {
    if (!userId) return
    setLoadingHistory(true)
    try {
      const updates = await fetchProgressUpdates(userId, build.id)
      setHistory(updates)
    } catch {
      // History is optional UX — don't block the generator.
    } finally {
      setLoadingHistory(false)
    }
  }, [userId, build.id])

  useEffect(() => {
    void loadHistory()
  }, [loadHistory])

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(null), 2000)
    } catch {
      // ignore clipboard errors
    }
  }

  const handleGenerate = async (regenerate = false) => {
    if (!userId) return
    setError(null)
    setLoading(true)
    try {
      const nextVariation = regenerate ? variation + 1 : variation
      const saved = await generateProgressUpdate(userId, build.id, {
        raw_input: rawInput,
        tone,
        voice_preference: voice,
        regenerate,
        variation: nextVariation,
      })
      if (regenerate) setVariation(nextVariation)
      setCurrent(saved)
      setHistory((prev) => [saved, ...prev.filter((h) => h.id !== saved.id)])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Generation failed. Your input is safe. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleClear = () => {
    setRawInput('')
    setCurrent(null)
    setError(null)
  }

  const handleDelete = async (progressUpdateId: string) => {
    if (!userId) return
    setDeletingId(progressUpdateId)
    try {
      await deleteProgressUpdateApi(userId, build.id, progressUpdateId)
      setHistory((prev) => prev.filter((h) => h.id !== progressUpdateId))
      if (current?.id === progressUpdateId) setCurrent(null)
    } catch {
      setError('Could not delete this update.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="mt-10 border-t border-exist-border pt-8">
      <div className="mb-6">
        <h2 className="text-lg font-medium text-white">Share Progress</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Turn what you shipped into posts people actually want to read.
        </p>
      </div>

      <div className="space-y-5 rounded-xl border border-exist-border bg-exist-surface/20 p-5 sm:p-6">
        <div>
          <label htmlFor="progress-raw-input" className="block text-sm font-medium text-zinc-300">
            What did you build today?
          </label>
          <textarea
            id="progress-raw-input"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            rows={4}
            placeholder="fixed onboarding, rewrote the landing CTA, got 3 users, still struggling with activation"
            className="mt-2 w-full resize-y rounded-lg border border-exist-border bg-exist-bg px-3 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-exist-accent/50 focus:outline-none"
          />
          <p className="mt-1.5 text-xs text-zinc-600">
            Write it messy. Exist will turn it into publishable updates.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="progress-tone" className="block text-xs font-medium uppercase tracking-wide text-zinc-500">
              Tone
            </label>
            <select
              id="progress-tone"
              value={tone}
              onChange={(e) => setTone(e.target.value as ProgressTone)}
              className="mt-2 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-zinc-200 focus:border-exist-accent/50 focus:outline-none"
            >
              {PROGRESS_TONES.map((t) => (
                <option key={t} value={t}>
                  {PROGRESS_TONE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="progress-voice" className="block text-xs font-medium uppercase tracking-wide text-zinc-500">
              Voice
            </label>
            <input
              id="progress-voice"
              type="text"
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              className="mt-2 w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-zinc-200 focus:border-exist-accent/50 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void handleGenerate(false)} disabled={loading || !userId}>
            {loading ? 'Turning progress into publishable updates...' : 'Generate posts'}
          </Button>
          {currentOutputs && (
            <>
              <Button
                variant="secondary"
                onClick={() => void copy(formatAllOutputs(currentOutputs), 'current-all')}
              >
                {copiedKey === 'current-all' ? 'Copied' : 'Copy all'}
              </Button>
              <Button variant="secondary" onClick={() => void handleGenerate(true)} disabled={loading}>
                Generate again
              </Button>
              <Button variant="ghost" onClick={handleClear}>
                Clear
              </Button>
            </>
          )}
        </div>
      </div>

      {currentOutputs && (
        <div className="mt-6 space-y-3">
          <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Generated posts
          </h3>
          <OutputsGrid
            outputs={currentOutputs}
            idPrefix="current"
            copiedKey={copiedKey}
            onCopy={copy}
          />
        </div>
      )}

      <div className="mt-10">
        <h3 className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
          Progress history
        </h3>
        <div className="mt-3 space-y-3">
          {loadingHistory && (
            <p className="text-sm text-zinc-600">Loading history…</p>
          )}
          {!loadingHistory && history.length === 0 && (
            <p className="rounded-xl border border-dashed border-exist-border px-4 py-6 text-center text-sm text-zinc-500">
              No progress updates yet. Generate your first one from what you shipped today.
            </p>
          )}
          {history.map((item) => (
            <HistoryItem
              key={item.id}
              item={item}
              copiedKey={copiedKey}
              onCopy={copy}
              onDelete={(id) => void handleDelete(id)}
              deleting={deletingId === item.id}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
