import { useState } from 'react'
import type { Build } from '../../../types/build'
import { useGitHubConnection } from '../../../hooks/useGitHubConnection'
import { Button } from '../../ui/Button'

export function BuildGitHubTab({ build }: { build: Build }) {
  const {
    github,
    repoState,
    loading,
    suggestedName,
    skipGitHub,
    connectExisting,
    createRepo,
    refreshRepo,
  } = useGitHubConnection(build)

  const [repoInput, setRepoInput] = useState(suggestedName)
  const [visibility, setVisibility] = useState<'public' | 'private'>('public')
  const [opts, setOpts] = useState({
    includeReadme: true,
    includeV1Issues: true,
    includeLabels: true,
    includeMilestone: true,
  })

  const state = repoState
  const connected = github.status === 'connected'

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
        GitHub integration is a preview — repo connection is simulated. Real OAuth and API coming soon.
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-white">GitHub</h3>
          <p className="mt-1 text-sm text-exist-muted">
            Connect or create a repo — your build infrastructure alongside EXIST.
          </p>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs ${
            connected
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : github.status === 'skipped'
                ? 'border-zinc-600 bg-zinc-500/10 text-zinc-400'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
          }`}
        >
          {connected ? 'Connected' : github.status === 'skipped' ? 'Skipped' : 'Not connected'}
        </span>
      </div>

      {!connected && github.status !== 'skipped' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-exist-border bg-exist-surface/30 p-4 space-y-3">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Connect existing repo
            </p>
            <input
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              className="w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white"
              placeholder="repo-name"
            />
            <Button
              size="sm"
              disabled={loading || !repoInput.trim()}
              onClick={() => void connectExisting(repoInput.trim())}
            >
              Connect repo
            </Button>
          </div>

          <div className="rounded-xl border border-exist-border bg-exist-surface/30 p-4 space-y-3">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Create new repo from EXIST
            </p>
            <p className="text-sm text-zinc-400">Suggested: <span className="text-white">{suggestedName}</span></p>
            <div className="flex gap-2">
              {(['public', 'private'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVisibility(v)}
                  className={`rounded-lg border px-3 py-1.5 text-xs capitalize ${
                    visibility === v
                      ? 'border-exist-accent/40 bg-exist-accent/10 text-exist-accent'
                      : 'border-exist-border text-exist-muted'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              {(
                [
                  ['includeReadme', 'README'],
                  ['includeV1Issues', 'V1 issues'],
                  ['includeLabels', 'Labels'],
                  ['includeMilestone', 'V1 milestone'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-sm text-zinc-400">
                  <input
                    type="checkbox"
                    checked={opts[key]}
                    onChange={(e) => setOpts((o) => ({ ...o, [key]: e.target.checked }))}
                  />
                  {label}
                </label>
              ))}
            </div>
            <Button
              size="sm"
              disabled={loading}
              onClick={() =>
                void createRepo({
                  repoName: suggestedName,
                  visibility,
                  ...opts,
                })
              }
            >
              {loading ? 'Creating…' : 'Create repo'}
            </Button>
          </div>

          <button
            type="button"
            onClick={skipGitHub}
            className="text-xs text-exist-muted hover:text-white lg:col-span-2"
          >
            Skip GitHub for now
          </button>
        </div>
      )}

      {connected && (
        <>
          <div className="rounded-xl border border-exist-border bg-exist-surface/30 p-4">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Repository</p>
            <a
              href={github.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block text-sm text-exist-accent hover:underline"
            >
              {github.repoUrl}
            </a>
            <Button variant="secondary" size="sm" className="mt-3" onClick={() => void refreshRepo()}>
              Refresh
            </Button>
          </div>

          {state && (
            <>
              <section>
                <h4 className="mb-2 text-[10px] uppercase tracking-wider text-zinc-500">Recent commits</h4>
                <ul className="space-y-2">
                  {state.recentCommits.map((c) => (
                    <li key={c.sha} className="rounded-lg border border-exist-border bg-black/20 px-3 py-2 text-sm">
                      <span className="font-mono text-xs text-zinc-500">{c.sha.slice(0, 7)}</span>
                      <span className="ml-2 text-zinc-300">{c.message}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <div className="grid gap-4 sm:grid-cols-2">
                <section>
                  <h4 className="mb-2 text-[10px] uppercase tracking-wider text-zinc-500">Open issues</h4>
                  <ul className="space-y-1.5">
                    {state.openIssues.map((i) => (
                      <li key={i.number} className="text-sm text-zinc-400">
                        #{i.number} {i.title}
                      </li>
                    ))}
                  </ul>
                </section>
                <section>
                  <h4 className="mb-2 text-[10px] uppercase tracking-wider text-zinc-500">Closed issues</h4>
                  <ul className="space-y-1.5">
                    {state.closedIssues.map((i) => (
                      <li key={i.number} className="text-sm text-zinc-500">
                        #{i.number} {i.title}
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </>
          )}

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm">Create issues from sessions</Button>
            <Button variant="secondary" size="sm">Create issue from feedback</Button>
            <Button variant="secondary" size="sm">Generate update from commits</Button>
          </div>
        </>
      )}
    </div>
  )
}
