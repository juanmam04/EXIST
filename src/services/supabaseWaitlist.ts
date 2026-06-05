import { supabase } from '../lib/supabase'

export async function insertWaitlistEntry(params: {
  userId?: string
  email?: string
  plan: 'builder' | 'studio'
  source: string
}): Promise<void> {
  const { error } = await supabase.from('waitlist').insert({
    user_id: params.userId ?? null,
    email: params.email ?? null,
    plan_interested: params.plan,
    source: params.source,
    status: 'new',
  })

  if (error) {
    console.warn('[EXIST] Waitlist insert failed:', error.message)
  }
}
