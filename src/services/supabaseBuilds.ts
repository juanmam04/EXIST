import { supabase } from '../lib/supabase'
import type { Build } from '../types/build'

/** Row shape from Postgres — supports server schema and legacy schema.sql layout. */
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

function rowToBuild(row: BuildRow): Build | null {
  const data = row.data ?? {}
  const executionSystem =
    row.execution_system ?? data.executionSystem ?? data.execution_system
  const workspace = row.workspace ?? data.workspace ?? data.workspace_legacy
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
  return {
    id: build.id,
    user_id: build.userId,
    name: build.name,
    original_idea: build.originalIdea,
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
  const { error } = await supabase
    .from('builds')
    .update({
      ...buildToRow(build),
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
