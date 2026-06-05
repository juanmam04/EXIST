import type { Build } from '../types/build'
import type { AskExistResponse } from '../types/askExist'

function response(
  recommendation: string,
  why: string,
  nextAction: string,
  contextNote = 'Based on your scope and decisions',
): AskExistResponse {
  return { recommendation, why, nextAction, contextNote }
}

const SUGGESTION_PROMPTS: Record<string, string> = {
  'What should I build next?': 'What should I build next?',
  'Generate AI builder instructions': 'Generate AI builder instructions for my current session',
  'Review my scope': 'Review my scope — is V1 still focused?',
  'Turn feedback into tasks': 'Turn my latest feedback into concrete tasks',
  'Prepare launch plan': 'Help me prepare my launch plan',
  'Help me fix a bug': 'Help me fix a bug in my current build',
}

export function getSuggestionPrompt(label: string): string {
  return SUGGESTION_PROMPTS[label] ?? label
}

export function mockAskExist(build: Build, question: string): AskExistResponse {
  const q = question.trim().toLowerCase()
  const { workspace, executionSystem } = build
  const v1Count = workspace.scope.v1.length
  const activeSession =
    workspace.sessions.find((s) => s.status === 'in_progress') ??
    workspace.sessions.find((s) => s.status === 'not_started') ??
    workspace.sessions[0]

  if (q.includes('payment') || q.includes('pagos') || q.includes('stripe')) {
    return response(
      'Keep payments out of V1 unless charging is required to validate the product.',
      'Your core loop is not proven yet. Adding payments adds complexity, compliance, and support load before you know people want what you are building.',
      `Finish "${workspace.nextAction}" first. Revisit payments in V2 once you have users completing the core action repeatedly.`,
      'Using current build context',
    )
  }

  if (
    q.includes('what should i build next') ||
    q === 'what should i build next?'
  ) {
    return response(
      workspace.nextAction,
      `You are in ${workspace.currentMode} mode at ${workspace.buildReadiness}% build readiness. The workspace objective is: ${workspace.currentObjective}`,
      activeSession
        ? `Open Session ${String(activeSession.number).padStart(2, '0')} and run its AI instruction before starting anything new.`
        : 'Review Sessions and mark your current session in progress.',
      'Based on your scope and decisions',
    )
  }

  if (q.includes('ai builder instruction') || q.includes('generate ai')) {
    return response(
      activeSession
        ? `Paste Session ${String(activeSession.number).padStart(2, '0')}'s AI instruction into your builder.`
        : 'Copy the first instruction from your Build Pack tab.',
      activeSession
        ? `Session ${activeSession.number} focuses on: ${activeSession.goal}. Instruction preview: "${activeSession.aiInstruction.slice(0, 100)}…"`
        : `Your build pack starts with: "${executionSystem.aiBuildPack.firstInstruction.slice(0, 100)}…"`,
      activeSession
        ? `Open Sessions → Session ${String(activeSession.number).padStart(2, '0')} and copy the full AI instruction block.`
        : 'Open Build Pack and copy the first instruction block.',
      'Using current build context',
    )
  }

  if (q.includes('review my scope') || q.includes('scope')) {
    const v1Preview = workspace.scope.v1
      .slice(0, 3)
      .map((i) => i.text)
      .join('; ')
    return response(
      v1Count > 5
        ? 'V1 looks heavy — consider cutting one item to protect ship date.'
        : 'V1 looks focused — protect it from scope creep.',
      `V1 has ${v1Count} items${v1Preview ? ` including: ${v1Preview}` : ''}. Later list has ${workspace.scope.later.length} deferred items.`,
      'Move any new idea to Later unless it is required for the first user to get value.',
      'Based on your scope and decisions',
    )
  }

  if (q.includes('feedback') || q.includes('turn feedback')) {
    const latest = workspace.feedback[0]
    return response(
      latest
        ? `Turn feedback into one task: ${latest.recommendedTask}`
        : 'Capture feedback in the Feedback tab first, then ask again.',
      latest
        ? `Insight: ${latest.insight}`
        : 'No feedback logged yet — real user input should drive iterate-mode changes.',
      latest
        ? 'Add this as a decision and link it to your next session checklist.'
        : 'Go to Feedback, paste one user comment, then return here.',
      'Using current build context',
    )
  }

  if (q.includes('launch')) {
    return response(
      'Lead with one channel and one message — not a full marketing plan.',
      executionSystem.launch.positioning.slice(0, 160) + (executionSystem.launch.positioning.length > 160 ? '…' : ''),
      `Draft your first post using the Launch tab copy, then get ${executionSystem.launch.firstUsers.split('.')[0] || '5 testers'}.`,
      'Based on your scope and decisions',
    )
  }

  if (q.includes('bug') || q.includes('fix') || q.includes('error') || q.includes('broken')) {
    return response(
      'Fix only what blocks the core loop — defer polish bugs until after first users.',
      workspace.blockers.length
        ? `Current blockers: ${workspace.blockers.join('; ')}`
        : 'No blockers logged. Confirm the bug stops a V1 user from completing the main action.',
      'Reproduce in one sentence, fix the smallest path, add one line to your session notes.',
      'Using current build context',
    )
  }

  if (q.includes('blocker') || workspace.blockers.some((b) => q.includes(b.toLowerCase().slice(0, 20)))) {
    return response(
      'Resolve blockers before adding features.',
      workspace.blockers.length
        ? `Active blockers: ${workspace.blockers.join(' · ')}`
        : 'Describe the blocker specifically so it can be tracked in Overview.',
      workspace.blockers[0]
        ? `This week: remove "${workspace.blockers[0]}" before starting new scope.`
        : 'Log the blocker in Overview, then ask again.',
      'Using current build context',
    )
  }

  if (workspace.recentDecision && q.length < 40) {
    return response(
      `Stay aligned with your latest decision: ${workspace.recentDecision}`,
      `${executionSystem.whatYoureBuilding.slice(0, 140)}…`,
      workspace.nextAction,
      'Based on your scope and decisions',
    )
  }

  return response(
    'Stay on the current objective before expanding the product.',
    `For ${build.name}: ${workspace.currentObjective}. Build readiness is ${workspace.buildReadiness}%.`,
    workspace.nextAction,
    'Using current build context',
  )
}
