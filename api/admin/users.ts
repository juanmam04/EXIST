import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getUserFromBearer, isSupabaseAuthConfigured } from '../../server/supabaseAuth.js'
import { getProfileById, listAllProfiles } from '../../server/adminRepository.js'
import { isDbConfigured } from '../../server/db.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (!isDbConfigured()) {
    res.status(503).json({ error: 'Database not configured or unavailable.' })
    return
  }
  if (!isSupabaseAuthConfigured()) {
    res.status(503).json({ error: 'Supabase auth is not configured on the server.' })
    return
  }

  const authUser = await getUserFromBearer(req)
  if (!authUser) {
    res.status(401).json({ error: 'Sign in required.' })
    return
  }

  const callerProfile = await getProfileById(authUser.id)
  if (callerProfile?.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required.' })
    return
  }

  try {
    const profiles = await listAllProfiles()
    res.status(200).json({ profiles })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to list users'
    res.status(500).json({ error: message })
  }
}
