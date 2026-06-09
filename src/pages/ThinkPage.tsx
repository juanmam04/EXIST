import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { PublicLayout } from '../components/layout/PublicLayout'
import { useThinkSpace } from '../hooks/useThinkSpace'
import { THINK_MODES } from '../lib/mockThinkSpace'
import type { ThinkMode } from '../types/think'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { useIdeasContext } from '../context/IdeasContext'
import { buildIdeaFromThinkWorkspace } from '../lib/ideaFromThink'
import { ThinkAnalysisPanel, ThinkReadinessBar } from '../components/think/ThinkWorkspace'

export function ThinkPage() {
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAuth()
  const { createIdea } = useIdeasContext()
  const {
    draft,
    setDraft,
    analysis,
    revisions,
    loading,
    readiness,
    hasContent,
    refine,
    applyRefinedToDraft,
    markReady,
    markDrafting,
    prepareBuild,
  } = useThinkSpace()

  const [activeMode, setActiveMode] = useState<ThinkMode>('improve')
  const [focusNote, setFocusNote] = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)

  const requireAuth = (action: () => void) => {
    if (!isAuthenticated) {
      navigate('/signin', { state: { from: '/think' } })
      return
    }
    action()
  }

  const handleSaveIdea = () => {
    requireAuth(() => {
      if (!hasContent) return
      const data = buildIdeaFromThinkWorkspace(
        draft,
        analysis,
        revisions,
        user?.id ?? null,
        readiness,
      )
      createIdea(data)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 4000)
    })
  }

  const handleTurnIntoBuild = () => {
    if (readiness !== 'ready') return
    prepareBuild()
    if (isAuthenticated) navigate('/app/builds/new')
    else navigate('/signin', { state: { from: '/think' } })
  }

  const handleRefine = (e: React.FormEvent) => {
    e.preventDefault()
    void refine(activeMode, focusNote)
    setFocusNote('')
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-5 py-12 sm:py-16">
        <div className="mb-10 text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-exist-muted">
            Think Space
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Think with EXIST
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-exist-muted sm:text-base">
            A workspace for your idea — not a chat. Refine it, save it, and decide when you&apos;re
            ready to build.
          </p>
          <p className="mx-auto mt-2 text-xs text-zinc-600">Think for free. Build when you&apos;re ready.</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left: user's idea + refinement tools */}
          <div className="space-y-4">
            <section className="rounded-xl border border-exist-border bg-exist-surface/40 p-5">
              <label className="text-[10px] uppercase tracking-wider text-zinc-500">
                Your idea
              </label>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={6}
                placeholder="I want to build a habit app for founders who ship daily…"
                className="mt-2 w-full resize-none rounded-xl border border-exist-border bg-exist-bg px-4 py-3 text-sm leading-relaxed text-white placeholder:text-zinc-600 focus:border-exist-accent/40 focus:outline-none"
              />
              <p className="mt-2 text-xs text-zinc-600">
                This is your draft. Edit it anytime — EXIST never owns the idea.
              </p>
            </section>

            <section className="rounded-xl border border-exist-border bg-exist-surface/30 p-5">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">Refinement lens</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {THINK_MODES.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveMode(id)}
                    className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                      activeMode === id
                        ? 'border-exist-accent/40 bg-exist-accent/10 text-exist-accent'
                        : 'border-exist-border text-exist-muted hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleRefine} className="mt-4 space-y-3">
                <input
                  value={focusNote}
                  onChange={(e) => setFocusNote(e.target.value)}
                  placeholder="Optional focus for this refinement…"
                  className="w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/40 focus:outline-none"
                />
                <Button type="submit" disabled={loading || !hasContent} className="w-full sm:w-auto">
                  {loading ? 'Refining…' : 'Refine with EXIST'}
                </Button>
              </form>

              {revisions.length > 0 && (
                <p className="mt-3 text-xs text-zinc-600">
                  Refined {revisions.length} time{revisions.length !== 1 ? 's' : ''}. Latest analysis
                  is on the right.
                </p>
              )}
            </section>
          </div>

          {/* Right: single analysis panel (updates in place) */}
          <div>
            <p className="mb-3 text-[10px] uppercase tracking-wider text-zinc-500">
              EXIST analysis
            </p>
            <ThinkAnalysisPanel
              analysis={analysis}
              loading={loading}
              onApplyRefined={analysis ? applyRefinedToDraft : undefined}
            />
          </div>
        </div>

        <div className="mt-8">
          <ThinkReadinessBar
            readiness={readiness}
            hasContent={hasContent}
            saveSuccess={saveSuccess}
            onMarkReady={markReady}
            onMarkDrafting={markDrafting}
            onSave={handleSaveIdea}
            onTurnIntoBuild={handleTurnIntoBuild}
            isAuthenticated={isAuthenticated}
            onMyIdeas={() => navigate('/ideas')}
          />
        </div>

        <p className="mt-8 text-center text-xs text-zinc-600">
          EXIST pressure-tests as strategist, cofounder, and execution coach. You choose the next
          step — save, keep drafting, or build.
        </p>
      </div>
    </PublicLayout>
  )
}
