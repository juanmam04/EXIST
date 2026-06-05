import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  getGenerationCopy,
  PROGRESS_CAP,
  STAGE_MS,
  type GenerationStage,
} from './generationContent'

interface GenerationOverlayProps {
  open: boolean
  idea?: string | null
}

function StageNode({
  stage,
  index,
  activeIndex,
}: {
  stage: GenerationStage
  index: number
  activeIndex: number
}) {
  const done = index < activeIndex
  const active = index === activeIndex

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className={`relative flex h-9 w-9 items-center justify-center rounded-full border text-[10px] font-semibold uppercase tracking-wide transition-all duration-500 ${
          done
            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
            : active
              ? 'gen-stage-active border-exist-accent/50 bg-exist-accent/10 text-white'
              : 'border-zinc-800 bg-zinc-900/80 text-zinc-600'
        }`}
      >
        {done ? (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path
              d="M3 7.2 5.8 10 11 4.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <span>{index + 1}</span>
        )}
        {active && <span className="gen-stage-ring absolute inset-0 rounded-full" aria-hidden="true" />}
      </div>
      <span
        className={`max-w-[4.5rem] text-center text-[9px] leading-tight uppercase tracking-wide ${
          active ? 'text-exist-accent' : done ? 'text-zinc-500' : 'text-zinc-700'
        }`}
      >
        {stage.label}
      </span>
    </div>
  )
}

export function GenerationOverlay({ open, idea }: GenerationOverlayProps) {
  const [elapsed, setElapsed] = useState(0)
  const [tipIndex, setTipIndex] = useState(0)
  const [lineCount, setLineCount] = useState(0)

  const copy = useMemo(() => getGenerationCopy(idea ?? ''), [idea])
  const stages = copy.stages

  const activeIndex = Math.min(stages.length - 1, Math.floor(elapsed / STAGE_MS))
  const activeStage = stages[activeIndex]
  const progress = Math.min(PROGRESS_CAP, (elapsed / (STAGE_MS * stages.length)) * PROGRESS_CAP)

  const allOutputs = useMemo(() => {
    const lines: string[] = []
    for (let i = 0; i <= activeIndex; i++) {
      lines.push(...stages[i].outputs)
    }
    return lines
  }, [activeIndex, stages])

  const visibleLines = allOutputs.slice(0, lineCount)

  useEffect(() => {
    if (!open) {
      setElapsed(0)
      setTipIndex(0)
      setLineCount(0)
      document.body.classList.remove('gen-overlay-open')
      return
    }

    document.body.classList.add('gen-overlay-open')

    const start = Date.now()
    const tick = window.setInterval(() => setElapsed(Date.now() - start), 120)
    const tipTimer = window.setInterval(() => {
      setTipIndex((i) => (i + 1) % copy.tips.length)
    }, 4500)

    return () => {
      window.clearInterval(tick)
      window.clearInterval(tipTimer)
      document.body.classList.remove('gen-overlay-open')
    }
  }, [open, copy.tips.length])

  useEffect(() => {
    if (!open) return
    if (lineCount >= allOutputs.length) return

    const timer = window.setTimeout(() => {
      setLineCount((c) => c + 1)
    }, 420)

    return () => window.clearTimeout(timer)
  }, [open, lineCount, allOutputs.length])

  useEffect(() => {
    if (open) setLineCount(0)
  }, [activeIndex, open])

  if (!open) return null

  const snippet = idea?.trim()
  const preview =
    snippet && snippet.length > 88 ? `${snippet.slice(0, 88).trim()}…` : snippet

  const detail =
    progress >= PROGRESS_CAP - 2 ? copy.holdMessage : activeStage.detail

  const seconds = Math.floor(elapsed / 1000)

  return createPortal(
    <div className="gen-overlay" role="status" aria-live="polite" aria-label={copy.title}>
      <div className="gen-overlay-grid" aria-hidden="true" />
      <div className="gen-overlay-glow" aria-hidden="true" />

      <div className="gen-overlay-inner">
        <div className="w-full max-w-xl">
          {preview && (
            <p className="mb-5 text-center text-sm leading-relaxed text-zinc-500 sm:mb-7">
              &ldquo;{preview}&rdquo;
            </p>
          )}

          <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0a0a0c]/95 shadow-[0_24px_80px_rgba(0,0,0,0.5),inset_0_1px_0_0_rgba(255,255,255,0.05)]">
            <div className="border-b border-white/[0.06] px-5 py-4 sm:px-6">
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-accent">
                {copy.title}
              </p>
              <p className="mt-1 text-sm text-zinc-400">{copy.subtitle}</p>
            </div>

            <div className="px-5 py-6 sm:px-6">
              <div className="mb-8 flex items-start">
                {stages.map((stage, index) => (
                  <div key={stage.id} className="flex flex-1 items-start">
                    <div className="flex w-full flex-col items-center">
                      <StageNode stage={stage} index={index} activeIndex={activeIndex} />
                    </div>
                    {index < stages.length - 1 && (
                      <div
                        className={`mt-[1.125rem] h-px min-w-[0.35rem] flex-1 transition-colors duration-500 ${
                          index < activeIndex ? 'bg-emerald-500/35' : 'bg-zinc-800'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="mb-6 min-h-[3rem]">
                <p className="gen-detail-fade text-lg font-medium leading-snug text-white sm:text-xl">
                  {detail}
                </p>
              </div>

              <div className="mb-6 rounded-xl border border-white/[0.06] bg-black/50">
                <div className="flex items-center gap-2 border-b border-white/[0.05] px-4 py-2.5">
                  <span className="h-2 w-2 rounded-full bg-exist-accent gen-pulse-dot" />
                  <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                    {copy.previewLabel}
                  </span>
                </div>
                <div className="min-h-[7.5rem] space-y-1.5 px-4 py-3 font-mono text-[11px] leading-relaxed sm:text-xs">
                  {visibleLines.length === 0 ? (
                    <p className="text-zinc-700">_</p>
                  ) : (
                    visibleLines.map((line, i) => (
                      <p
                        key={`${line}-${i}`}
                        className="gen-line-in text-zinc-400"
                        style={{ animationDelay: `${i * 40}ms` }}
                      >
                        {line}
                      </p>
                    ))
                  )}
                  <p className="gen-cursor inline-block text-exist-accent">▍</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-600">
                  <span>{copy.progressLabel}</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <div className="h-1 overflow-hidden rounded-full bg-zinc-900">
                  <div
                    className="gen-progress h-full rounded-full bg-exist-accent transition-[width] duration-300 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-3 pt-1 text-[11px] text-zinc-600">
                  <p className="min-w-0 flex-1 truncate italic">{copy.tips[tipIndex]}</p>
                  <span className="shrink-0 tabular-nums">{seconds}s</span>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-zinc-600">{copy.timeEstimate}</p>
        </div>
      </div>
    </div>,
    document.body,
  )
}
