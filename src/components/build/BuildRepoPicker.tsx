import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { GitHubRepoRef } from '../../types/github'
import { filterRepos } from '../../lib/githubStudioState'
import { connectGitHub, fetchGitHubConnection, listRepos, setGitHubUserIdProvider } from '../../services/github'
import { Button } from '../ui/Button'

interface BuildRepoPickerProps {
  userId: string
  selected: GitHubRepoRef | null
  onSelect: (repo: GitHubRepoRef) => void
  disabled?: boolean
}

export function BuildRepoPicker({ userId, selected, onSelect, disabled }: BuildRepoPickerProps) {
  const { t } = useTranslation()
  const [connected, setConnected] = useState(false)
  const [githubUser, setGithubUser] = useState<string | undefined>()
  const [repos, setRepos] = useState<GitHubRepoRef[]>([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [connecting, setConnecting] = useState(false)

  useEffect(() => {
    setGitHubUserIdProvider(() => userId)
  }, [userId])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [search])

  const loadRepos = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const list = await listRepos(debouncedSearch || undefined)
      setRepos(list)
    } catch (error) {
      const message = error instanceof Error ? error.message : t('build.repoPicker.loadFailed')
      setLoadError(message)
      setRepos([])
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, t])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void fetchGitHubConnection(userId).then((conn) => {
      if (cancelled) return
      setConnected(conn.connected)
      setGithubUser(conn.githubUser)
      if (!conn.connected) {
        setRepos([])
        setLoading(false)
        return
      }
      void loadRepos()
    })
    return () => {
      cancelled = true
    }
  }, [userId, loadRepos])

  const filtered = filterRepos(repos, debouncedSearch)

  const handleConnect = async () => {
    setConnecting(true)
    try {
      const result = await connectGitHub(userId, window.location.href)
      if (result !== 'redirecting') {
        setConnected(result.connected)
        setGithubUser(result.githubUser)
        if (result.connected) void loadRepos()
      }
    } finally {
      setConnecting(false)
    }
  }

  if (!connected) {
    return (
      <div className="space-y-4 rounded-xl border border-exist-border bg-exist-surface/30 p-4">
        <p className="text-sm text-zinc-300">{t('build.repoPicker.connectFirst')}</p>
        <p className="text-xs text-zinc-500">{t('build.repoPicker.connectHint')}</p>
        <Button disabled={disabled || connecting} onClick={() => void handleConnect()}>
          {t('studio.github.connectGitHub')}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-zinc-500">
        {githubUser ? t('build.repoPicker.connectedAs', { user: githubUser }) : t('studio.github.accountConnectedGeneric')}
      </p>
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={t('studio.github.searchRepos')}
        disabled={disabled}
        className="w-full rounded-lg border border-exist-border bg-exist-bg px-3 py-2 text-sm text-white"
      />
      {loadError && (
        <div className="space-y-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2">
          <p className="text-xs text-red-300">{loadError}</p>
          <button
            type="button"
            className="text-xs text-exist-accent hover:underline"
            onClick={() => void loadRepos()}
          >
            {t('studio.livePreview.retry')}
          </button>
        </div>
      )}
      {loading ? (
        <p className="text-xs text-zinc-500">{t('studio.github.loadingRepos')}</p>
      ) : (
        <ul className="max-h-56 space-y-1 overflow-y-auto">
          {filtered.map((r) => (
            <li key={r.fullName}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelect(r)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                  selected?.fullName === r.fullName
                    ? 'border-exist-accent/50 bg-exist-accent/10 text-white'
                    : 'border-exist-border text-zinc-300 hover:border-exist-accent/30 hover:bg-exist-accent/5'
                }`}
              >
                <span>{r.fullName}</span>
                <span className="text-[10px] text-zinc-600">{r.visibility}</span>
              </button>
            </li>
          ))}
          {!filtered.length && !loadError && (
            <li className="px-2 py-4 text-center text-xs text-zinc-500">{t('build.repoPicker.noRepos')}</li>
          )}
        </ul>
      )}
    </div>
  )
}
