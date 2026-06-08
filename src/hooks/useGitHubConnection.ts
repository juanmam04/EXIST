import { useCallback, useMemo, useState } from 'react'
import type { Build } from '../types/build'
import type { CreateRepoOptions, GitHubRepoState } from '../types/github'
import { useBuilds } from '../context/BuildsContext'
import { suggestRepoName } from '../lib/mockGitHub'
import { createGitHubRepoMock, fetchGitHubRepoMock } from '../services/githubApi'

export function useGitHubConnection(build: Build) {
  const { updateBuild } = useBuilds()
  const [repoState, setRepoState] = useState<GitHubRepoState | null>(null)
  const [loading, setLoading] = useState(false)

  const github = build.workspace.github
  const suggestedName = suggestRepoName(build.name)

  const patchGitHub = useCallback(
    (patch: Partial<Build['workspace']['github']>) => {
      updateBuild(build.id, (b) => ({
        ...b,
        workspace: {
          ...b.workspace,
          github: { ...b.workspace.github, ...patch },
          blockers: patch.status === 'connected'
            ? b.workspace.blockers.filter((x) => !x.toLowerCase().includes('github'))
            : b.workspace.blockers,
        },
        updatedAt: new Date().toISOString(),
      }))
    },
    [build.id, updateBuild],
  )

  const skipGitHub = useCallback(() => {
    patchGitHub({ status: 'skipped' })
  }, [patchGitHub])

  const connectExisting = useCallback(
    async (repoName: string) => {
      setLoading(true)
      try {
        const state = await fetchGitHubRepoMock(repoName)
        setRepoState(state)
        patchGitHub({
          status: 'connected',
          repoName: state.repoName,
          repoUrl: state.repoUrl,
          visibility: state.visibility,
        })
      } finally {
        setLoading(false)
      }
    },
    [patchGitHub],
  )

  const createRepo = useCallback(
    async (options: CreateRepoOptions) => {
      setLoading(true)
      patchGitHub({ status: 'creating', repoName: options.repoName, visibility: options.visibility })
      try {
        const state = await createGitHubRepoMock(options)
        setRepoState(state)
        patchGitHub({
          status: 'connected',
          repoName: state.repoName,
          repoUrl: state.repoUrl,
          visibility: options.visibility,
          includeReadme: options.includeReadme,
          includeV1Issues: options.includeV1Issues,
          includeLabels: options.includeLabels,
          includeMilestone: options.includeMilestone,
        })
      } finally {
        setLoading(false)
      }
    },
    [patchGitHub],
  )

  const refreshRepo = useCallback(async () => {
    if (!github.repoName) return
    setLoading(true)
    try {
      const state = await fetchGitHubRepoMock(github.repoName)
      setRepoState(state)
    } finally {
      setLoading(false)
    }
  }, [github.repoName])

  return useMemo(
    () => ({
      github,
      repoState,
      loading,
      suggestedName,
      skipGitHub,
      connectExisting,
      createRepo,
      refreshRepo,
    }),
    [github, repoState, loading, suggestedName, skipGitHub, connectExisting, createRepo, refreshRepo],
  )
}
