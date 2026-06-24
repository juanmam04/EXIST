import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Build } from '../../types/build'
import type { ProgressTone } from '../../lib/progress-writer/constants'
import { DEFAULT_VOICE, PROGRESS_TONES, PROGRESS_TONE_LABELS } from '../../lib/progress-writer/constants'
import type { ProgressOutputs, ProgressUpdateRecord } from '../../lib/progress-writer/types'
import { PROGRESS_OUTPUT_META } from '../../lib/progress-writer/constants'
import { Button } from '../ui/Button'
import { useAuth } from '../../context/AuthContext'
import {
  deleteProgressUpdateApi,
  fetchProgressUpdates,
  generateProgressUpdate,
} from '../../services/progressApi'
import { useTranslation } from 'react-i18next'

interface ShareProgressPanelProps {
  build: Build
}

function safeOutputs(raw: unknown): ProgressOutputs | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const outputs = {} as ProgressOutputs
  for (const meta of PROGRESS_OUTPUT_META) {
    const value = o[meta.key]
    if (typeof value !== 'string') return null
    outputs[meta.key] = value
  }
  return outputs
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
  copyLabel,
  copiedLabel,
  onCopy,
}: {
  title: string
  description: string
  content: string
  copyKey: string
  copiedKey: string | null
  copyLabel: string
  copiedLabel: string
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
          {copiedKey === copyKey ? copiedLabel : copyLabel}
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
  copyLabel,
  copiedLabel,
  t,
}: {
  outputs: ProgressOutputs
  idPrefix: string
  copiedKey: string | null
  onCopy: (text: string, key: string) => void
  copyLabel: string
  copiedLabel: string
  t: (key: string) => string
}) {
  return (
    <div className="space-y-3">
      {PROGRESS_OUTPUT_META.map((meta) => (
        <OutputCard
          key={meta.key}
          title={t(`shareProgress.outputs.${meta.key}.title`)}
          description={t(`shareProgress.outputs.${meta.key}.description`)}
          content={outputs[meta.key]}
          copyKey={`${idPrefix}-${meta.key}`}
          copiedKey={copiedKey}
          copyLabel={copyLabel}
          copiedLabel={copiedLabel}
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
  t,
}: {
  item: ProgressUpdateRecord
  copiedKey: string | null
  onCopy: (text: string, key: string) => void
  onDelete: (id: string) => void
  deleting: boolean
  t: (key: string, opts?: Record<string, unknown>) => string
}) {
  const [open, setOpen] = useState(false)
  const outputs = safeOutputs(item.outputs)
  const toneLabel =
    PROGRESS_TONE_LABELS[item.tone as ProgressTone] ?? item.tone.replace(/_/g, ' ')

  const formatAll = (o: ProgressOutputs) =>
    PROGRESS_OUTPUT_META.map(
      (meta) => `${t(`shareProgress.outputs.${meta.key}.title`)}\n${o[meta.key]}`,
    ).join('\n\n---\n\n')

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
              onClick={() => void onCopy(formatAll(outputs), `history-all-${item.id}`)}
            >
              {copiedKey === `history-all-${item.id}` ? t('shareProgress.copied') : t('shareProgress.copyAll')}
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setOpen((v) => !v)}>
            {open ? t('shareProgress.hide') : t('shareProgress.show')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-zinc-600 hover:text-red-400"
            disabled={deleting}
            onClick={() => onDelete(item.id)}
          >
            {t('shareProgress.delete')}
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
            copyLabel={t('shareProgress.copy')}
            copiedLabel={t('shareProgress.copied')}
            t={t}
          />
        </div>
      )}
      {open && !outputs && (
        <p className="mt-4 text-sm text-zinc-500">{t('shareProgress.outputsLoadError')}</p>
      )}
    </article>
  )
}

