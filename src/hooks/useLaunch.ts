import { useCallback, useMemo } from 'react'
import type { Build } from '../types/build'
import { useBuilds } from '../context/BuildsContext'

export function useLaunch(build: Build) {
  const { updateBuild } = useBuilds()
  const launch = build.executionSystem.launch
  const checklist = build.workspace.launchChecklist

  const toggleChecklistItem = useCallback(
    (id: string) => {
      updateBuild(build.id, (b) => ({
        ...b,
        workspace: {
          ...b.workspace,
          launchChecklist: b.workspace.launchChecklist.map((item) =>
            item.id === id ? { ...item, done: !item.done } : item,
          ),
        },
        updatedAt: new Date().toISOString(),
      }))
    },
    [build.id, updateBuild],
  )

  const prepareLaunch = useCallback(() => {
    updateBuild(build.id, (b) => ({
      ...b,
      workspace: {
        ...b.workspace,
        stage: 'launching',
        currentMode: 'launch',
        currentObjective: `Prepare ${b.name} for launch.`,
        nextAction: 'Complete launch checklist and draft your first post.',
        launchChecklist: b.workspace.launchChecklist.map((item) =>
          item.label === 'Launch post drafted' ? { ...item, done: true } : item,
        ),
      },
      updatedAt: new Date().toISOString(),
    }))
  }, [build.id, updateBuild])

  const launchAssets = useMemo(
    () => ({
      positioning: launch.positioning,
      firstUsers: launch.firstUsers,
      channels: launch.channels,
      firstLaunchPost: launch.firstLaunchPost,
      productHuntTagline: `${build.name} — ${build.workspace.publicMeta.tagline}`.slice(0, 60),
      firstComment: `Hey PH — I built ${build.name} because ${build.workspace.publicMeta.problem.slice(0, 120)}. Would love your feedback on the core loop.`,
      waitlistEmail: `Subject: ${build.name} is launching\n\nWe are opening access to early users who joined the waitlist. Here is what shipped in V1…`,
      dmScript: `Hey — building ${build.name}. Looking for 5 people to test the first version. Interested?`,
      communities: ['Indie Hackers', 'r/SideProject', 'X #buildinpublic', 'Relevant Slack groups'],
      postLaunchQuestions: [
        'What was confusing in the first 60 seconds?',
        'Would you use this weekly? Why or why not?',
        'What would make you recommend this to a friend?',
      ],
    }),
    [launch, build],
  )

  const readiness = build.workspace.scores.launchReadiness
  const waitlistCount = build.workspace.publicMeta.waitlistCount

  return useMemo(
    () => ({
      checklist,
      launchAssets,
      readiness,
      waitlistCount,
      toggleChecklistItem,
      prepareLaunch,
    }),
    [checklist, launchAssets, readiness, waitlistCount, toggleChecklistItem, prepareLaunch],
  )
}
