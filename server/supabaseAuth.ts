import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL ?? ''
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  process.env.VITE_SUPABASE_ANON_KEY ??
  process.env.SUPABASE_ANON_KEY ??
  ''

let client: ReturnType<typeof createClient> | null = null

function getSupabaseAdmin() {
  if (!supabaseUrl || !supabaseKey) return null
  if (!client) client = createClient(supabaseUrl, supabaseKey)
  return client
}

export function isSupabaseAuthConfigured(): boolean {
  return Boolean(getSupabaseAdmin())
}

export async function getUserFromBearer(req: {
  headers: { authorization?: string | string[] }
}) {
  const supabase = getSupabaseAdmin()
  if (!supabase) return null

  const raw = req.headers.authorization
  const header = Array.isArray(raw) ? raw[0] : raw
  if (!header?.startsWith('Bearer ')) return null

  const token = header.slice(7).trim()
  if (!token) return null

  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) return null
  return data.user
}

export function bootstrapEmails(): Set<string> {
  const raw = process.env.ADMIN_BOOTSTRAP_EMAILS ?? ''
  return new Set(
    raw
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  )
}

export function isBootstrapEmail(email: string): boolean {
  const allowed = bootstrapEmails()
  if (allowed.size === 0) return false
  return allowed.has(email.trim().toLowerCase())
}
