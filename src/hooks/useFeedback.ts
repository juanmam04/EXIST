import { useCallback, useMemo } from 'react'
import type { Build } from '../types/build'
import { useBuilds } from '../context/BuildsContext'

export function useFeedback(build: Build) {
  const { addFeedback, updateBuild } = useBuilds()

  const addRawFeedback = useCallback(
    (raw: string) => {
      addFeedback(build.id, raw)
    },
    [addFeedback, build.id],
  )

  const convertToScope = useCallback(
    (feedbackId: string) => {
      updateBuild(build.id, (b) => {
        const item = b.workspace.feedback.find((f) => f.id === feedbackId)
        if (!item) return b
        const scopeText = item.recommendedTask || item.insight
        return {
          ...b,
          workspace: {
            ...b.workspace,
            scope: {
              ...b.workspace.scope,
              v1: [
                ...b.workspace.scope.v1,
                { id: crypto.randomUUID(), text: scopeText },
              ],
            },
            feedback: b.workspace.feedback.map((f) =>
              f.id === feedbackId
                ? { ...f, scopeItem: scopeText, githubIssueMock: `Issue #${Math.floor(Math.random() * 20) + 1} (mock)` }
                : f,
            ),
          },
          updatedAt: new Date().toISOString(),
        }
      })
    },
    [build.id, updateBuild],
  )

  const convertToSession = useCallback(
    (feedbackId: string) => {
      updateBuild(build.id, (b) => {
        const item = b.workspace.feedback.find((f) => f.id === feedbackId)
        if (!item) return b
        const hint = `Address feedback: ${item.recommendedTask}`
        return {
          ...b,
          workspace: {
            ...b.workspace,
            nextAction: hint,
            feedback: b.workspace.feedback.map((f) =>
              f.id === feedbackId ? { ...f, nextSessionHint: hint } : f,
            ),
          },
          updatedAt: new Date().toISOString(),
        }
      })
    },
    [build.id, updateBuild],
  )

  return useMemo(
    () => ({ feedback: build.workspace.feedback, addRawFeedback, convertToScope, convertToSession }),
    [build.workspace.feedback, addRawFeedback, convertToScope, convertToSession],
  )
}
