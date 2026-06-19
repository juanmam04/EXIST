import { randomUUID } from 'node:crypto'
import { runStudioAgentBatch } from './studioAgentBatch.js'
import { isLargeScopeRequest } from './studioAgentScope.js'
import {
  advanceAgentRun,
  buildAgentResult,
  createAgentRunState,
  JOB_MAX_TOTAL_ITERATIONS,
  JOB_TICK_MAX_ITERATIONS,
  JOB_TICK_WALL_MS,
  type SerializableAgentState,
  type StudioAgentInput,
  type StudioAgentJobStep,
  type StudioAgentResult,
} from './studioAgent.js'

export type StudioAgentJobStatus = 'running' | 'completed' | 'failed'

export interface StudioAgentJob {
  id: string
  status: StudioAgentJobStatus
  steps: StudioAgentJobStep[]
  result?: StudioAgentResult
  error?: string
  createdAt: number
  updatedAt: number
  input: StudioAgentInput
  agentState?: SerializableAgentState
  batchAttempted: boolean
}

const JOB_TTL_MS = 30 * 60 * 1000
const jobs = new Map<string, StudioAgentJob>()

function pruneExpiredJobs(): void {
  const cutoff = Date.now() - JOB_TTL_MS
  for (const [id, job] of jobs) {
    if (job.updatedAt < cutoff) jobs.delete(id)
  }
}

export function createStudioAgentJob(input: StudioAgentInput): StudioAgentJob {
  pruneExpiredJobs()
  const id = randomUUID()
  const now = Date.now()
  const job: StudioAgentJob = {
    id,
    status: 'running',
    steps: [],
    createdAt: now,
    updatedAt: now,
    input,
    batchAttempted: false,
  }
  jobs.set(id, job)
  return job
}

export function getStudioAgentJob(jobId: string): StudioAgentJob | undefined {
  pruneExpiredJobs()
  return jobs.get(jobId)
}

export async function tickStudioAgentJob(jobId: string): Promise<StudioAgentJob | undefined> {
  const job = getStudioAgentJob(jobId)
  if (!job || job.status !== 'running') return job

  try {
    if (!job.batchAttempted && isLargeScopeRequest(job.input.command)) {
      job.batchAttempted = true
      job.updatedAt = Date.now()
      try {
        const batch = await runStudioAgentBatch(job.input)
        if (batch.fileOperations.length > 0) {
          job.steps.push({
            id: randomUUID(),
            type: 'thinking',
            label: job.input.language === 'es' ? 'Cambios listos' : 'Changes ready',
            at: new Date().toISOString(),
          })
          job.status = 'completed'
          job.result = batch
          job.updatedAt = Date.now()
          return job
        }
      } catch (error) {
        console.warn('[EXIST] Batch agent job failed, continuing iteratively:', error)
      }
    }

    if (!job.agentState) {
      job.agentState = createAgentRunState(job.input)
    }

    const advanced = await advanceAgentRun(job.input, job.agentState, {
      maxIterations: JOB_TICK_MAX_ITERATIONS,
      wallMs: JOB_TICK_WALL_MS,
      maxTotalIterations: JOB_MAX_TOTAL_ITERATIONS,
    })

    job.agentState = advanced.state
    job.steps.push(...advanced.steps)
    job.updatedAt = Date.now()

    const reachedLimit = job.agentState.iterations >= JOB_MAX_TOTAL_ITERATIONS
    if (advanced.done || reachedLimit) {
      job.status = 'completed'
      job.result = buildAgentResult(job.input, job.agentState)
    }
  } catch (error) {
    job.status = 'failed'
    job.error = error instanceof Error ? error.message : 'Studio agent job failed.'
    job.updatedAt = Date.now()
    console.error('[EXIST] Studio agent job error:', job.error)
  }

  return job
}

export function studioAgentJobPublicView(job: StudioAgentJob): {
  id: string
  status: StudioAgentJobStatus
  steps: StudioAgentJobStep[]
  result?: StudioAgentResult
  error?: string
} {
  return {
    id: job.id,
    status: job.status,
    steps: job.steps,
    result: job.result,
    error: job.error,
  }
}
