import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { suggestRepoName } from '../../lib/githubRequirements'
import { filterRepos } from '../../lib/githubStudioState'
import type { GitHubRepoRef } from '../../types/github'
import type { StudioState } from '../../types/studio'
import { listRepos } from '../../services/github'

type SetupStep = 'require' | 'select_repo' | 'create_repo' | 'pick_existing'

interface GitHubSetupModalProps {
  open: boolean
  buildName: string
  studio: StudioState
  onClose: () => void
  onConnectGitHub: () => Promise<void>
  onPreviewOnly: () => void
  onCreateRepo: (input: {
    name: string
    owner: string
    visibility: 'public' | 'private'
    description: string
    initializeWithReadme: boolean
  }) => Promise<void>
  onConnectExisting: (owner: string, name: string) => Promise<void>
  busy?: boolean
}

export function GitHubSetupModal({
  open,
  buildName,
  studio,
  onClose,
  onConnectGitHub,
  onPreviewOnly,
  onCreateRepo,
  onConnectExisting,
  busy,
}: GitHubSetupModalProps) {
  const { t } = useTranslation()
  const githubConnected = studio.githubConnection.connected
  const [step, setStep] = useState<SetupStep>('require')
  const [repoName, setRepoName] = useState(suggestRepoName(buildName))
  const [owner, setOwner] = useState(studio.githubConnection.githubUser ?? 'dev-user')
  const [visibility, setVisibility] = useState<'public' | 'private'>('private')
  const [description, setDescription] = useState('')
  const [repos, setRepos] = useState<GitHubRepoRef[]>([])
  const [search, setSearch] = useState('')
  const [loadingRepos, setLoadingRepos] = useState(false)
  const [reposError, setReposError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setRepoName(suggestRepoName(buildName))
    setOwner(studio.githubConnection.githubUser ?? 'dev-user')
    if (!githubConnected) setStep('require')
    else setStep('select_repo')
  }, [open, buildName, githubConnected, studio.githubConnection.githubUser])

  useEffect(() => {
    if (!open || step !== 'pick_existing') return
    let cancelled = false
    setLoadingRepos(true)
    setReposError(null)
    void listRepos()
      .then((r) => {
        if (cancelled) return
        setRepos(r)
      })
      .catch((error) => {
        if (cancelled) return
        setRepos([])
        setReposError(error instanceof Error ? error.message : t('build.repoPicker.loadFailed'))
      })
      .finally(() => {
        if (!cancelled) setLoadingRepos(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, step, t])

  const filtered = filterRepos(repos, search)

  return (
    <Modal open={open} onClose={onClose} title={t('studio.github.setupTitle')}>
      {step === 'require' && (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-zinc-300">{t('studio.github.requireCopy')}</p>
          <p className="text-xs leading-relaxed text-zinc-500">{t('studio.github.requireSubcopy')}</p>
          {studio.githubConnection.isMock && (
            <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-200">
              {t('studio.github.mockModeBanner')}
            </p>
          )}
          <div className="flex flex-col gap-2 pt-2">
            <Button disabled={busy} onClick={() => void onConnectGitHub()}>
              {t('studio.github.connectGitHub')}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={onPreviewOnly}>
              {t('studio.github.continuePreviewOnly')}
            </Button>
          </div>
        </div>
      )}

      {step === 'select_repo' && (
        <div className="space-y-4">
          <p className="text-sm text-zinc-300">{t('studio.github.selectRepoTitle')}</p>
          {studio.githubConnection.isMock && (
            <p className="text-xs text-amber-300/80">{t('studio.github.mockModeBanner')}</p>
          )}
          <div className="flex flex-col gap-2">
            <Button onClick={() => setStep('create_repo')}>{t('studio.github.createNewRepo')}</Button>
            <Button variant="secondary" onClick={() => setStep('pick_existing')}>
              {t('studio.github.useExistingRepo')}
            </Button>
            <Button variant="ghost" onClick={onPreviewOnly}>
              {t('studio.github.continuePreviewOnly')}
            </Button>
          </div>
        </div>
      )}

      {step === 'create_repo' && (
        <div className="space-y-3">
          <label className="block text-xs text-zinc-500">{t('studio.github.repoName')}</label>
          <input
            value={repoName}
            onChange={(e) => setRepoName(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          />
          <p className="text-[10px] text-zinc-600">
            {t('studio.github.suggestedName', { name: suggestRepoName(buildName) })}
          </p>
          <label className="block text-xs text-zinc-500">{t('studio.github.owner')}</label>
          <input
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          />
          <div className="flex gap-2">
            {(['private', 'public'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVisibility(v)}
                className={`rounded-full px-3 py-1 text-xs ${
                  visibility === v ? 'bg-exist-accent/20 text-exist-accent' : 'bg-white/5 text-zinc-500'
                }`}
              >
                {t(`studio.github.visibility.${v}`)}
              </button>
            ))}
          </div>
          <label className="block text-xs text-zinc-500">{t('studio.github.description')}</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={buildName}
            className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          />
          <Button
            className="w-full"
            disabled={busy || !repoName.trim()}
            onClick={() =>
              void onCreateRepo({
                name: repoName.trim(),
                owner: owner.trim(),
                visibility,
                description: description || buildName,
                initializeWithReadme: true,
              })
            }
          >
            {t('studio.github.createAndConnect')}
          </Button>
        </div>
      )}

      {step === 'pick_existing' && (
        <div className="space-y-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('studio.github.searchRepos')}
            className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
          />
          {loadingRepos ? (
            <p className="text-xs text-zinc-500">{t('studio.github.loadingRepos')}</p>
          ) : reposError ? (
            <div className="space-y-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2">
              <p className="text-xs text-red-300">{reposError}</p>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setLoadingRepos(true)
                  setReposError(null)
                  void listRepos()
                    .then(setRepos)
                    .catch((error) =>
                      setReposError(error instanceof Error ? error.message : t('build.repoPicker.loadFailed')),
                    )
                    .finally(() => setLoadingRepos(false))
                }}
              >
                {t('studio.livePreview.retry')}
              </Button>
            </div>
          ) : (
            <ul className="max-h-48 space-y-1 overflow-y-auto">
              {filtered.map((r) => (
                <li key={r.fullName}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onConnectExisting(r.owner, r.name)}
                    className="flex w-full items-center justify-between rounded-lg border border-white/[0.06] px-3 py-2 text-left text-sm text-zinc-300 hover:border-exist-accent/30 hover:bg-exist-accent/5"
                  >
                    <span>{r.fullName}</span>
                    <span className="text-[10px] text-zinc-600">{r.visibility}</span>
                  </button>
                </li>
              ))}
              {!filtered.length && (
                <li className="px-2 py-4 text-center text-xs text-zinc-500">{t('build.repoPicker.noRepos')}</li>
              )}
            </ul>
          )}
        </div>
      )}
    </Modal>
  )
}
