import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  getUserFromBearer,
  isBootstrapEmail,
  isSupabaseAuthConfigured,
} from '../server/supabaseAuth.js'
import {
  countAdmins,
  getProfileById,
  promoteProfileToAdmin,
  setProfileRole,
} from '../server/adminRepository.js'
import { handleApiError, methodNotAllowed, readJsonBody } from '../_lib.js'
import { isDbConfigured } from '../server/db.js'

function dbUnavailable(res: VercelResponse) {
  res.status(503).json({ error: 'Database not configured or unavailable.' })
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  if (!isDbConfigured()) {
    dbUnavailable(res)
    return
  }
  if (!isSupabaseAuthConfigured()) {
    res.status(503).json({ error: 'Supabase auth is not configured on the server.' })
    return
  }

  const authUser = await getUserFromBearer(req)
  if (!authUser?.email) {
    res.status(401).json({ error: 'Sign in required.' })
    return
  }

  const email = authUser.email.toLowerCase()
  const body = readJsonBody<{ secret?: string }>(req)
  const secret = process.env.ADMIN_SECRET
  const bodySecret = typeof body.secret === 'string' ? body.secret : ''
  const secretOk = Boolean(secret && bodySecret && bodySecret === secret)

  let allowed = secretOk
  if (!allowed && isBootstrapEmail(email)) allowed = true
  if (!allowed) {
    const admins = await countAdmins()
    if (admins === 0) allowed = true
  }

  if (!allowed) {
    res.status(403).json({
      error:
        'Not allowed. Use ADMIN_SECRET, add your email to ADMIN_BOOTSTRAP_EMAILS, or become the first admin.',
    })
    return
  }

  try {
    const fullName =
      (authUser.user_metadata?.full_name as string | undefined) ??
      (authUser.user_metadata?.name as string | undefined)
    const profile = await promoteProfileToAdmin(authUser.id, email, fullName)
    res.status(200).json({ ok: true, role: profile.role, email: profile.email })
  } catch (error) {
    handleApiError(res, error, 'Promote admin')
  }
}
