import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getUserFromBearer, isSupabaseAuthConfigured } from '../../server/supabaseAuth.js'
import { getProfileById, setProfileRole } from '../../server/adminRepository.js'
import { handleApiError, methodNotAllowed, readJsonBody } from '../_lib.js'
import { isDbConfigured } from '../../server/db.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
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

  const body = readJsonBody<{ userId?: string; role?: string }>(req)
  const userId = typeof body.userId === 'string' ? body.userId.trim() : ''
  const role = body.role === 'admin' ? 'admin' : body.role === 'user' ? 'user' : null

  if (!userId || !role) {
    res.status(400).json({ error: 'userId and role (admin|user) are required.' })
    return
  }

  try {
    const updated = await setProfileRole(userId, role)
    res.status(200).json({ ok: true, role: updated.role, userId: updated.id })
  } catch (error) {
    handleApiError(res, error, 'Set user role')
  }
}
