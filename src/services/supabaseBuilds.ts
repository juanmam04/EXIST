import { supabase } from '../lib/supabase'
import type { Build } from '../types/build'

/** Row shape from Postgres — supports schema.sql (data jsonb) and legacy columns. */
interface BuildRow {
  id: string
  user_id: string
  name: string
  original_idea: string
  execution_system?: Build['executionSystem']
  workspace?: Build['workspace']
  mode?: string
  build_readiness?: number
  launch_readiness?: number
  data?: {
    executionSystem?: Build['executionSystem']
    execution_system?: Build['executionSystem']
    workspace?: Build['workspace']
    workspace_legacy?: Build['workspace']
  }
  created_at: string
  updated_at: string
}

function extractPayload(row: BuildRow): {
  executionSystem: Build['executionSystem'] | undefined
  workspace: Build['workspace'] | undefined
} {
  const data = row.data ?? {}
  return {
    executionSystem:
      row.execution_system ?? data.executionSystem ?? data.execution_system,
    workspace: row.workspace ?? data.workspace ?? data.workspace_legacy,
  }
}

function rowToBuild(row: BuildRow): Build | null {
  const { executionSystem, workspace } = extractPayload(row)
  if (!executionSystem || !workspace) return null

  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    originalIdea: row.original_idea,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    executionSystem,
    workspace,
  }
}

function buildToRow(build: Build) {
  const data = {
    executionSystem: build.executionSystem,
    workspace: build.workspace,
  }
  return {
    id: build.id,
    user_id: build.userId,
    name: build.name,
    original_idea: build.originalIdea,
    mode: 'idea',
    data,
    execution_system: build.executionSystem,
    workspace: build.workspace,
    created_at: build.createdAt,
    updated_at: build.updatedAt,
  }
}

export async function fetchSupabaseBuilds(userId: string): Promise<Build[]> {
  const { data, error } = await supabase
    .from('builds')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })

  if (error) {
    console.warn('[EXIST] Failed to fetch builds:', error.message)
    throw error
  }

  return (data as BuildRow[])
    .map(rowToBuild)
    .filter((b): b is Build => b !== null)
}

export async function createSupabaseBuild(build: Build): Promise<void> {
  const { error } = await supabase.from('builds').insert(buildToRow(build))
  if (error) throw error
}

export async function updateSupabaseBuild(build: Build): Promise<void> {
  const row = buildToRow(build)
  const { error } = await supabase
    .from('builds')
    .update({
      name: row.name,
      original_idea: row.original_idea,
      data: row.data,
      execution_system: row.execution_system,
      workspace: row.workspace,
      updated_at: new Date().toISOString(),
    })
    .eq('id', build.id)
    .eq('user_id', build.userId)

  if (error) throw error
}

export async function deleteSupabaseBuilds(userId: string): Promise<void> {
  const { error } = await supabase.from('builds').delete().eq('user_id', userId)
  if (error) throw error
}
