import type { ExecutionBlueprint, BlueprintStage } from '../types/executionBlueprint'
import type { ExecutionSystem } from '../types/executionSystem'

function clampScore(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)))
}

function stageFromLegacy(stage?: string): BlueprintStage {
  if (stage === 'building' || stage === 'launching') return stage
  if (stage === 'testing' || stage === 'iterating') return 'building'
  if (stage === 'launched') return 'launching'
  return 'planning'
}

/** Convert legacy execution system → execution blueprint for older builds. */
export function executionSystemToBlueprint(es: ExecutionSystem): ExecutionBlueprint {
  const buildFirst = es.build.buildOrder.length > 0 ? es.build.buildOrder : es.smallestRealVersion.slice(0, 4)
  const avoid = es.risks.validateFirst.length > 0 ? es.risks.validateFirst : es.risks.weakAssumptions.slice(0, 4)
  const later = es.build.featureMap.filter((f) => !buildFirst.includes(f)).slice(0, 5)

  return {
    name: es.projectName,
    originalIdea: es.originalIdea,
    stage: 'planning',
    clarity_score: clampScore(55 + buildFirst.length * 4),
    launch_readiness_score: clampScore(20 + es.launch.channels.length * 8),
    main_risk: es.risks.whyItCouldFail[0] ?? es.risks.weakAssumptions[0] ?? 'Unvalidated demand',
    product_promise: es.whatYoureBuilding,
    target_user: es.product.targetUser,
    core_pain: es.product.coreProblem,
    desired_outcome: es.product.coreLoop,
    mvp_scope: {
      build_first: buildFirst,
      avoid_for_now: avoid,
      later: later.length > 0 ? later : ['Advanced features after first users'],
    },
    positioning: {
      one_liner: es.launch.positioning,
      headline: es.launch.positioning.split('.')[0] ?? es.launch.positioning,
      subheadline: es.whatYoureBuilding,
      cta: 'Get started',
      category: 'Productivity',
      not_this_but_this: `Not another ${es.product.thesis.toLowerCase().slice(0, 40)} — ${es.product.coreLoop}`,
    },
    monetization: {
      who_pays: es.product.targetUser,
      why_they_pay: es.product.coreProblem,
      model: 'Subscription or one-time — validate with first 10 users',
      initial_price: 'Set after 5 customer conversations',
      free_vs_paid: 'Free tier for core loop; paid for power features',
      payment_validation_test: es.risks.validateFirst[0] ?? 'Ask 5 target users if they would pay today',
    },
    launch_plan: {
      angle: es.launch.positioning,
      launch_tweet: es.launch.firstLaunchPost.slice(0, 280),
      where_to_post: es.launch.channels,
      who_to_dm: [es.launch.firstUsers],
      questions_to_ask: ['What problem did you expect this to solve?', 'Would you use this weekly?'],
      success_metrics: ['10 signups', '3 active users in week 1', '1 paying customer conversation'],
    },
    risks: [
      ...es.risks.weakAssumptions.slice(0, 2).map((risk) => ({
        type: 'product',
        risk,
        mitigation: es.risks.validateFirst[0] ?? 'Validate with 5 user interviews this week',
      })),
      ...es.risks.whyItCouldFail.slice(0, 2).map((risk) => ({
        type: 'distribution',
        risk,
        mitigation: 'Test one channel before expanding',
      })),
    ],
    next_actions: es.nextActions,
    assumptions: es.risks.weakAssumptions,
    open_questions: es.risks.validateFirst.slice(0, 3),
  }
}

/** Derive legacy execution system from blueprint for tabs and integrations still using it. */
export function blueprintToExecutionSystem(bp: ExecutionBlueprint): ExecutionSystem {
  return {
    projectName: bp.name,
    originalIdea: bp.originalIdea,
    whatYoureBuilding: bp.product_promise,
    smallestRealVersion: [
      ...bp.mvp_scope.build_first,
      ...bp.mvp_scope.later,
    ].slice(0, 5),
    nextActions: bp.next_actions,
    product: {
      thesis: bp.positioning.one_liner,
      targetUser: bp.target_user,
      coreProblem: bp.core_pain,
      coreLoop: bp.desired_outcome,
    },
    build: {
      featureMap: [...bp.mvp_scope.build_first, ...bp.mvp_scope.later],
      screens: bp.mvp_scope.build_first.map((s) => s.replace(/^Build /i, '')),
      dataModel: ['Users', 'Core entities'],
      buildOrder: bp.mvp_scope.build_first,
    },
    launch: {
      positioning: bp.positioning.one_liner,
      firstUsers: bp.launch_plan.who_to_dm[0] ?? bp.target_user,
      channels: bp.launch_plan.where_to_post,
      firstLaunchPost: bp.launch_plan.launch_tweet,
    },
    risks: {
      weakAssumptions: bp.assumptions,
      whyItCouldFail: bp.risks.map((r) => r.risk),
      validateFirst: bp.open_questions,
    },
    aiBuildPack: {
      projectContext: bp.product_promise,
      productRequirements: bp.mvp_scope.build_first,
      buildSequence: bp.mvp_scope.build_first,
      implementationRules: bp.mvp_scope.avoid_for_now.map((a) => `Avoid: ${a}`),
      firstInstruction: bp.next_actions[0] ?? 'Ship the first milestone',
      testingChecklist: bp.next_actions.slice(0, 3),
    },
  }
}

export function normalizeBlueprintStage(stage: unknown): BlueprintStage {
  if (stage === 'idea' || stage === 'planning' || stage === 'building' || stage === 'launching') {
    return stage
  }
  return stageFromLegacy(typeof stage === 'string' ? stage : undefined)
}
