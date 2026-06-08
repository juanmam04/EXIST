import type { Build, DailyBuildCommand } from '../types/build'
import { stageLabel } from './buildStages'

export function computeDailyCommand(build: Build): DailyBuildCommand {
  const { workspace } = build
  const nextSession = workspace.sessions.find((s) => s.status !== 'done')
  const topFeedback = workspace.feedback[0]

  const buildAction =
    workspace.stage === 'thinking'
      ? 'Write one sentence: who is the user and what pain you own.'
      : nextSession
        ? `Finish: ${nextSession.title.toLowerCase()}`
        : workspace.currentObjective

  const feedbackAction =
    workspace.stage === 'testing' || workspace.publicMeta.feedbackWanted
      ? topFeedback
        ? `Follow up on: "${topFeedback.raw.slice(0, 50)}…"`
        : 'Ask 3 builders if they understand the core loop.'
      : 'Share a draft with one trusted builder for a gut check.'

  const publicAction =
    workspace.publicMeta.isPublic
      ? workspace.changelog[0]?.publicUpdate
        ? `Share update: ${workspace.changelog[0].publicUpdate.slice(0, 60)}…`
        : `Post what you cut from V1 on your public Build page.`
      : `Publish your ${stageLabel(workspace.stage).toLowerCase()} progress when ready.`

  return { buildAction, feedbackAction, publicAction }
}
