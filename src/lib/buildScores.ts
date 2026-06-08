import type { Build, BuildScores } from '../types/build'

export function computeBuildScores(build: Build): BuildScores {
  const { workspace } = build
  const doneSessions = workspace.sessions.filter((s) => s.status === 'done').length
  const totalSessions = Math.max(workspace.sessions.length, 1)
  const feedbackCount = workspace.feedback.length
  const hasPublic = workspace.publicMeta.isPublic
  const hasRepo = workspace.github.status === 'connected'
  const launchDone = workspace.launchChecklist.filter((i) => i.done).length
  const launchTotal = Math.max(workspace.launchChecklist.length, 1)

  const clarity = Math.min(
    100,
    40 +
      (build.executionSystem.product.targetUser ? 20 : 0) +
      (workspace.decisions.length >= 2 ? 15 : 0) +
      (workspace.scope.v1.length >= 2 ? 25 : 10),
  )

  const scopeControl = Math.min(
    100,
    30 +
      workspace.scope.killed.length * 12 +
      (workspace.scope.v1.length <= 5 ? 25 : 10) +
      (workspace.recentDecision ? 15 : 0),
  )

  const shippingMomentum = Math.min(
    100,
    Math.round((doneSessions / totalSessions) * 55) +
      (hasRepo ? 15 : 0) +
      workspace.changelog.length * 5,
  )

  const feedbackStrength = Math.min(
    100,
    feedbackCount * 18 +
      (workspace.publicMeta.feedbackWanted ? 20 : 0) +
      (workspace.publicMeta.waitlistCount > 0 ? 15 : 0),
  )

  const launchReadiness = Math.min(
    100,
    Math.round((launchDone / launchTotal) * 40) +
      workspace.launchReadiness * 0.35 +
      (hasPublic ? 15 : 0) +
      (feedbackCount > 0 ? 10 : 0),
  )

  return {
    clarity,
    scopeControl,
    shippingMomentum,
    feedbackStrength,
    launchReadiness,
  }
}