export function ShareProgressPanel({ build }: ShareProgressPanelProps) {
  const { t } = useTranslation()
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

  const formatAllOutputs = useCallback(
    (outputs: ProgressOutputs) =>
      PROGRESS_OUTPUT_META.map(
        (meta) => `${t(`shareProgress.outputs.${meta.key}.title`)}\n${outputs[meta.key]}`,
      ).join('\n\n---\n\n'),
    [t],
  )

  const loadHistory = useCallback(async () => {
    if (!userId) return
    setLoadingHistory(true)
    try {
      const updates = await fetchProgressUpdates(userId, build.id)
      setHistory(updates)
    } catch {
      // History is optional UX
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
      // ignore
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
      setError(e instanceof Error ? e.message : t('shareProgress.generate'))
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
      setError(t('shareProgress.deleteError'))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section id="share-progress" className="scroll-mt-24">
      <div className="rounded-2xl border border-exist-accent/25 bg-gradient-to-b from-exist-accent/[0.06] to-transparent p-5 sm:p-6">
      <div className="mb-6">
        <h2 className="text-lg font-medium text-white">{t('shareProgress.title')}</h2>
        <p className="mt-1 text-sm text-zinc-500">{t('shareProgress.subtitle')}</p>
      </div>

      <div className="space-y-5 rounded-2xl border border-exist-border bg-exist-surface/20 p-5 sm:p-6">
        <div>
          <label htmlFor="progress-raw-input" className="block text-sm font-medium text-zinc-300">
            {t('shareProgress.inputLabel')}
          </label>
          <textarea
            id="progress-raw-input"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            rows={4}
            placeholder={t('shareProgress.inputPlaceholder')}
            className="mt-2 w-full resize-y rounded-xl border border-exist-border bg-exist-bg px-3 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-exist-accent/50 focus:outline-none"
          />
          <p className="mt-1.5 text-xs text-zinc-600">{t('shareProgress.inputHelper')}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="progress-tone" className="block text-sm font-medium text-zinc-400">
              {t('shareProgress.toneLabel')}
            </label>
            <select
              id="progress-tone"
              value={tone}
              onChange={(e) => setTone(e.target.value as ProgressTone)}
              className="mt-2 w-full rounded-xl border border-exist-border bg-exist-bg px-3 py-2 text-sm text-zinc-200 focus:border-exist-accent/50 focus:outline-none"
            >
              {PROGRESS_TONES.map((toneKey) => (
                <option key={toneKey} value={toneKey}>
                  {PROGRESS_TONE_LABELS[toneKey]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="progress-voice" className="block text-sm font-medium text-zinc-400">
              {t('shareProgress.voiceLabel')}
            </label>
            <input
              id="progress-voice"
              type="text"
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              className="mt-2 w-full rounded-xl border border-exist-border bg-exist-bg px-3 py-2 text-sm text-zinc-200 focus:border-exist-accent/50 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-500/20 bg-red-500/5 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void handleGenerate(false)} disabled={loading || !userId}>
            {loading ? t('shareProgress.generating') : t('shareProgress.generate')}
          </Button>
          {currentOutputs && (
            <>
              <Button
                variant="secondary"
                onClick={() => void copy(formatAllOutputs(currentOutputs), 'current-all')}
              >
                {copiedKey === 'current-all' ? t('shareProgress.copied') : t('shareProgress.copyAll')}
              </Button>
              <Button variant="secondary" onClick={() => void handleGenerate(true)} disabled={loading}>
                {t('shareProgress.generateAgain')}
              </Button>
              <Button variant="ghost" onClick={handleClear}>
                {t('shareProgress.clear')}
              </Button>
            </>
          )}
        </div>
      </div>

      {currentOutputs && (
        <div className="mt-6 space-y-3">
          <h3 className="text-sm font-medium text-zinc-400">{t('shareProgress.generatedPosts')}</h3>
          <OutputsGrid
            outputs={currentOutputs}
            idPrefix="current"
            copiedKey={copiedKey}
            onCopy={copy}
            copyLabel={t('shareProgress.copy')}
            copiedLabel={t('shareProgress.copied')}
            t={t}
          />
        </div>
      )}

      <div className="mt-10">
        <h3 className="text-sm font-medium text-zinc-400">{t('shareProgress.history')}</h3>
        <div className="mt-3 space-y-3">
          {loadingHistory && <p className="text-sm text-zinc-600">{t('shareProgress.loadingHistory')}</p>}
          {!loadingHistory && history.length === 0 && (
            <p className="rounded-xl border border-dashed border-exist-border px-4 py-6 text-center text-sm text-zinc-500">
              {t('shareProgress.historyEmpty')}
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
              t={t}
            />
          ))}
        </div>
      </div>
      </div>
    </section>
  )
}
