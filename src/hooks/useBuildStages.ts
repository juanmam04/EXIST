import { useCallback, useMemo } from 'react'
import type { Build, BuildStage } from '../types/build'
import { useBuilds } from '../context/BuildsContext'
import {
  defaultNextAction,
  defaultObjective,
  nextStage,
  stageRecommendations,
  stageToMode,
} from '../lib/buildStages'
import { computeBuildScores } from '../lib/buildScores'
import { computeDailyCommand } from '../lib/dailyCommand'

export function useBuildStages(build: Build) {
  const { updateBuild } = useBuilds()

  const stage = build.workspace.stage
  const recommendations = stageRecommendations(stage)

  const setStage = useCallback(
    (next: BuildStage) => {
      updateBuild(build.id, (b) => {
        const workspace = {
          ...b.workspace,
          stage: next,
          currentMode: stageToMode(next),
          currentObjective: defaultObjective(next, b.name),
          nextAction: defaultNextAction(next),
        }
        const scores = computeBuildScores({ ...b, workspace })
        const dailyCommand = computeDailyCommand({ ...b, workspace: { ...workspace, scores } })
        return {
          ...b,
          workspace: { ...workspace, scores, dailyCommand },
          updatedAt: new Date().toISOString(),
        }
      })
    },
    [build.id, updateBuild],
  )

  const advanceStage = useCallback(() => {
    const n = nextStage(stage)
    if (n) setStage(n)
  }, [stage, setStage])

  return useMemo(
    () => ({ stage, recommendations, setStage, advanceStage, nextStage: nextStage(stage) }),
    [stage, recommendations, setStage, advanceStage],
  )
}
