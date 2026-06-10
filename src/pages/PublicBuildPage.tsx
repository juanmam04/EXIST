import { Link, useParams } from 'react-router-dom'
import { useState } from 'react'
import { PublicLayout } from '../components/layout/PublicLayout'
import { BuildStageBadge } from '../components/build/BuildStageBadge'
import { BuildScoresStrip } from '../components/build/BuildScoresStrip'
import { getBuildBySlug, getPublicBuildBySlug } from '../lib/exploreBuilds'
import { normalizeBuild } from '../lib/normalizeBuild'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'

export function PublicBuildPage() {
  const { slug } = useParams<{ slug: string }>()
  const { user } = useAuth()
  const [followed, setFollowed] = useState(false)
  const [waitlisted, setWaitlisted] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const localBuild = slug ? getBuildBySlug(slug) : null
  const exploreMeta = slug ? getPublicBuildBySlug(slug, user?.name) : null

  if (!slug || !exploreMeta) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-lg px-6 py-24 text-center">
          <p className="text-exist-muted">Build not found or not public yet.</p>
          <Link to="/explore" className="mt-4 inline-block text-sm text-exist-accent">
            Explore Builds →
          </Link>
        </div>
      </PublicLayout>
    )
  }

  const build = localBuild ? normalizeBuild(localBuild) : null
  const meta = build?.workspace.publicMeta
  const scores = build?.workspace.scores
  const updates = build?.workspace.changelog ?? []
  const github = build?.workspace.github

  return (
    <PublicLayout>
      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(10,132,255,0.12),transparent_70%)]" />
        <div className="relative mx-auto max-w-4xl px-5 py-12 sm:py-16">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <BuildStageBadge stage={exploreMeta.stage} size="md" />
            {exploreMeta.repoConnected && (
              <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs text-emerald-300">
                Repo connected
              </span>
            )}
            {exploreMeta.feedbackWanted && (
              <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 text-xs text-amber-200">
                Feedback wanted
              </span>
            )}
          </div>

          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            {exploreMeta.name}
          </h1>
          <p className="mt-2 text-sm text-exist-muted">
            by {exploreMeta.builder}
          </p>
          <p className="mt-4 max-w-2xl text-lg text-zinc-300">{meta?.tagline ?? exploreMeta.description}</p>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="rounded-xl border border-exist-border bg-exist-surface/40 p-5">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">Problem</p>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                {meta?.problem ?? exploreMeta.problem}
              </p>
            </div>
            <div className="rounded-xl border border-exist-border bg-exist-surface/40 p-5">
              <p className="text-[10px] uppercase tracking-wider text-zinc-500">What is being built</p>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">{exploreMeta.description}</p>
            </div>
          </div>

          {scores && (
            <div className="mt-8">
              <p className="mb-3 text-[10px] uppercase tracking-wider text-zinc-500">Execution health</p>
              <BuildScoresStrip scores={scores} compact />
            </div>
          )}

          {meta?.roadmap && meta.roadmap.length > 0 && (
            <section className="mt-10">
              <h2 className="text-sm font-medium text-white">Public roadmap</h2>
              <ul className="mt-3 space-y-2">
                {meta.roadmap.map((item) => (
                  <li key={item} className="flex items-center gap-2 text-sm text-zinc-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-exist-accent/60" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-10">
            <h2 className="text-sm font-medium text-white">Updates</h2>
            <div className="mt-3 space-y-3">
              {(updates.length ? updates : [{ id: '1', publicUpdate: exploreMeta.latestUpdate, date: exploreMeta.updatedAt, whatChanged: '' }]).map((u) => (
                <div key={u.id} className="rounded-xl border border-exist-border bg-black/20 p-4">
                  <p className="text-sm text-zinc-300">{u.publicUpdate}</p>
                  <p className="mt-2 text-xs text-zinc-600">
                    {new Date(u.date).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <div className="mt-10 flex flex-wrap gap-3">
            {github?.status === 'connected' && github.repoUrl && (
              <a href={github.repoUrl} target="_blank" rel="noreferrer">
                <Button variant="secondary" size="sm">View GitHub repo</Button>
              </a>
            )}
            {meta?.demoUrl && (
              <a href={meta.demoUrl} target="_blank" rel="noreferrer">
                <Button variant="secondary" size="sm">View demo</Button>
              </a>
            )}
            <Button size="sm" variant={followed ? 'secondary' : 'primary'} onClick={() => setFollowed(true)}>
              {followed ? 'Following' : 'Follow Build'}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setWaitlisted(true)}>
              {waitlisted ? 'On waitlist' : 'Join waitlist'}
            </Button>
          </div>

          <section className="mt-10 rounded-xl border border-exist-border bg-exist-surface/30 p-5">
            <h2 className="text-sm font-medium text-white">Leave feedback</h2>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={3}
              placeholder="What would make you use this?"
              className="mt-3 w-full resize-none rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" disabled={!feedback.trim()} onClick={() => setSubmitted(true)}>
                Submit feedback
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setSubmitted(true)}>
                I&apos;d use this
              </Button>
              <Button size="sm" variant="secondary">Request access</Button>
            </div>
            {submitted && (
              <p className="mt-3 text-sm text-zinc-400">
                Thanks for your feedback. Public feedback collection is not connected to the builder workspace yet.
              </p>
            )}
          </section>
        </div>
      </div>
    </PublicLayout>
  )
}
